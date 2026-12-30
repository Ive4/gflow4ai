/**
 * MCP over Streamable HTTP (JSON responses, no server-initiated stream) and stdio: the 26 tools run the
 * same operations as REST with the same key, scopes, idempotency and error codes (AC-MCP-01…05).
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import type http from "node:http";
import path from "node:path";
import type { z } from "zod/v4";
import type { ApiScope } from "../../../../src/studio/api";
import { API_GUIDE_URI, localPathProblem, MCP_PROTOCOL_VERSIONS, waitSeconds } from "../../../../src/studio/domain/apiRules";
import { MCP_TOOLS, type McpToolName } from "../../../../src/studio/domain/agentGuide";
import { EDIT_VIDEO_EXTS, EDIT_VIDEO_MAX_BYTES, IMAGE_UPLOAD_MAX_BYTES, sniffMedia } from "../../../../src/studio/domain/flow";
import { readBody, sendEmpty, sendJson } from "./http";
import type { ApiOps, Caller } from "./ops";
import { ApiProblem, invalid, toProblem } from "./problem";
import { requireScope } from "./rest";
import {
  CharacterBody,
  CharacterIdArgs,
  FavoriteOutputArgs,
  FollowUpArgs,
  GenerateArgs,
  JobIdArgs,
  jsonSchema,
  ListArgs,
  ListOutputsArgs,
  NoArgs,
  OutputIdArgs,
  RetryJobArgs,
  SyncCharactersArgs,
  UpdateCharacterArgs,
  UpscaleArgs,
  UploadArgs,
  WaitArgs,
  zodErrors,
} from "./schemas";

export const MCP_BODY_MAX = 28 * 1024 * 1024;
/** Messages in one JSON-RPC batch: each still runs as its own operation, so a batch cannot hide many calls in one request. */
export const MCP_BATCH_MAX = 10;
/** Methods the audit log may name; anything else is logged as "(其他)" so caller-chosen text never lands in the log. */
const KNOWN_METHODS = new Set(["initialize", "ping", "tools/list", "tools/call", "resources/list", "resources/templates/list", "resources/read", "notifications/initialized", "notifications/cancelled"]);
/** Suffix on an audit label whose tool call answered with isError (HTTP stays 200, as MCP requires). */
export const MCP_TOOL_ERROR_MARK = " · 错误";

/** Transport-agnostic MCP execution context shared by Streamable HTTP and stdio. */
export interface McpCoreCtx {
  caller: Caller;
  ops: ApiOps;
  signal: AbortSignal;
  version: string;
  guide(): string;
  /** Folders a file_path may not point into: the app's data (other keys' files, profiles) and the library. */
  privateDirs(): string[];
  /** App-owned folder where a video read from file_path is copied before it is staged. */
  uploadDir: string;
  /** Adds signed download links to tool results (AC-RMT-09). */
  decorate(v: unknown): unknown;
}

export interface McpCtx extends McpCoreCtx {
  req: http.IncomingMessage;
  res: http.ServerResponse;
}

const sameCase = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
/** Whether `file` (already resolved) lies inside `dir` (resolved through links when it exists). */
async function inside(file: string, dir: string): Promise<boolean> {
  const real = await fs.promises.realpath(dir).catch(() => path.resolve(dir));
  const rel = path.relative(sameCase(real), sameCase(file));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

interface Tool {
  title: string;
  scope: ApiScope;
  schema: z.ZodType;
  annotations: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean; openWorldHint?: boolean };
  run(c: McpCoreCtx, args: never): Promise<unknown>;
}

const SUMMARY = new Map<string, string>(MCP_TOOLS);

