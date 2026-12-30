/** OpenAPI 3.1 description of the local API, built from the same zod schemas that validate requests. */
import { API_JSON_MAX_BYTES, API_LIST_MAX, API_RATE_PER_MIN, API_WAIT_MAX_SEC, apiBaseUrl } from "../../../../src/studio/domain/apiRules";
import { CharacterBody, CharacterPatch, JobBody, OutputPatch, PromptBody, RetryBody, SyncCharactersBody, jsonSchema } from "./schemas";

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: unknown) => ({ "application/json": { schema } });
const problem = (description: string) => ({ description, content: { "application/problem+json": { schema: ref("Problem") } } });
const ok = (description: string, schema: unknown, extra: Record<string, unknown> = {}) => ({ description, content: json(schema), ...extra });
const idemHeader = { name: "Idempotency-Key", in: "header", required: true, schema: { type: "string", minLength: 1, maxLength: 200 }, description: "重试时保持不变：相同键 + 相同内容返回原任务（200），不同内容返回 409。" };
const idParam = (name: string, what: string) => ({ name, in: "path", required: true, schema: { type: "string", format: "uuid" }, description: what });
const common = { "401": problem("缺少密钥、密钥错误或已吊销"), "403": problem("密钥权限不足或来自网页的请求"), "429": problem(`超过每分钟 ${API_RATE_PER_MIN} 次请求（见 Retry-After）或达到密钥每日积分上限`) };

