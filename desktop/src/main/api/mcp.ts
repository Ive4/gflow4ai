/**
 * MCP over Streamable HTTP (JSON responses, no server-initiated stream): the 14 tools of spec §5.8 run the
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
import { CharacterBody, FollowUpArgs, GenerateArgs, JobIdArgs, jsonSchema, ListArgs, NoArgs, UpscaleArgs, UploadArgs, WaitArgs, zodErrors } from "./schemas";

export const MCP_BODY_MAX = 28 * 1024 * 1024;
/** Messages in one JSON-RPC batch: each still runs as its own operation, so a batch cannot hide many calls in one request. */
export const MCP_BATCH_MAX = 10;
/** Methods the audit log may name; anything else is logged as "(khác)" so caller-chosen text never lands in the log. */
const KNOWN_METHODS = new Set(["initialize", "ping", "tools/list", "tools/call", "resources/list", "resources/templates/list", "resources/read", "notifications/initialized", "notifications/cancelled"]);
/** Suffix on an audit label whose tool call answered with isError (HTTP stays 200, as MCP requires). */
export const MCP_TOOL_ERROR_MARK = " · lỗi";

export interface McpCtx {
  req: http.IncomingMessage;
  res: http.ServerResponse;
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
  run(c: McpCtx, args: never): Promise<unknown>;
}

const SUMMARY = new Map<string, string>(MCP_TOOLS);

const TOOLS: Record<McpToolName, Tool> = {
  flow_status: { title: "Trạng thái Flow Studio", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.status() },
  flow_models: { title: "Model và giá", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.models() },
  flow_upload_reference: {
    title: "Tải ảnh/video tham chiếu",
    scope: "generate",
    schema: UploadArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: async (c, a: z.output<typeof UploadArgs>) => upload(c, a),
  },
  flow_generate: {
    title: "Tạo ảnh/video (tốn credit)",
    scope: "generate",
    schema: GenerateArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof GenerateArgs>) => {
      const { request_id, ...body } = a;
      const r = c.ops.createJob(c.caller, body, request_id);
      return { ...r.value, replayed: !r.created };
    },
  },
  flow_get_job: { title: "Xem một việc", scope: "read", schema: JobIdArgs, annotations: { readOnlyHint: true }, run: async (c, a: z.output<typeof JobIdArgs>) => c.ops.getJob(c.caller, a.job_id) },
  flow_wait_job: {
    title: "Chờ việc đổi trạng thái",
    scope: "read",
    schema: WaitArgs,
    annotations: { readOnlyHint: true },
    run: async (c, a: z.output<typeof WaitArgs>) => {
      const r = await c.ops.waitJob(c.caller, a.job_id, waitSeconds(a.timeout_sec), c.signal);
      return { ...r.job, waitResult: r.result };
    },
  },
  flow_list_jobs: { title: "Liệt kê việc", scope: "read", schema: ListArgs, annotations: { readOnlyHint: true }, run: async (c, a: z.output<typeof ListArgs>) => c.ops.listJobs(c.caller, a.limit, a.cursor) },
  flow_cancel_job: {
    title: "Huỷ việc",
    scope: "generate",
    schema: JobIdArgs,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof JobIdArgs>) => c.ops.cancelJob(c.caller, a.job_id),
  },
  flow_extend_video: {
    title: "Kéo dài video Veo (tốn credit)",
    scope: "generate",
    schema: FollowUpArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof FollowUpArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "extend", a.prompt, a.request_id)),
  },
  flow_edit_video: {
    title: "Sửa video bằng câu lệnh (tốn credit)",
    scope: "generate",
    schema: FollowUpArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof FollowUpArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "edit", a.prompt, a.request_id)),
  },
  flow_upscale: {
    title: "Bản nâng chất lượng",
    scope: "generate",
    schema: UpscaleArgs,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: async (c, a: z.output<typeof UpscaleArgs>) => replayed(c.ops.followUp(c.caller, a.output_id, "upscale", undefined, a.request_id)),
  },
  flow_list_characters: { title: "Nhân vật", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.characters() },
  flow_create_character: {
    title: "Tạo nhân vật",
    scope: "characters",
    schema: CharacterBody,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: async (c, a: z.output<typeof CharacterBody>) => c.ops.createCharacter(c.caller, a),
  },
  flow_list_voices: { title: "Giọng có sẵn", scope: "read", schema: NoArgs, annotations: { readOnlyHint: true }, run: async (c) => c.ops.voices() },
};

const replayed = (r: { value: object; created: boolean }) => ({ ...r.value, replayed: !r.created });