const TOOLS: Record<McpToolName, Tool> = {
  flow_status: { title: "Flow Studio 状态", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.status() },
  flow_list_profiles: { title: "配置文件状态列表", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.listProfiles() },
  flow_models: { title: "模型与积分价格", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.models() },
  flow_upload_reference: {
    title: "上传参考图片/视频",
    scope: "generate",
    schema: UploadArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof UploadArgs>) => upload(c, a),
  },
  flow_generate: {
    title: "生成图片/视频（消耗积分）",
    scope: "generate",
    schema: GenerateArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof GenerateArgs>) => {
      const { request_id, ...body } = a;
      const r = c.ops.createJob(c.caller, body, request_id);
      return { ...r.value, replayed: !r.created };
    },
  },
  flow_get_job: { title: "查看单个任务", scope: "read", schema: JobIdArgs, annotations: { readOnlyHint: true }, run: async (c, a: z.output<typeof JobIdArgs>) => c.ops.getJob(c.caller, a.job_id) },
  flow_wait_job: {
    title: "等待任务状态变化",
    scope: "read",
    schema: WaitArgs,
    annotations: { readOnlyHint: true },
    run: async (c, a: z.output<typeof WaitArgs>) => {
      const r = await c.ops.waitJob(c.caller, a.job_id, waitSeconds(a.timeout_sec), c.signal);
      return { ...r.job, waitResult: r.result };
    },
  },
  flow_list_jobs: { title: "列出任务", scope: "read", schema: ListArgs, annotations: { readOnlyHint: true }, run: async (c, a: z.output<typeof ListArgs>) => c.ops.listJobs(c.caller, a.limit, a.cursor) },
  flow_cancel_job: {
    title: "取消任务",
    scope: "generate",
    schema: JobIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof JobIdArgs>) => c.ops.cancelJob(c.caller, a.job_id),
  },
  flow_retry_job: {
    title: "重试任务",
    scope: "generate",
    schema: RetryJobArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    run: async (c, a: z.output<typeof RetryJobArgs>) => c.ops.retryJob(c.caller, a.job_id, a.force),
  },
  flow_list_outputs: {
    title: "列出素材库输出",
    scope: "read",
    schema: ListOutputsArgs,
    annotations: { readOnlyHint: true },
    run: async (c, a: z.output<typeof ListOutputsArgs>) => c.ops.listOutputs(c.caller, { limit: a.limit, cursor: a.cursor, kind: a.kind, favorite: a.favorite, jobId: a.job_id }),
  },
  flow_get_output: {
    title: "查看单个输出",
    scope: "read",
    schema: OutputIdArgs,
    annotations: { readOnlyHint: true },
    run: async (c, a: z.output<typeof OutputIdArgs>) => c.ops.getOutput(c.caller, a.output_id),
  },
  flow_favorite_output: {
    title: "收藏或取消收藏输出",
    scope: "generate",
    schema: FavoriteOutputArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof FavoriteOutputArgs>) => c.ops.favoriteOutput(c.caller, a.output_id, a.favorite),
  },
  flow_delete_output: {
    title: "从本机删除输出",
    scope: "generate",
    schema: OutputIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    run: async (c, a: z.output<typeof OutputIdArgs>) => c.ops.deleteOutput(c.caller, a.output_id),
  },
  flow_use_output_as_reference: {
    title: "将图片输出转为参考素材",
    scope: "generate",
    schema: OutputIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof OutputIdArgs>) => c.ops.useOutputAsReference(c.caller, a.output_id),
  },
  flow_redownload_output: {
    title: "从 Flow 重新下载输出",
    scope: "generate",
    schema: OutputIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof OutputIdArgs>) => c.ops.redownloadOutput(c.caller, a.output_id),
  },
  flow_clean_logo: {
    title: "去除 Gemini 水印",
    scope: "generate",
    schema: OutputIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof OutputIdArgs>) => c.ops.cleanOutputLogo(c.caller, a.output_id),
  },
  flow_extend_video: {
    title: "延长视频（消耗积分）",
    scope: "generate",
    schema: FollowUpArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof FollowUpArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "extend", a.prompt, a.request_id)),
  },
  flow_edit_video: {
    title: "用提示词编辑视频（消耗积分）",
    scope: "generate",
    schema: FollowUpArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof FollowUpArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "edit", a.prompt, a.request_id)),
  },
  flow_upscale: {
    title: "高清放大视频",
    scope: "generate",
    schema: UpscaleArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof UpscaleArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "upscale", undefined, a.request_id)),
  },
  flow_list_characters: { title: "列出角色", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.characters() },
  flow_create_character: {
    title: "创建角色",
    scope: "characters",
    schema: CharacterBody,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: async (c, a: z.output<typeof CharacterBody>) => c.ops.createCharacter(c.caller, a),
  },
  flow_update_character: {
    title: "修改角色",
    scope: "characters",
    schema: UpdateCharacterArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof UpdateCharacterArgs>) => {
      const { character_id, ...patch } = a;
      return c.ops.updateCharacter(c.caller, character_id, patch);
    },
  },
  flow_delete_character: {
    title: "删除角色",
    scope: "characters",
    schema: CharacterIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    run: async (c, a: z.output<typeof CharacterIdArgs>) => c.ops.deleteCharacter(c.caller, a.character_id),
  },
  flow_sync_characters: {
    title: "同步角色到配置文件",
    scope: "characters",
    schema: SyncCharactersArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof SyncCharactersArgs>) => c.ops.syncCharacters(c.caller, a),
  },
  flow_list_voices: { title: "列出可用音色", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.voices() },
};

