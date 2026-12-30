/** REST routes of the local API (spec §5.8). Each route names the scope it needs; bodies are zod-validated. */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import type http from "node:http";
import path from "node:path";
import type { z } from "zod/v4";
import type { ApiScope } from "../../../../src/studio/api";
import { API_JSON_MAX_BYTES, IDEMPOTENCY_RE, waitSeconds } from "../../../../src/studio/domain/apiRules";
import { EDIT_VIDEO_MAX_BYTES, IMAGE_UPLOAD_MAX_BYTES } from "../../../../src/studio/domain/flow";
import { bodyToFile, readBody, sendFile, sendJson } from "./http";
import { isImageMime, isVideoMime, videoExt, type ApiOps, type Caller } from "./ops";
import { ApiProblem, invalid } from "./problem";
import { CharacterBody, CharacterPatch, EmptyBody, JobBody, OutputPatch, PromptBody, RetryBody, SyncCharactersBody, zodErrors } from "./schemas";

export interface RestCtx {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  url: URL;
  caller: Caller;
  ops: ApiOps;
  /** Aborted when the client goes away (ends long-polls). */
  signal: AbortSignal;
  uploadDir: string;
  /** Adds signed download links to results (AC-RMT-09). */
  decorate(v: unknown): unknown;
}

const send = (c: RestCtx, status: number, body: unknown, headers: Record<string, string> = {}) => sendJson(c.res, status, c.decorate(body), headers);

type Route = { method: string; re: RegExp; scope: ApiScope; run: (c: RestCtx, m: RegExpExecArray) => Promise<void> };

const ID = "([0-9a-f-]{36})";
const CHAR = "([A-Za-z0-9_-]{1,64})";
const CHAR_ID_RE = new RegExp(`^/v1/characters/(?!sync$)${CHAR}$`);

export const requireScope = (caller: Caller, scope: ApiScope) => {
  if (!caller.scopes.includes(scope)) throw new ApiProblem(403, "forbidden", "密钥权限不足", `此操作需要“${scope}”权限；请在设置 → API 与 Agent 中创建具备该权限的新密钥。`);
};

async function json<S extends z.ZodType>(c: RestCtx, schema: S, allowEmpty = false): Promise<z.output<S>> {
  const type = String(c.req.headers["content-type"] ?? "");
  const raw = await readBody(c.req, API_JSON_MAX_BYTES);
  if (!raw.length && allowEmpty) return schema.parse({}) as z.output<S>;
  if (!/^application\/json\b/i.test(type)) throw new ApiProblem(415, "unsupported_media_type", "需要 Content-Type: application/json");
  let data: unknown;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new ApiProblem(400, "bad_request", "JSON 无法解析");
  }
  const r = schema.safeParse(data);
  if (!r.success) throw invalid("数据无效", zodErrors(r.error));
  return r.data as z.output<S>;
}

function idempotencyKey(c: RestCtx): string {
  const k = c.req.headers["idempotency-key"];
  const v = Array.isArray(k) ? k[0] : k;
  if (!v) throw new ApiProblem(400, "idempotency_required", "缺少 Idempotency-Key", "生成任务会消耗积分：请发送 Idempotency-Key 请求头（重试时保持不变）。");
  if (!IDEMPOTENCY_RE.test(v)) throw new ApiProblem(400, "bad_request", "Idempotency-Key 无效", "必须为 1–200 个可见 ASCII 字符。");
  return v;
}

const created = (c: RestCtx, r: { value: { id: string }; created: boolean }) =>
  send(c, r.created ? 201 : 200, r.value, { location: `/v1/jobs/${r.value.id}`, ...(r.created ? {} : { "idempotent-replayed": "true" }) });

function fileName(c: RestCtx, fallback: string): string {
  const h = c.req.headers["x-file-name"];
  let n = typeof h === "string" ? h : "";
  try {
    n = decodeURIComponent(n);
  } catch {
    /* keep as sent */
  }
  n = path.basename(n.replace(/\\/g, "/")).replace(/[\u0000-\u001f]/g, "").slice(0, 120);
  return n || fallback;
}