async function upload(c: McpCtx, a: z.output<typeof UploadArgs>) {
  if (a.data_base64) {
    const data = Buffer.from(a.data_base64, "base64");
    if (data.length > IMAGE_UPLOAD_MAX_BYTES) throw new ApiProblem(413, "too_large", "Ảnh quá lớn", "Ảnh tối đa 20 MB.");
    const kind = sniffMedia(new Uint8Array(data.subarray(0, 32)));
    if (kind?.kind !== "image") throw new ApiProblem(415, "unsupported_media_type", "Chỉ nhận ảnh JPG/PNG/WebP qua data_base64", "Video: dùng file_path hoặc POST /v1/references.");
    return c.ops.uploadImage(c.caller, a.name ?? `ref.${kind.ext}`, new Uint8Array(data));
  }
  // AC-RMT-08 — a remote agent's path names a file on someone else's machine; never read this computer's disk for it.
  if (c.caller.remote) throw new ApiProblem(403, "remote_file_path", "Từ xa không nhận file_path", "file_path là tệp trên máy chạy app; agent từ xa gửi ảnh qua data_base64 hoặc video qua POST /v1/references.", { file_path: "Không dùng được từ xa" });
  // Checked before the file system is touched: no UNC/device path (Windows would contact a network host), no ADS.
  const why = localPathProblem(a.file_path!, process.platform);
  if (why) throw invalid(why, { file_path: why });
  // Links are followed first, so a shortcut cannot reach into the app's own folders.
  const file = await fs.promises.realpath(a.file_path!).catch(() => null);
  if (!file || localPathProblem(file, process.platform)) throw invalid("Không đọc được tệp", { file_path: "Không có tệp này" });
  await mustBePublic(c, file);
  // One handle from here on (TECH-04): what is checked is what is read, even if the path is swapped meanwhile.
  const fd = await fs.promises.open(file, "r").catch(() => null);
  if (!fd) throw invalid("Không đọc được tệp", { file_path: "Không có tệp này" });
  let staged: string | null = null;
  try {
    const st = await fd.stat({ bigint: true });
    if (!st.isFile()) throw invalid("Không đọc được tệp", { file_path: "Không có tệp này" });
    // The path must still lead to this very file, outside the app's folders.
    const again = await fs.promises.realpath(a.file_path!).catch(() => null);
    const now = again ? await fs.promises.stat(again, { bigint: true }).catch(() => null) : null;
    if (!again || !now || now.ino !== st.ino || now.dev !== st.dev) throw new ApiProblem(409, "file_changed", "Tệp vừa bị thay đổi", "Đường dẫn trỏ sang tệp khác trong lúc đọc — gửi lại.");
    await mustBePublic(c, again);
    const size = Number(st.size);
    const head = Buffer.alloc(32);
    await fd.read(head, 0, 32, 0);
    const kind = sniffMedia(new Uint8Array(head));
    const ext = path.extname(file).slice(1).toLowerCase();
    const name = (a.name ?? path.basename(a.file_path!)).slice(0, 120);
    if (kind?.kind === "image") {
      if (size > IMAGE_UPLOAD_MAX_BYTES) throw new ApiProblem(413, "too_large", "Ảnh quá lớn", "Ảnh tối đa 20 MB.");
      return c.ops.uploadImage(c.caller, name, await readAll(fd, IMAGE_UPLOAD_MAX_BYTES));
    }
    if ((EDIT_VIDEO_EXTS as readonly string[]).includes(ext)) {
      if (a.rights_confirmed !== true) throw new ApiProblem(422, "rights_required", "Cần xác nhận quyền dùng video", "Gửi rights_confirmed: true khi bạn có quyền dùng video này trong Google Flow.");
      if (size > EDIT_VIDEO_MAX_BYTES) throw new ApiProblem(413, "too_large", "Video quá lớn", "Video tối đa 1 GB.");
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
  throw new ApiProblem(415, "unsupported_media_type", "Loại tệp không nhận", "Ảnh JPG/PNG/WebP hoặc video MP4/MOV/AVI/WMV.");
}

async function mustBePublic(c: McpCtx, file: string) {
  for (const dir of c.privateDirs())
    if (await inside(file, dir))
      throw new ApiProblem(403, "forbidden_path", "Không đọc thư mục của Flow Studio", "file_path không được nằm trong thư mục dữ liệu hay thư viện của app — kết quả có sẵn hãy dùng output_id hoặc ref.", { file_path: "Thư mục của app" });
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
    if (total > max) throw new ApiProblem(413, "too_large", "Ảnh quá lớn", "Ảnh tối đa 20 MB.");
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
      if (signal.aborted) throw new ApiProblem(400, "bad_request", "Kết nối bị ngắt giữa chừng");
      const { bytesRead } = await fd.read(buf, 0, buf.length, pos);
      if (!bytesRead) break;
      pos += bytesRead;
      if (pos > max) throw new ApiProblem(413, "too_large", "Video quá lớn", "Video tối đa 1 GB.");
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
    description: `${SUMMARY.get(name)} Cần quyền khoá: ${t.scope}.`,
    inputSchema: jsonSchema(t.schema),
    annotations: { title: t.title, ...t.annotations },
  }));
}