const replayed = (r: { value: object; created: boolean }) => ({ ...r.value, replayed: !r.created });

async function upload(c: McpCoreCtx, a: z.output<typeof UploadArgs>) {
  if (a.data_base64) {
    const data = Buffer.from(a.data_base64, "base64");
    if (data.length > IMAGE_UPLOAD_MAX_BYTES) throw new ApiProblem(413, "too_large", "图片过大", "图片最大支持 20 MB。");
    const kind = sniffMedia(new Uint8Array(data.subarray(0, 32)));
    if (kind?.kind !== "image") throw new ApiProblem(415, "unsupported_media_type", "data_base64 仅支持 JPG/PNG/WebP 图片", "视频请使用 file_path 或 POST /v1/references。");
    return c.ops.uploadImage(c.caller, a.name ?? `ref.${kind.ext}`, new Uint8Array(data));
  }
  // AC-RMT-08 — a remote agent's path names a file on someone else's machine; never read this computer's disk for it.
  if (c.caller.remote) throw new ApiProblem(403, "remote_file_path", "远程调用不支持 file_path", "file_path 指向运行应用的本机文件；远程 Agent 请通过 data_base64 发送图片，或通过 POST /v1/references 上传视频。", { file_path: "远程调用不可用" });
  // Checked before the file system is touched: no UNC/device path (Windows would contact a network host), no ADS.
  const why = localPathProblem(a.file_path!, process.platform);
  if (why) throw invalid(why, { file_path: why });
  // Links are followed first, so a shortcut cannot reach into the app's own folders.
  const file = await fs.promises.realpath(a.file_path!).catch(() => null);
  if (!file || localPathProblem(file, process.platform)) throw invalid("无法读取文件", { file_path: "文件不存在" });
  await mustBePublic(c, file);
  // One handle from here on (TECH-04): what is checked is what is read, even if the path is swapped meanwhile.
  const fd = await fs.promises.open(file, "r").catch(() => null);
  if (!fd) throw invalid("无法读取文件", { file_path: "文件不存在" });
  let staged: string | null = null;
  try {
    const st = await fd.stat({ bigint: true });
    if (!st.isFile()) throw invalid("无法读取文件", { file_path: "文件不存在" });
    // The path must still lead to this very file, outside the app's folders.
    const again = await fs.promises.realpath(a.file_path!).catch(() => null);
    const now = again ? await fs.promises.stat(again, { bigint: true }).catch(() => null) : null;
    if (!again || !now || now.ino !== st.ino || now.dev !== st.dev) throw new ApiProblem(409, "file_changed", "文件刚发生变更", "读取期间路径指向了其他文件 — 请重新发送。");
    await mustBePublic(c, again);
    const size = Number(st.size);
    const head = Buffer.alloc(32);
    await fd.read(head, 0, 32, 0);
    const kind = sniffMedia(new Uint8Array(head));
    const ext = path.extname(file).slice(1).toLowerCase();
    const name = (a.name ?? path.basename(a.file_path!)).slice(0, 120);
    if (kind?.kind === "image") {
      if (size > IMAGE_UPLOAD_MAX_BYTES) throw new ApiProblem(413, "too_large", "图片过大", "图片最大支持 20 MB。");
      return c.ops.uploadImage(c.caller, name, await readAll(fd, IMAGE_UPLOAD_MAX_BYTES));
    }
    if ((EDIT_VIDEO_EXTS as readonly string[]).includes(ext)) {
      if (a.rights_confirmed !== true) throw new ApiProblem(422, "rights_required", "需要确认视频使用权", "如你拥有在 Google Flow 中使用此视频的权限，请发送 rights_confirmed: true。");
      if (size > EDIT_VIDEO_MAX_BYTES) throw new ApiProblem(413, "too_large", "视频过大", "视频最大支持 1 GB。");
      // Copy from the checked handle into the app's own folder; staging then reads only that copy.
      await fs.promises.mkdir(c.uploadDir, { recursive: true });
      staged = path.join(c.uploadDir, `${randomUUID()}.${ext}`);
      await copyFromHandle(fd, staged, EDIT_VIDEO_MAX_BYTES, c.signal);
      return await c.ops.uploadVideo(c.caller, path.extname(name).slice(1).toLowerCase() === ext ? name : `${path.parse(name).name}.${ext}`, staged);
    }
  } finally {
    await fd.close().catch(() => {});
    if (staged) await fs.promises.rm(staged, { force: true }).catch(() => {});
  }
  throw new ApiProblem(415, "unsupported_media_type", "不支持的文件类型", "仅支持 JPG/PNG/WebP 图片或 MP4/MOV/AVI/WMV 视频。");
}