const ROUTES: Route[] = [
  { method: "GET", re: /^\/v1\/status$/, scope: "read", run: async (c) => send(c, 200, c.ops.status()) },
  { method: "GET", re: /^\/v1\/profiles$/, scope: "read", run: async (c) => send(c, 200, c.ops.listProfiles()) },
  { method: "GET", re: /^\/v1\/models$/, scope: "read", run: async (c) => send(c, 200, c.ops.models()) },
  { method: "GET", re: /^\/v1\/voices$/, scope: "read", run: async (c) => send(c, 200, c.ops.voices()) },
  { method: "GET", re: /^\/v1\/characters$/, scope: "read", run: async (c) => send(c, 200, c.ops.characters()) },
  { method: "POST", re: /^\/v1\/characters$/, scope: "characters", run: async (c) => send(c, 201, await c.ops.createCharacter(c.caller, await json(c, CharacterBody))) },
  { method: "POST", re: /^\/v1\/characters\/sync$/, scope: "characters", run: async (c) => send(c, 201, await c.ops.syncCharacters(c.caller, await json(c, SyncCharactersBody))) },
  {
    method: "PATCH",
    re: CHAR_ID_RE,
    scope: "characters",
    run: async (c, m) => send(c, 200, await c.ops.updateCharacter(c.caller, m[1]!, await json(c, CharacterPatch))),
  },
  {
    method: "DELETE",
    re: CHAR_ID_RE,
    scope: "characters",
    run: async (c, m) => send(c, 200, await c.ops.deleteCharacter(c.caller, m[1]!)),
  },
  {
    method: "POST",
    re: /^\/v1\/references$/,
    scope: "generate",
    run: async (c) => {
      const type = String(c.req.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
      if (isImageMime(type)) {
        const data = await readBody(c.req, IMAGE_UPLOAD_MAX_BYTES);
        if (!data.length) throw invalid("请求体为空 — 请发送图片内容");
        const ext = type === "image/jpeg" ? "jpg" : type.slice(6);
        send(c, 201, await c.ops.uploadImage(c.caller, fileName(c, `ref.${ext}`), new Uint8Array(data)));
        return;
      }
      if (isVideoMime(type)) {
        // Checked before reading what may be a 1 GB body (AC-API-11).
        if (String(c.req.headers["x-rights-confirmed"] ?? "").toLowerCase() !== "true") {
          c.req.resume();
          throw new ApiProblem(422, "rights_required", "需要确认视频使用权", "如你拥有在 Google Flow 中使用此视频的权限，请发送请求头 X-Rights-Confirmed: true。");
        }
        const ext = videoExt(type);
        await fs.promises.mkdir(c.uploadDir, { recursive: true });
        const tmp = path.join(c.uploadDir, `${randomUUID()}.${ext}`);
        let out: Awaited<ReturnType<ApiOps["uploadVideo"]>>;
        try {
          await bodyToFile(c.req, tmp, EDIT_VIDEO_MAX_BYTES);
          let name = fileName(c, `video.${ext}`);
          if (path.extname(name).slice(1).toLowerCase() !== ext) name = `${path.parse(name).name || "video"}.${ext}`;
          out = await c.ops.uploadVideo(c.caller, name, tmp);
        } finally {
          // The app keeps its own copy (content-addressed); the upload is removed before answering.
          await fs.promises.rm(tmp, { force: true }).catch(() => {});
        }
        send(c, 201, out);
        return;
      }
      c.req.resume();
      throw new ApiProblem(415, "unsupported_media_type", "不支持的文件类型", "图片支持 image/png、image/jpeg、image/webp；视频支持 video/mp4、video/quicktime、video/x-msvideo、video/x-ms-wmv。");
    },
  },
  {
    method: "POST",
    re: /^\/v1\/jobs$/,
    scope: "generate",
    run: async (c) => {
      const idem = idempotencyKey(c);
      created(c, c.ops.createJob(c.caller, await json(c, JobBody), idem));
    },
  },
  { method: "GET", re: /^\/v1\/jobs$/, scope: "read", run: async (c) => send(c, 200, c.ops.listJobs(c.caller, c.url.searchParams.get("limit"), c.url.searchParams.get("cursor"))) },
  { method: "GET", re: new RegExp(`^/v1/jobs/${ID}$`), scope: "read", run: async (c, m) => send(c, 200, c.ops.getJob(c.caller, m[1]!)) },
  {
    method: "GET",
    re: new RegExp(`^/v1/jobs/${ID}/wait$`),
    scope: "read",
    run: async (c, m) => {
      const r = await c.ops.waitJob(c.caller, m[1]!, waitSeconds(c.url.searchParams.get("timeout") ?? undefined), c.signal);
      if (!c.signal.aborted) send(c, 200, r.job, { "x-wait-result": r.result });
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/jobs/${ID}/cancel$`),
    scope: "generate",
    run: async (c, m) => {
      await json(c, EmptyBody, true);
      send(c, 200, await c.ops.cancelJob(c.caller, m[1]!));
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/jobs/${ID}/retry$`),
    scope: "generate",
    run: async (c, m) => {
      const body = await json(c, RetryBody, true);
      send(c, 200, await c.ops.retryJob(c.caller, m[1]!, body.force));
    },
  },
  {
    method: "GET",
    re: /^\/v1\/outputs$/,
    scope: "read",
    run: async (c) =>
      send(
        c,
        200,
        c.ops.listOutputs(c.caller, {
          limit: c.url.searchParams.get("limit"),
          cursor: c.url.searchParams.get("cursor"),
          kind: c.url.searchParams.get("kind"),
          favorite: c.url.searchParams.get("favorite"),
          jobId: c.url.searchParams.get("job_id"),
        }),
      ),
  },
  { method: "GET", re: new RegExp(`^/v1/outputs/${ID}$`), scope: "read", run: async (c, m) => send(c, 200, c.ops.getOutput(c.caller, m[1]!)) },
  {
    method: "PATCH",
    re: new RegExp(`^/v1/outputs/${ID}$`),
    scope: "generate",
    run: async (c, m) => {
      const body = await json(c, OutputPatch);
      send(c, 200, await c.ops.favoriteOutput(c.caller, m[1]!, body.favorite));
    },
  },
  {
    method: "DELETE",
    re: new RegExp(`^/v1/outputs/${ID}$`),
    scope: "generate",
    run: async (c, m) => send(c, 200, await c.ops.deleteOutput(c.caller, m[1]!)),
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/outputs/${ID}/reference$`),
    scope: "generate",
    run: async (c, m) => {
      await json(c, EmptyBody, true);
      send(c, 201, await c.ops.useOutputAsReference(c.caller, m[1]!));
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/outputs/${ID}/redownload$`),
    scope: "generate",
    run: async (c, m) => {
      await json(c, EmptyBody, true);
      send(c, 200, await c.ops.redownloadOutput(c.caller, m[1]!));
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/outputs/${ID}/clean-logo$`),
    scope: "generate",
    run: async (c, m) => {
      await json(c, EmptyBody, true);
      send(c, 200, c.ops.cleanOutputLogo(c.caller, m[1]!));
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/outputs/${ID}/(extend|edit)$`),
    scope: "generate",
    run: async (c, m) => {
      const idem = idempotencyKey(c);
      const body = await json(c, PromptBody);
      created(c, c.ops.followUp(c.caller, m[1]!, m[2] as "extend" | "edit", body.prompt, idem));
    },
  },
  {
    method: "POST",
    re: new RegExp(`^/v1/outputs/${ID}/upscale$`),
    scope: "generate",
    run: async (c, m) => {
      const idem = idempotencyKey(c);
      await json(c, EmptyBody, true);
      created(c, c.ops.followUp(c.caller, m[1]!, "upscale", undefined, idem));
    },
  },
  { method: "GET", re: new RegExp(`^/v1/outputs/${ID}/content$`), scope: "read", run: async (c, m) => sendFile(c.req, c.res, c.ops.outputFile(c.caller, m[1]!)) },
  { method: "HEAD", re: new RegExp(`^/v1/outputs/${ID}/content$`), scope: "read", run: async (c, m) => sendFile(c.req, c.res, c.ops.outputFile(c.caller, m[1]!)) },
];

export async function handleRest(c: RestCtx): Promise<void> {
  const method = (c.req.method ?? "GET").toUpperCase();
  const p = c.url.pathname.replace(/\/+$/, "") || "/";
  const hits = ROUTES.map((r) => [r, r.re.exec(p)] as const).filter(([, m]) => m);
  if (!hits.length) {
    c.req.resume();
    throw new ApiProblem(404, "not_found", "路径不存在", "请查看 /v1/openapi.json。");
  }
  const hit = hits.find(([r]) => r.method === method);
  if (!hit) {
    c.req.resume();
    throw new ApiProblem(405, "method_not_allowed", "请求方法不支持", undefined, undefined, { allow: [...new Set(hits.map(([r]) => r.method))].join(", ") });
  }
  const [route, m] = hit;
  requireScope(c.caller, route.scope);
  await route.run(c, m!);
}
