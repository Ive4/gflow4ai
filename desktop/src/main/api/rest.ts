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
import { CharacterBody, CharacterPatch, EmptyBody, JobBody, PromptBody, zodErrors } from "./schemas";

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

export const requireScope = (caller: Caller, scope: ApiScope) => {
  if (!caller.scopes.includes(scope)) throw new ApiProblem(403, "forbidden", "Khoá thiếu quyền", `Thao tác này cần quyền “${scope}”; tạo khoá mới có quyền đó trong Cài đặt → API & agent.`);
};

async function json<S extends z.ZodType>(c: RestCtx, schema: S, allowEmpty = false): Promise<z.output<S>> {
  const type = String(c.req.headers["content-type"] ?? "");
  const raw = await readBody(c.req, API_JSON_MAX_BYTES);
  if (!raw.length && allowEmpty) return schema.parse({}) as z.output<S>;
  if (!/^application\/json\b/i.test(type)) throw new ApiProblem(415, "unsupported_media_type", "Cần Content-Type: application/json");
  let data: unknown;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new ApiProblem(400, "bad_request", "JSON không đọc được");
  }
  const r = schema.safeParse(data);
  if (!r.success) throw invalid("Dữ liệu chưa hợp lệ", zodErrors(r.error));
  return r.data as z.output<S>;
}

function idempotencyKey(c: RestCtx): string {
  const k = c.req.headers["idempotency-key"];
  const v = Array.isArray(k) ? k[0] : k;
  if (!v) throw new ApiProblem(400, "idempotency_required", "Thiếu Idempotency-Key", "Việc tạo tốn credit: gửi header Idempotency-Key (giữ nguyên khi thử lại).");
  if (!IDEMPOTENCY_RE.test(v)) throw new ApiProblem(400, "bad_request", "Idempotency-Key không hợp lệ", "1–200 ký tự ASCII nhìn thấy được.");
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
  { method: "GET", re: /^\/v1\/models$/, scope: "read", run: async (c) => send(c, 200, c.ops.models()) },
  { method: "GET", re: /^\/v1\/voices$/, scope: "read", run: async (c) => send(c, 200, c.ops.voices()) },
  { method: "GET", re: /^\/v1\/characters$/, scope: "read", run: async (c) => send(c, 200, c.ops.characters()) },
  { method: "POST", re: /^\/v1\/characters$/, scope: "characters", run: async (c) => send(c, 201, await c.ops.createCharacter(c.caller, await json(c, CharacterBody))) },
  {
    method: "PATCH",
    re: new RegExp(`^/v1/characters/${CHAR}$`),
    scope: "characters",
    run: async (c, m) => send(c, 200, await c.ops.updateCharacter(c.caller, m[1]!, await json(c, CharacterPatch))),
  },
  {
    method: "POST",
    re: /^\/v1\/references$/,
    scope: "generate",
    run: async (c) => {
      const type = String(c.req.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
      if (isImageMime(type)) {
        const data = await readBody(c.req, IMAGE_UPLOAD_MAX_BYTES);
        if (!data.length) throw invalid("Thân yêu cầu trống — gửi nội dung ảnh");
        const ext = type === "image/jpeg" ? "jpg" : type.slice(6);
        send(c, 201, await c.ops.uploadImage(c.caller, fileName(c, `ref.${ext}`), new Uint8Array(data)));
        return;
      }
      if (isVideoMime(type)) {
        // Checked before reading what may be a 1 GB body (AC-API-11).
        if (String(c.req.headers["x-rights-confirmed"] ?? "").toLowerCase() !== "true") {
          c.req.resume();
          throw new ApiProblem(422, "rights_required", "Cần xác nhận quyền dùng video", "Gửi header X-Rights-Confirmed: true khi bạn có quyền dùng video này trong Google Flow.");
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
      throw new ApiProblem(415, "unsupported_media_type", "Loại tệp không nhận", "Ảnh image/png, image/jpeg, image/webp; video video/mp4, video/quicktime, video/x-msvideo, video/x-ms-wmv.");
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
    throw new ApiProblem(404, "not_found", "Không có đường dẫn này", "Xem /v1/openapi.json.");
  }
  const hit = hits.find(([r]) => r.method === method);
  if (!hit) {
    c.req.resume();
    throw new ApiProblem(405, "method_not_allowed", "Sai phương thức", undefined, undefined, { allow: [...new Set(hits.map(([r]) => r.method))].join(", ") });
  }
  const [route, m] = hit;
  requireScope(c.caller, route.scope);
  await route.run(c, m!);
}