async function mustBePublic(c: McpCoreCtx, file: string) {
  for (const dir of c.privateDirs())
    if (await inside(file, dir))
      throw new ApiProblem(403, "forbidden_path", "禁止读取 Flow Studio 目录", "file_path 不能位于应用的数据或素材库目录内 — 已有输出请使用 output_id、flow_use_output_as_reference 或 ref。", { file_path: "应用内部目录" });
}

/** Reads a whole opened file, never more than `max` bytes (the file may grow after it was checked). */
async function readAll(fd: fs.promises.FileHandle, max: number): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  let total = 0;
  for (;;) {
    const buf = Buffer.alloc(Math.min(1024 * 1024, max + 1 - total));
    const { bytesRead } = await fd.read(buf, 0, buf.length, total);
    if (!bytesRead) break;
    total += bytesRead;
    if (total > max) throw new ApiProblem(413, "too_large", "图片过大", "图片最大支持 20 MB。");
    chunks.push(buf.subarray(0, bytesRead));
  }
  return new Uint8Array(Buffer.concat(chunks));
}

async function copyFromHandle(fd: fs.promises.FileHandle, dest: string, max: number, signal: AbortSignal) {
  const out = await fs.promises.open(dest, "wx");
  try {
    const buf = Buffer.alloc(4 * 1024 * 1024);
    let pos = 0;
    for (;;) {
      if (signal.aborted) throw new ApiProblem(400, "bad_request", "连接中途断开");
      const { bytesRead } = await fd.read(buf, 0, buf.length, pos);
      if (!bytesRead) break;
      pos += bytesRead;
      if (pos > max) throw new ApiProblem(413, "too_large", "视频过大", "视频最大支持 1 GB。");
      await out.write(buf, 0, bytesRead);
    }
  } finally {
    await out.close();
  }
}