export function openApiDocument(opts: { port: number; version: string; remoteBase?: string | null }) {
  const nullable = (t: string) => ({ type: [t, "null"] });
  const LogoInfo = {
    type: ["object", "null"],
    properties: {
      state: { enum: ["pending", "cleaned", "none", "failed"] },
      note: nullable("string"),
      hasOriginal: { type: "boolean" },
    },
  };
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
      favorite: { type: "boolean" },
      logo: LogoInfo,
      contentUrl: { type: "string" },
      downloadUrl: { type: "string" },
      actions: { type: "object", properties: { extend: { type: "boolean" }, edit: { type: "boolean" }, upscale: { type: ["string", "null"], enum: ["1080p", "720p", null] } } },
    },
  };
  const ApiOutputDetail = {
    type: "object",
    properties: {
      ...ApiOutput.properties,
      jobId: { type: "string", format: "uuid" },
      prompt: { type: "string" },
      inFlow: { type: "boolean" },
      fileExists: { type: "boolean" },
      createdAt: { type: "string", format: "date-time" },
    },
  };
  const ApiProfile = {
    type: "object",
    properties: {
      id: { type: "string", format: "uuid" },
      sessionState: { enum: ["signed_in", "signed_out", "unknown"] },
      chromeState: { enum: ["stopped", "starting", "running", "stopping", "error"] },
      ready: { type: "boolean" },
      busy: { type: "boolean" },
      held: { type: "boolean" },
      holdReason: nullable("string"),
      credits: nullable("integer"),
      creditsAt: { type: ["string", "null"], format: "date-time" },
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
      estimate: { type: "integer", description: "预估积分" },
      price: { ...nullable("integer"), description: "提交前从 Flow 读取的实际价格" },
      charged: { ...nullable("integer"), description: "Flow 实际扣除的积分" },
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
      description: `${opts.remoteBase ? `远程地址 ${opts.remoteBase}（密钥需开启“远程使用”）。` : `仅监听 ${apiBaseUrl(opts.port)}。`} 所有生成任务都会消耗真实 Flow 积分，创建时务必发送 Idempotency-Key。JSON ≤ ${API_JSON_MAX_BYTES / 1024} KB，长轮询 ≤ ${API_WAIT_MAX_SEC} 秒。携带 Origin 请求头的请求一律拒绝（403）。每个输出都附带签名的 downloadUrl，1 小时内无需请求头即可访问。`,
    },
    servers: [{ url: opts.remoteBase ?? apiBaseUrl(opts.port) }],
    security: [{ bearer: [] }],
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer", description: "在设置 → API 与 Agent 中创建的 fsk_… 密钥" } },
      schemas: {
        Problem: {
          type: "object",
          required: ["type", "title", "status", "code"],
          properties: { type: { type: "string" }, title: { type: "string" }, status: { type: "integer" }, detail: { type: "string" }, code: { type: "string" }, errors: { type: "object", additionalProperties: { type: "string" } } },
        },
        JobBody: jsonSchema(JobBody),
        PromptBody: jsonSchema(PromptBody),
        OutputPatch: jsonSchema(OutputPatch),
        RetryBody: jsonSchema(RetryBody),
        CharacterBody: jsonSchema(CharacterBody),
        CharacterPatch: jsonSchema(CharacterPatch),
        SyncCharactersBody: jsonSchema(SyncCharactersBody),
        ApiJob,
        ApiOutput,
        ApiOutputDetail,
        ApiProfile,
        Reference: { type: "object", properties: { ref: { type: "string" }, kind: { enum: ["image", "video"] }, name: { type: "string" }, bytes: { type: "integer" }, durationMs: nullable("integer") } },
      },
    },
    paths: {
      "/v1/health": { get: { summary: "健康检查", security: [], responses: { "200": ok("OK", { type: "object", properties: { ok: { type: "boolean" }, version: { type: "string" } } }) } } },
      "/v1/openapi.json": { get: { summary: "OpenAPI 3.1 接口文档", security: [], responses: { "200": ok("OpenAPI 3.1", { type: "object" }) } } },
      "/v1/status": { get: { summary: "配置文件汇总、队列与积分状态（read 权限）", responses: { "200": ok("状态", { type: "object" }), ...common } } },
      "/v1/profiles": { get: { summary: "各配置文件就绪状态、暂停原因与可用积分摘要（read 权限，脱敏）", responses: { "200": ok("配置文件列表", { type: "object", properties: { profiles: { type: "array", items: ref("ApiProfile") } } }), ...common } } },
      "/v1/models": { get: { summary: "模型、模式、参数选项与积分价格（read 权限）", responses: { "200": ok("模型列表", { type: "object" }), ...common } } },
      "/v1/voices": { get: { summary: "30 种 Flow 内置音色（read 权限）", responses: { "200": ok("音色列表", { type: "object" }), ...common } } },
      "/v1/references": {
        post: {
          summary: "上传参考图片（≤ 20 MB）或视频（≤ 1 GB）（generate 权限）",
          parameters: [
            { name: "X-Rights-Confirmed", in: "header", schema: { const: "true" }, description: "上传视频时必填" },
            { name: "X-File-Name", in: "header", schema: { type: "string" }, description: "文件名（URL 编码），可选" },
          ],
          requestBody: { required: true, content: { "image/png": {}, "image/jpeg": {}, "image/webp": {}, "video/mp4": {}, "video/quicktime": {}, "video/x-msvideo": {}, "video/x-ms-wmv": {} } },
          responses: { "201": ok("ref", ref("Reference")), "413": problem("文件过大"), "415": problem("不支持的文件类型"), "422": problem("缺少使用权确认或图片格式无效"), ...common },
        },
      },
      "/v1/jobs": {
        post: {
          summary: "创建生成任务（generate 权限，消耗积分）",
          parameters: [idemHeader],
          requestBody: { required: true, content: json(ref("JobBody")) },
          responses: {
            "201": ok("已加入队列", ref("ApiJob")),
            "200": ok("相同 Idempotency-Key + 相同内容：返回原任务", ref("ApiJob")),
            "400": problem("缺少 Idempotency-Key"),
            "409": problem("Idempotency-Key 冲突或暂无配置文件"),
            "422": problem("不符合 Flow 规则（按字段返回 errors）"),
            ...common,
          },
        },
        get: {
          summary: "列出当前密钥创建的任务，按最新优先（read 权限）",
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: API_LIST_MAX } },
            { name: "cursor", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": ok("分页结果", { type: "object", properties: { jobs: { type: "array", items: ref("ApiJob") }, nextCursor: nullable("string") } }), ...common },
        },
      },
      "/v1/jobs/{id}": { get: { summary: "查看单个任务（read 权限）", parameters: [idParam("id", "任务 ID")], responses: { "200": ok("任务详情", ref("ApiJob")), "404": problem("不存在或不属于当前密钥"), ...common } } },
      "/v1/jobs/{id}/wait": {
        get: {
          summary: `等待任务状态变化，最长 ${API_WAIT_MAX_SEC} 秒（read 权限）`,
          parameters: [idParam("id", "任务 ID"), { name: "timeout", in: "query", schema: { type: "number", minimum: 0 }, description: `等待秒数；应用上限 ${API_WAIT_MAX_SEC}` }],
          responses: { "200": ok("当前任务状态（响应头 X-Wait-Result: final|changed|timeout）", ref("ApiJob")), "404": problem("不存在或不属于当前密钥"), ...common },
        },
      },
      "/v1/jobs/{id}/cancel": { post: { summary: "取消任务（generate 权限；Flow 已扣积分不退还）", parameters: [idParam("id", "任务 ID")], responses: { "200": ok("任务详情", ref("ApiJob")), "404": problem("不存在或不属于当前密钥"), ...common } } },
      "/v1/jobs/{id}/retry": {
        post: {
          summary: "重试失败或已取消的任务（generate 权限；续传下载 0 积分，重新生成计入每日积分上限）",
          parameters: [idParam("id", "任务 ID")],
          requestBody: { required: false, content: json(ref("RetryBody")) },
          responses: {
            "200": ok("已重新入队", ref("ApiJob")),
            "404": problem("不存在或不属于当前密钥"),
            "409": problem("提交状态未确认（uncertain）或已保存全部输出需确认再次扣费（confirm_paid）"),
            "422": problem("任务当前状态不可重试"),
            ...common,
          },
        },
      },
      "/v1/outputs": {
        get: {
          summary: "分页列出当前密钥的素材库输出（read 权限）",
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: API_LIST_MAX } },
            { name: "cursor", in: "query", schema: { type: "string" } },
            { name: "kind", in: "query", schema: { enum: ["image", "video"] } },
            { name: "favorite", in: "query", schema: { type: "boolean" } },
            { name: "job_id", in: "query", schema: { type: "string", format: "uuid" } },
          ],
          responses: { "200": ok("分页结果", { type: "object", properties: { outputs: { type: "array", items: ref("ApiOutputDetail") }, nextCursor: nullable("string") } }), ...common },
        },
      },
      "/v1/outputs/{id}": {
        get: { summary: "查看单个输出详情（read 权限）", parameters: [idParam("id", "输出 ID")], responses: { "200": ok("输出详情", ref("ApiOutputDetail")), "404": problem("不存在或不属于当前密钥"), ...common } },
        patch: { summary: "收藏或取消收藏输出（generate 权限）", parameters: [idParam("id", "输出 ID")], requestBody: { required: true, content: json(ref("OutputPatch")) }, responses: { "200": ok("已更新的输出", ref("ApiOutputDetail")), "404": problem("不存在或不属于当前密钥"), ...common } },
        delete: { summary: "从本机删除输出文件，保留 Flow 云端副本（generate 权限）", parameters: [idParam("id", "输出 ID")], responses: { "200": ok("已删除", { type: "object", properties: { id: { type: "string", format: "uuid" }, deleted: { type: "boolean" } } }), "404": problem("不存在或不属于当前密钥"), ...common } },
      },
      "/v1/outputs/{id}/reference": {
        post: {
          summary: "将已保存的图片输出登记为参考素材 ref（generate 权限，0 积分）",
          parameters: [idParam("id", "图片输出 ID")],
          responses: { "201": ok("ref", ref("Reference")), "404": problem("不存在或不属于当前密钥"), "410": problem("文件已不在本机"), "422": problem("仅支持图片输出"), ...common },
        },
      },
      "/v1/outputs/{id}/redownload": {
        post: {
          summary: "从 Flow 重新下载已从本机移除的输出（generate 权限，0 积分）",
          parameters: [idParam("id", "输出 ID")],
          responses: { "200": ok("已入队的下载任务", ref("ApiJob")), "404": problem("不存在、不属于当前密钥或无法定位 Flow 副本"), "422": problem("文件仍在本机"), ...common },
        },
      },
      "/v1/outputs/{id}/clean-logo": {
        post: {
          summary: "去除输出中的 Gemini 水印并保留原文件（generate 权限，本地处理 0 积分）",
          parameters: [idParam("id", "输出 ID")],
          responses: { "200": ok("已加入去水印队列", ref("ApiOutputDetail")), "404": problem("不存在或不属于当前密钥"), "413": problem("文件超过去水印大小上限"), "422": problem("该输出已去水印"), "503": problem("当前版本未内置去水印引擎"), ...common },
        },
      },
      "/v1/outputs/{id}/extend": {
        post: { summary: "延长 Veo 或 Omni 1.2 视频（generate 权限，消耗积分）", parameters: [idParam("id", "输出 ID"), idemHeader], requestBody: { required: true, content: json(ref("PromptBody")) }, responses: { "201": ok("新任务", ref("ApiJob")), "422": problem("not_extendable"), ...common } },
      },
      "/v1/outputs/{id}/edit": {
        post: { summary: "用提示词编辑已完成视频 — Flow 使用 Omni 1.2 Flash（generate 权限，消耗积分）", parameters: [idParam("id", "输出 ID"), idemHeader], requestBody: { required: true, content: json(ref("PromptBody")) }, responses: { "201": ok("新任务", ref("ApiJob")), "422": problem("not_editable"), ...common } },
      },
      "/v1/outputs/{id}/upscale": { post: { summary: "高清放大 1080p/720p（generate 权限）", parameters: [idParam("id", "输出 ID"), idemHeader], responses: { "201": ok("新任务", ref("ApiJob")), "422": problem("not_upscalable"), ...common } } },
      "/v1/outputs/{id}/content": { get: { summary: "下载输出文件（read 权限，支持 Range 断点续传）", parameters: [idParam("id", "输出 ID")], responses: { "200": { description: "完整文件" }, "206": { description: "分段内容" }, "404": problem("不存在"), "410": problem("文件已不在本机"), ...common } } },
      "/v1/characters": {
        get: { summary: "列出应用内共享角色（read 权限）", responses: { "200": ok("角色列表", { type: "object" }), ...common } },
        post: { summary: "创建共享角色（characters 权限）", requestBody: { required: true, content: json(ref("CharacterBody")) }, responses: { "201": ok("角色", { type: "object" }), "422": problem("数据无效"), ...common } },
      },
      "/v1/characters/sync": {
        post: {
          summary: "将角色同步到指定或全部配置文件的 Flow（characters 权限，0 积分）",
          requestBody: { required: true, content: json(ref("SyncCharactersBody")) },
          responses: { "201": ok("同步任务列表", { type: "object", properties: { jobs: { type: "array", items: ref("ApiJob") } } }), "404": problem("角色或配置文件不存在"), "409": problem("暂无配置文件"), "422": problem("数据无效"), ...common },
        },
      },
      "/v1/characters/{id}": {
        patch: { summary: "修改共享角色（characters 权限）", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], requestBody: { required: true, content: json(ref("CharacterPatch")) }, responses: { "200": ok("角色", { type: "object" }), "404": problem("不存在"), ...common } },
        delete: { summary: "从本机删除共享角色，保留 Flow 云端副本（characters 权限）", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": ok("已删除", { type: "object", properties: { id: { type: "string" }, deleted: { type: "boolean" } } }), "404": problem("不存在"), ...common } },
      },
      "/mcp": { post: { summary: "MCP Streamable HTTP（JSON-RPC 2.0）；26 个 flow_* 工具（亦可通过 mcp-stdio.mjs 以 stdio 桥接）", requestBody: { required: true, content: json({ type: "object" }) }, responses: { "200": ok("JSON-RPC 响应", { type: "object" }), "202": { description: "仅含通知（无响应体）" } } } },
    },
  };
}