type RpcId = string | number | null;
interface RpcMessage {
  jsonrpc?: unknown;
  id?: RpcId;
  method?: unknown;
  params?: unknown;
}

const rpcError = (id: RpcId, code: number, message: string, data?: unknown) => ({ jsonrpc: "2.0", id, error: { code, message, ...(data !== undefined ? { data } : {}) } });
const rpcResult = (id: RpcId, result: unknown) => ({ jsonrpc: "2.0", id, result });

/** Handles one POST /mcp; resolves to the label recorded in the call log (no arguments, AC-API-15). */
export async function handleMcp(c: McpCtx): Promise<string> {
  const method = (c.req.method ?? "GET").toUpperCase();
  if (method !== "POST") {
    c.req.resume();
    throw new ApiProblem(405, "method_not_allowed", "MCP chỉ nhận POST", "Máy chủ này không mở luồng SSE riêng.", undefined, { allow: "POST" });
  }
  const pv = c.req.headers["mcp-protocol-version"];
  if (typeof pv === "string" && !(MCP_PROTOCOL_VERSIONS as readonly string[]).includes(pv)) {
    c.req.resume();
    throw new ApiProblem(400, "bad_request", "Phiên bản MCP không hỗ trợ", `Hỗ trợ: ${MCP_PROTOCOL_VERSIONS.join(", ")}.`);
  }
  if (!/^application\/json\b/i.test(String(c.req.headers["content-type"] ?? ""))) {
    c.req.resume();
    throw new ApiProblem(415, "unsupported_media_type", "Cần Content-Type: application/json");
  }
  const raw = await readBody(c.req, MCP_BODY_MAX);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.toString("utf8"));
  } catch {
    sendJson(c.res, 400, rpcError(null, -32700, "Parse error"));
    return "(lỗi JSON)";
  }
  const batch = Array.isArray(parsed);
  const messages = (batch ? parsed : [parsed]) as RpcMessage[];
  if (!messages.length) {
    sendJson(c.res, 400, rpcError(null, -32600, "Invalid Request"));
    return "(rỗng)";
  }
  if (messages.length > MCP_BATCH_MAX) {
    sendJson(c.res, 400, rpcError(null, -32600, `Batch too large: at most ${MCP_BATCH_MAX} messages per request`));
    return "(lô quá lớn)";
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
    const reply = await dispatch(c, m.id as RpcId, m.method, m.params);
    if ((reply as { result?: { isError?: unknown } }).result?.isError === true) labels[labels.length - 1] += MCP_TOOL_ERROR_MARK;
    replies.push(reply);
  }
  if (!replies.length) sendEmpty(c.res, 202);
  else if (!c.signal.aborted) sendJson(c.res, 200, batch ? replies : replies[0]);
  return labels.join(", ").slice(0, 120) || "?";
}

/** Audit label of one message: only known methods and tool names, never raw caller text (AC-API-15). */
export function auditLabel(method: string, params: unknown): string {
  if (!KNOWN_METHODS.has(method)) return "(khác)";
  if (method !== "tools/call") return method;
  const name = (params as { name?: unknown } | undefined)?.name;
  return `tools/call ${typeof name === "string" && Object.hasOwn(TOOLS, name) ? name : "(khác)"}`;
}

async function dispatch(c: McpCtx, id: RpcId, method: string, params: unknown): Promise<unknown> {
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
            ? "GFlow4AI tạo ảnh/video bằng Google Flow trong Chrome thật trên máy Windows của người dùng; mỗi việc tạo tốn credit thật. Luôn gửi request_id khi tạo việc và gửi lại đúng request_id khi thử lại. Đang gọi từ xa: không dùng file_path (gửi ảnh qua data_base64); mở kết quả bằng downloadUrl (hết hạn sau 1 giờ). Đọc resource flowstudio://guide trước khi dùng."
            : "Flow Studio tạo ảnh/video bằng Google Flow trong Chrome thật của người dùng; mỗi việc tạo tốn credit thật. Luôn gửi request_id khi tạo việc và gửi lại đúng request_id khi thử lại. Đọc resource flowstudio://guide trước khi dùng.",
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
        if (!r.success) throw invalid("Tham số chưa hợp lệ", zodErrors(r.error));
        const value = c.decorate(await tool.run(c, r.data as never));
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value });
      } catch (e) {
        const prob = toProblem(e).body();
        return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(prob, null, 2) }], structuredContent: prob, isError: true });
      }
    }
    case "resources/list":
      return rpcResult(id, { resources: [{ uri: API_GUIDE_URI, name: "guide", title: "Hướng dẫn cho agent", description: "Quy tắc credit, chống tạo trùng, chế độ, model, giá và mã lỗi.", mimeType: "text/markdown" }] });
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