export function toolList() {
  return (Object.entries(TOOLS) as [McpToolName, Tool][]).map(([name, t]) => ({
    name,
    title: t.title,
    description: `${SUMMARY.get(name)} 需要密钥权限：${t.scope}。`,
    inputSchema: jsonSchema(t.schema),
    annotations: { title: t.title, ...t.annotations },
  }));
}

export type RpcId = string | number | null;
interface RpcMessage {
  jsonrpc?: unknown;
  id?: RpcId;
  method?: unknown;
  params?: unknown;
}

const rpcError = (id: RpcId, code: number, message: string, data?: unknown) => ({ jsonrpc: "2.0", id, error: { code, message, ...(data !== undefined ? { data } : {}) } });
const rpcResult = (id: RpcId, result: unknown) => ({ jsonrpc: "2.0", id, result });

export interface McpTextResult {
  response: unknown | null;
  httpStatus: 200 | 202 | 400;
  auditLabel: string;
}

/** Transport-agnostic JSON-RPC 2.0 handler shared by Streamable HTTP and stdio. */
export async function handleMcpText(c: McpCoreCtx, rawText: string, opts?: { signalFor?: (id: string | number) => AbortSignal }): Promise<McpTextResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { response: rpcError(null, -32700, "Parse error"), httpStatus: 400, auditLabel: "(JSON 错误)" };
  }
  const batch = Array.isArray(parsed);
  const messages = (batch ? parsed : [parsed]) as RpcMessage[];
  if (!messages.length) {
    return { response: rpcError(null, -32600, "Invalid Request"), httpStatus: 400, auditLabel: "(空)" };
  }
  if (messages.length > MCP_BATCH_MAX) {
    return { response: rpcError(null, -32600, `Batch too large: at most ${MCP_BATCH_MAX} messages per request`), httpStatus: 400, auditLabel: "(批次过大)" };
  }
  const labels: string[] = [];
  const replies: unknown[] = [];
  for (const m of messages) {
    if (!m || typeof m !== "object" || m.jsonrpc !== "2.0") {
      replies.push(rpcError(null, -32600, "Invalid Request"));
      continue;
    }
    if (typeof m.method !== "string") continue; // a response from the client: nothing to do
    const isRequest = m.id !== undefined && m.id !== null;
    labels.push(auditLabel(m.method, m.params));
    if (!isRequest) continue; // notifications (notifications/initialized, cancelled…) get no reply
    const sig = (typeof m.id === "string" || typeof m.id === "number") && opts?.signalFor ? opts.signalFor(m.id) : c.signal;
    const callCtx = sig === c.signal ? c : { ...c, signal: sig };
    const reply = await dispatch(callCtx, m.id as RpcId, m.method, m.params);
    if ((reply as { result?: { isError?: unknown } }).result?.isError === true) labels[labels.length - 1] += MCP_TOOL_ERROR_MARK;
    replies.push(reply);
  }
  const label = labels.join(", ").slice(0, 120) || "?";
  if (!replies.length) return { response: null, httpStatus: 202, auditLabel: label };
  return { response: batch ? replies : replies[0], httpStatus: 200, auditLabel: label };
}

/** Handles one POST /mcp; resolves to the label recorded in the call log (no arguments, AC-API-15). */
export async function handleMcp(c: McpCtx): Promise<string> {
  const method = (c.req.method ?? "GET").toUpperCase();
  if (method !== "POST") {
    c.req.resume();
    throw new ApiProblem(405, "method_not_allowed", "MCP 仅支持 POST", "此服务器不提供独立 SSE 流。", undefined, { allow: "POST" });
  }
  const pv = c.req.headers["mcp-protocol-version"];
  if (typeof pv === "string" && !(MCP_PROTOCOL_VERSIONS as readonly string[]).includes(pv)) {
    c.req.resume();
    throw new ApiProblem(400, "bad_request", "不支持的 MCP 协议版本", `支持的版本：${MCP_PROTOCOL_VERSIONS.join(", ")}。`);
  }
  if (!/^application\/json\b/i.test(String(c.req.headers["content-type"] ?? ""))) {
    c.req.resume();
    throw new ApiProblem(415, "unsupported_media_type", "需要 Content-Type: application/json");
  }
  const raw = await readBody(c.req, MCP_BODY_MAX);
  const r = await handleMcpText(c, raw.toString("utf8"));
  if (r.httpStatus === 202) sendEmpty(c.res, 202);
  else if (r.httpStatus === 400) sendJson(c.res, 400, r.response);
  else if (!c.signal.aborted) sendJson(c.res, 200, r.response);
  return r.auditLabel;
}

