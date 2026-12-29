/** OpenAPI 3.1 description of the local API, built from the same zod schemas that validate requests. */
import { API_JSON_MAX_BYTES, API_LIST_MAX, API_RATE_PER_MIN, API_WAIT_MAX_SEC, apiBaseUrl } from "../../../../src/studio/domain/apiRules";
import { CharacterBody, CharacterPatch, JobBody, PromptBody, jsonSchema } from "./schemas";

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: unknown) => ({ "application/json": { schema } });
const problem = (description: string) => ({ description, content: { "application/problem+json": { schema: ref("Problem") } } });
const ok = (description: string, schema: unknown, extra: Record<string, unknown> = {}) => ({ description, content: json(schema), ...extra });
const idemHeader = { name: "Idempotency-Key", in: "header", required: true, schema: { type: "string", minLength: 1, maxLength: 200 }, description: "Giữ nguyên khi thử lại: cùng khoá + cùng nội dung trả lại việc cũ (200), khác nội dung → 409." };
const idParam = (name: string, what: string) => ({ name, in: "path", required: true, schema: { type: "string", format: "uuid" }, description: what });
const common = { "401": problem("Thiếu khoá, khoá sai hoặc đã thu hồi"), "403": problem("Khoá thiếu quyền / request từ trang web"), "429": problem(`Quá ${API_RATE_PER_MIN} request/phút (Retry-After) hoặc trần credit/ngày`) };

export function openApiDocument(opts: { port: number; version: string; remoteBase?: string | null }) {
  const nullable = (t: string) => ({ type: [t, "null"] });
  const ApiOutput = {
    type: "object",
    properties: {
      id: { type: "string", format: "uuid" },
      index: { type: "integer" },
      kind: { enum: ["image", "video"] },
      variant: { type: "string" },
      width: nullable("integer"),
      height: nullable("integer"),
      durationMs: nullable("integer"),
      bytes: { type: "integer" },
      contentUrl: { type: "string" },
      actions: { type: "object", properties: { extend: { type: "boolean" }, edit: { type: "boolean" }, upscale: { type: ["string", "null"], enum: ["1080p", "720p", null] } } },
    },
  };
  const ApiJob = {
    type: "object",
    properties: {
      id: { type: "string", format: "uuid" },
      status: { enum: ["queued", "running", "done", "failed", "cancelled"] },
      stage: { type: ["string", "null"] },
      mode: { type: "string" },
      model: { type: "string" },
      prompt: { type: "string" },
      aspect: { type: "string" },
      count: { type: "integer" },
      resolution: nullable("string"),
      durationSec: nullable("integer"),
      startImage: nullable("string"),
      endImage: nullable("string"),
      references: { type: "array", items: { type: "string" } },
      characters: { type: "array", items: { type: "string" } },
      editVideo: nullable("string"),
      sourceOutputId: nullable("string"),
      estimate: { type: "integer", description: "Credit ước tính" },
      price: { ...nullable("integer"), description: "Giá Flow hiện ngay trước khi bấm tạo" },
      charged: { ...nullable("integer"), description: "Credit Flow đã trừ" },
      waitingReason: nullable("string"),
      note: nullable("string"),
      error: { type: ["object", "null"], properties: { code: { type: "string" }, message: { type: "string" } } },
      uncertain: { type: "boolean" },
      createdAt: { type: "string", format: "date-time" },
      startedAt: { type: ["string", "null"], format: "date-time" },
      submittedAt: { type: ["string", "null"], format: "date-time" },
      finishedAt: { type: ["string", "null"], format: "date-time" },
      expectedOutputs: { type: "integer" },
      outputs: { type: "array", items: ref("ApiOutput") },
    },
  };
  return {
    openapi: "3.1.0",
    info: {
      title: "Flow Studio local API",
      version: opts.version,
      description: `${opts.remoteBase ? `Địa chỉ từ xa ${opts.remoteBase} (khoá cần bật “Dùng từ xa”).` : `Chỉ nghe trên ${apiBaseUrl(opts.port)}.`} Mọi việc tạo tốn credit thật của tài khoản Flow; luôn gửi Idempotency-Key. JSON ≤ ${API_JSON_MAX_BYTES / 1024} KB, long-poll ≤ ${API_WAIT_MAX_SEC} giây. Request có header Origin bị từ chối (403). Mỗi đầu ra có downloadUrl ký sẵn, mở được 1 giờ không cần header.`,
    },
    servers: [{ url: opts.remoteBase ?? apiBaseUrl(opts.port) }],
    security: [{ bearer: [] }],
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer", description: "Khoá fsk_… tạo trong Cài đặt → API & agent" } },
      schemas: {
        Problem: {
          type: "object",
          required: ["type", "title", "status", "code"],
          properties: { type: { type: "string" }, title: { type: "string" }, status: { type: "integer" }, detail: { type: "string" }, code: { type: "string" }, errors: { type: "object", additionalProperties: { type: "string" } } },
        },
        JobBody: jsonSchema(JobBody),
        PromptBody: jsonSchema(PromptBody),
        CharacterBody: jsonSchema(CharacterBody),
        CharacterPatch: jsonSchema(CharacterPatch),
        ApiJob,
        ApiOutput,
        Reference: { type: "object", properties: { ref: { type: "string" }, kind: { enum: ["image", "video"] }, name: { type: "string" }, bytes: { type: "integer" }, durationMs: nullable("integer") } },
      },
    },
    paths: {
      "/v1/health": { get: { summary: "Còn chạy không", security: [], responses: { "200": ok("OK", { type: "object", properties: { ok: { type: "boolean" }, version: { type: "string" } } }) } } },
      "/v1/openapi.json": { get: { summary: "Tài liệu này", security: [], responses: { "200": ok("OpenAPI 3.1", { type: "object" }) } } },
      "/v1/status": { get: { summary: "Hồ sơ, hàng chờ, credit (quyền read)", responses: { "200": ok("Trạng thái", { type: "object" }), ...common } } },
      "/v1/models": { get: { summary: "Model, chế độ, tuỳ chọn, giá (quyền read)", responses: { "200": ok("Model", { type: "object" }), ...common } } },
      "/v1/voices": { get: { summary: "30 giọng Flow (quyền read)", responses: { "200": ok("Giọng", { type: "object" }), ...common } } },
      "/v1/references": {
        post: {
          summary: "Tải ảnh (≤ 20 MB) hoặc video (≤ 1 GB) tham chiếu (quyền generate)",
          parameters: [
            { name: "X-Rights-Confirmed", in: "header", schema: { const: "true" }, description: "Bắt buộc với video" },
            { name: "X-File-Name", in: "header", schema: { type: "string" }, description: "Tên tệp (URL-encoded), tuỳ chọn" },
          ],
          requestBody: { required: true, content: { "image/png": {}, "image/jpeg": {}, "image/webp": {}, "video/mp4": {}, "video/quicktime": {}, "video/x-msvideo": {}, "video/x-ms-wmv": {} } },
          responses: { "201": ok("ref", ref("Reference")), "413": problem("Quá lớn"), "415": problem("Loại tệp không nhận"), "422": problem("rights_required / không phải ảnh"), ...common },
        },
      },
      "/v1/jobs": {
        post: {
          summary: "Tạo việc (quyền generate, tốn credit)",
          parameters: [idemHeader],
          requestBody: { required: true, content: json(ref("JobBody")) },
          responses: {
            "201": ok("Đã thêm vào hàng chờ", ref("ApiJob")),
            "200": ok("Cùng Idempotency-Key + cùng nội dung: việc cũ", ref("ApiJob")),
            "400": problem("Thiếu Idempotency-Key"),
            "409": problem("Idempotency-Key đã dùng cho nội dung khác / chưa có hồ sơ"),
            "422": problem("Dữ liệu sai theo Flow (errors theo trường)"),
            ...common,
          },
        },
        get: {
          summary: "Việc của khoá này, mới nhất trước (quyền read)",
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: API_LIST_MAX } },
            { name: "cursor", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": ok("Trang", { type: "object", properties: { jobs: { type: "array", items: ref("ApiJob") }, nextCursor: nullable("string") } }), ...common },
        },
      },
      "/v1/jobs/{id}": { get: { summary: "Một việc (quyền read)", parameters: [idParam("id", "id việc")], responses: { "200": ok("Việc", ref("ApiJob")), "404": problem("Không có / không thuộc khoá"), ...common } } },
      "/v1/jobs/{id}/wait": {
        get: {
          summary: `Chờ việc đổi trạng thái, tối đa ${API_WAIT_MAX_SEC} giây (quyền read)`,
          parameters: [idParam("id", "id việc"), { name: "timeout", in: "query", schema: { type: "number", minimum: 0 }, description: `Giây; app giới hạn ${API_WAIT_MAX_SEC}` }],
          responses: { "200": ok("Trạng thái lúc trả (header X-Wait-Result: final|changed|timeout)", ref("ApiJob")), "404": problem("Không có / không thuộc khoá"), ...common },
        },
      },
      "/v1/jobs/{id}/cancel": { post: { summary: "Huỷ (quyền generate; credit Flow đã trừ không hoàn)", parameters: [idParam("id", "id việc")], responses: { "200": ok("Việc", ref("ApiJob")), "404": problem("Không có"), ...common } } },
      "/v1/outputs/{id}/extend": {
        post: { summary: "Kéo dài video Veo (quyền generate)", parameters: [idParam("id", "id kết quả"), idemHeader], requestBody: { required: true, content: json(ref("PromptBody")) }, responses: { "201": ok("Việc mới", ref("ApiJob")), "422": problem("not_extendable"), ...common } },
      },
      "/v1/outputs/{id}/edit": {
        post: { summary: "Sửa video bằng câu lệnh — Flow dùng Omni 1.1 Flash (quyền generate)", parameters: [idParam("id", "id kết quả"), idemHeader], requestBody: { required: true, content: json(ref("PromptBody")) }, responses: { "201": ok("Việc mới", ref("ApiJob")), "422": problem("not_editable"), ...common } },
      },
      "/v1/outputs/{id}/upscale": { post: { summary: "Bản 1080p/720p, 0 credit (quyền generate)", parameters: [idParam("id", "id kết quả"), idemHeader], responses: { "201": ok("Việc mới", ref("ApiJob")), "422": problem("not_upscalable"), ...common } } },
      "/v1/outputs/{id}/content": { get: { summary: "Tải tệp kết quả (quyền read, hỗ trợ Range)", parameters: [idParam("id", "id kết quả")], responses: { "200": { description: "Tệp" }, "206": { description: "Một đoạn" }, "404": problem("Không có"), "410": problem("Tệp không còn trên máy"), ...common } } },
      "/v1/characters": {
        get: { summary: "Nhân vật dùng chung (quyền read)", responses: { "200": ok("Nhân vật", { type: "object" }), ...common } },
        post: { summary: "Tạo nhân vật (quyền characters)", requestBody: { required: true, content: json(ref("CharacterBody")) }, responses: { "201": ok("Nhân vật", { type: "object" }), "422": problem("Dữ liệu sai"), ...common } },
      },
      "/v1/characters/{id}": {
        patch: { summary: "Sửa nhân vật (quyền characters)", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], requestBody: { required: true, content: json(ref("CharacterPatch")) }, responses: { "200": ok("Nhân vật", { type: "object" }), "404": problem("Không có"), ...common } },
      },
      "/mcp": { post: { summary: "MCP Streamable HTTP (JSON-RPC 2.0); 14 công cụ flow_*", requestBody: { required: true, content: json({ type: "object" }) }, responses: { "200": ok("JSON-RPC", { type: "object" }), "202": { description: "Chỉ có notification" } } } },
    },
  };
}