/** Audit label of one message: only known methods and tool names, never raw caller text (AC-API-15). */
export function auditLabel(method: string, params: unknown): string {
  if (!KNOWN_METHODS.has(method)) return "(其他)";
  if (method !== "tools/call") return method;
  const name = (params as { name?: unknown } | undefined)?.name;
  return `tools/call ${typeof name === "string" && Object.hasOwn(TOOLS, name) ? name : "(其他)"}`;
}

export async function dispatch(c: McpCoreCtx, id: RpcId, method: string, params: unknown): Promise<unknown> {
  const p = (params && typeof params === "object" ? params : {}) as Record<string, unknown>;
  switch (method) {
    case "initialize": {
      const asked = typeof p.protocolVersion === "string" ? p.protocolVersion : "";
      return rpcResult(id, {
        protocolVersion: (MCP_PROTOCOL_VERSIONS as readonly string[]).includes(asked) ? asked : MCP_PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false, subscribe: false } },
        serverInfo: { name: "flow-studio", title: "GFlow4AI (Flow Studio)", version: c.version },
        instructions:
          c.caller.remote
            ? "GFlow4AI 通过用户 Windows 电脑上的真实 Chrome 驱动 Google Flow 生成图片/视频；每次生成都会消耗真实积分。创建任务时请务必提供 request_id，重试时复用相同的 request_id。当前为远程调用：不支持 file_path（请使用 data_base64 上传图片）；可通过 downloadUrl 访问输出（有效期 1 小时）。使用前请先阅读资源 flowstudio://guide。"
            : "Flow Studio 通过用户电脑上的真实 Chrome 驱动 Google Flow 生成图片/视频；每次生成都会消耗真实积分。创建任务时请务必提供 request_id，重试时复用相同的 request_id。使用前请先阅读资源 flowstudio://guide。",
      });
    }
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: toolList() });
    case "tools/call": {
      const name = typeof p.name === "string" ? p.name : "";
      const tool = (TOOLS as Record<string, Tool | undefined>)[name];
      if (!tool) return rpcError(id, -32602, `Unknown tool: ${name.slice(0, 60)}`);
      try {
        requireScope(c.caller, tool.scope);
        const r = tool.schema.safeParse(p.arguments ?? {});
        if (!r.success) throw invalid("参数无效", zodErrors(r.error));
        const value = c.decorate(await tool.run(c, r.data as never));
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value });
      } catch (e) {
        const prob = toProblem(e).body();
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(prob, null, 2) }], structuredContent: prob, isError: true });
      }
    }
    case "resources/list":
      return rpcResult(id, { resources: [{ uri: API_GUIDE_URI, name: "guide", title: "Agent 使用指南", description: "积分规则、防重幂等、生成模式、模型价格、错误码以及 HTTP/stdio 接入说明。", mimeType: "text/markdown" }] });
    case "resources/templates/list":
      return rpcResult(id, { resourceTemplates: [] });
    case "resources/read": {
      if (p.uri !== API_GUIDE_URI) return rpcError(id, -32002, "Resource not found", { uri: typeof p.uri === "string" ? p.uri.slice(0, 200) : null });
      return rpcResult(id, { contents: [{ uri: API_GUIDE_URI, mimeType: "text/markdown", text: c.guide() }] });
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method.slice(0, 60)}`);
  }
}
