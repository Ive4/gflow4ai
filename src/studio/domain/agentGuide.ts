/**
 * The agent guide: what an AI agent (n8n, Claude Desktop, Cursor, scripts) must know to drive Flow Studio safely.
 * One text for Settings → "下载 Agent 指南" and the MCP resource flowstudio://guide (AC-MCP-05).
 * It never contains a key.
 */
import { API_JSON_MAX_BYTES, API_LIST_MAX, API_RATE_PER_MIN, API_WAIT_MAX_SEC, apiBaseUrl } from "./apiRules";
import { EDIT_PRICE_UPLOAD, FLOW_MODELS, OMNI_MAX_INGREDIENTS, PRICES_OBSERVED, VEO_INGREDIENT_SLOTS, estimateCredits } from "./flow";

/** The 26 MCP tools with the one-line rule shown to agents; the server's tools/list must match. */
export const MCP_TOOLS = [
  ["flow_status", "查看配置文件就绪/暂停/运行数量、队列状态与可用积分总额。0 积分。"],
  ["flow_list_profiles", "查看每个配置文件的就绪状态、登录状态、暂停原因与可用积分（脱敏，不含账号名/邮箱/代理）。0 积分。"],
  ["flow_models", "查看可用模型、模式、参数选项及已测得的 Flow 积分价格。0 积分。"],
  ["flow_upload_reference", "通过本机路径或 base64 上传图片（≤ 20 MB）或视频（≤ 1 GB，需确认使用权）并获得 ref（不可读取应用目录）。0 积分。"],
  ["flow_generate", "在 Flow 中生成图片/视频 — 消耗真实积分（见价格表）；必须提供 request_id。"],
  ["flow_get_job", "查询当前密钥创建的单个任务状态与输出。0 积分。"],
  ["flow_wait_job", `长轮询等待任务状态变化，单次最长 ${API_WAIT_MAX_SEC} 秒。0 积分。`],
  ["flow_list_jobs", "按时间倒序列出当前密钥创建的任务。0 积分。"],
  ["flow_cancel_job", "取消排队中或运行中的任务；Flow 已扣除的积分不会退还。"],
  ["flow_retry_job", "重试失败或已取消的任务：仅缺下载时 0 积分续传；重新生成受每日积分上限约束，提交状态未确认或已完整保存时默认拒绝（需 force: true）。"],
  ["flow_list_outputs", "分页浏览当前密钥产生的素材库输出，支持按类型、收藏状态或任务 ID 筛选。0 积分。"],
  ["flow_get_output", "查看当前密钥的单个输出详情（含签名 downloadUrl、收藏与去水印状态）。0 积分。"],
  ["flow_favorite_output", "收藏或取消收藏当前密钥的单个输出。0 积分。"],
  ["flow_delete_output", "从本机删除当前密钥的单个输出文件（保留 Flow 云端副本）。0 积分。"],
  ["flow_use_output_as_reference", "将当前密钥已保存的图片输出直接登记为参考素材 ref，无需重新上传。0 积分。"],
  ["flow_redownload_output", "从 Flow 重新下载已从本机移除的输出文件（仅下载，不重新生成）。0 积分。"],
  ["flow_clean_logo", "对当前密钥已保存的输出执行本地去除 Gemini 水印（保留原文件）。0 积分。"],
  ["flow_extend_video", "将已完成的 Veo 或 Omni 1.2 视频延长 4 秒（Flow 使用 Omni 1.2 Flash 拼接，结果包含原视频，需保留本机原文件）— 360p 源 4 积分，720p/Veo 源 12 积分；必须提供 request_id。"],
  ["flow_edit_video", "用提示词编辑已完成的 Flow 视频（Flow 使用 Omni 1.2 Flash）— 按源视频时长计费：360p 为 1 积分/秒，720p 为 3 积分/秒（8 秒 Veo 视频为 24 积分）；必须提供 request_id。"],
  ["flow_upscale", "生成高清放大版本：Veo 升至 1080p，Omni 360p 升至 720p — Omni 1.2 消耗 5 积分，旧模型 0 积分；必须提供 request_id。"],
  ["flow_list_characters", "列出应用内共享的角色（名称、性格、音色及就绪配置文件数）。0 积分。"],
  ["flow_create_character", "基于已上传的人像 ref 与音色创建共享角色。0 积分（首次使用时在 Flow 构建）。"],
  ["flow_update_character", "修改应用内共享角色的名称、描述、人像、全身照或音色。0 积分。"],
  ["flow_delete_character", "从本机删除应用内共享角色（不影响 Flow 云端副本及历史任务）。0 积分。"],
  ["flow_sync_characters", "将 1–20 个角色预同步到指定或全部配置文件的 Flow（创建归属当前密钥的 0 积分同步任务）。0 积分。"],
  ["flow_list_voices", "列出 Flow 内置的 30 种音色及中英文描述。0 积分。"],
] as const satisfies readonly (readonly [string, string])[];
export type McpToolName = (typeof MCP_TOOLS)[number][0];

function priceTable(): string {
  const rows: string[] = ["| 模型 | 类型 | 参数选项 | 单输出积分 |", "|---|---|---|---|"];
  for (const m of FLOW_MODELS) {
    if (m.kind === "image") {
      rows.push(`| \`${m.id}\` | 图片 | 画幅 16:9、4:3、1:1、3:4、9:16 | 0 |`);
    } else if (m.resolutions && m.durations) {
      const cells = m.resolutions.map((r) => `${r}：${m.durations!.map((d) => `${d}s=${estimateCredits({ mode: "video_text", model: m.id, resolution: r, durationSec: d, count: 1 })}`).join("，")}`);
      rows.push(`| \`${m.id}\` | 视频 | \`resolution\` 360p/720p，\`durationSec\` ${m.durations.join("/")} | ${cells.join("；")} |`);
    } else {
      rows.push(`| \`${m.id}\` | 视频 | 固定 8 秒 720p | ${estimateCredits({ mode: "video_text", model: m.id, count: 1 })} |`);
    }
  }
  return rows.join("\n");
}

export function agentGuideMarkdown(opts: { port: number; version: string; remoteUrl?: string | null | undefined }, locale: "en" | "zh" = "zh"): string {
  const base = apiBaseUrl(opts.port);
  if (locale === "en") return englishAgentGuide(opts);
  return `# Flow Studio — Agent 使用指南

Flow Studio ${opts.version} 运行在用户的电脑上，通过每个配置文件对应的真实 Chrome 驱动 Google Flow 生成图片与视频。
本地 API/MCP 仅监听 \`${base}\` — 仅允许本机程序调用。任何携带 \`Origin\` 请求头的网页请求都会被拒绝。

## 必须遵守的规则
1. **每次生成都会消耗真实积分**（价格表见下文，测于 ${PRICES_OBSERVED}）。
   实际提交前，应用会重新读取 Flow 当前价格；若高于用户设置的单任务积分上限，任务会立即停止且不扣费。
2. **创建生成任务时必须发送 \`Idempotency-Key\`（REST）或 \`request_id\`（MCP）**。
   相同键 + 相同内容 → 返回原任务（不会重复创建）；相同键 + 不同内容 → 409。网络异常重试时请务必复用**同一个**键。
3. 不要重复提交已有任务 — 请使用 \`wait\` 等待结果，或对失败任务使用 \`retry\`。Flow 接收任务后再取消不会退还已扣积分。
4. 每个密钥均可配置**每日积分上限**（429 \`daily_cap\`），并受 **${API_RATE_PER_MIN} 次/分钟**速率限制（429 + \`Retry-After\`）。
5. 密钥隔离：每个密钥只能访问自己创建的任务、输出与参考素材；角色为应用内共享。

## 身份验证与权限
请求头使用 \`Authorization: Bearer fsk_…\`（在“设置 → API 与 Agent”中创建，完整密钥仅显示一次）。
权限范围：
- \`read\`：查看状态、配置文件摘要、模型、音色、角色、任务及浏览/下载本密钥输出
- \`generate\`：上传参考素材、创建/重试/取消任务、收藏/删除/重下/去水印/复用本密钥输出、延长/编辑/高清放大视频
- \`characters\`：创建、修改、删除及同步应用内共享角色

## 典型 REST 流程
\`\`\`bash
KEY=fsk_...   # 你的 API 密钥
curl -s ${base}/v1/status -H "Authorization: Bearer $KEY"
curl -s ${base}/v1/profiles -H "Authorization: Bearer $KEY"
# 1.（可选）上传参考图片 → {"ref":"<32位十六进制>"}
curl -s ${base}/v1/references -H "Authorization: Bearer $KEY" -H "Content-Type: image/png" --data-binary @sample.png
# 2. 创建任务
curl -s ${base}/v1/jobs -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \\
  -H "Idempotency-Key: script-42-scene-1" \\
  -d '{"mode":"video_text","model":"omni-1.1-flash","prompt":"纸船漂流在雨夜街头","aspect":"16:9","count":1,"resolution":"360p","durationSec":4}'
# 3. 长轮询等待（单次 ≤ ${API_WAIT_MAX_SEC} 秒，循环调用直到 status 为 done/failed/cancelled）
curl -s "${base}/v1/jobs/<id>/wait?timeout=${API_WAIT_MAX_SEC}" -H "Authorization: Bearer $KEY"
# 4. 浏览或下载输出
curl -s "${base}/v1/outputs?limit=20" -H "Authorization: Bearer $KEY"
curl -s -o output.mp4 ${base}/v1/outputs/<outputId>/content -H "Authorization: Bearer $KEY"
\`\`\`

常用管理接口：
- 重试任务：\`POST /v1/jobs/{id}/retry\`（可选 \`{"force": false}\`）
- 浏览/查看/收藏/删除输出：\`GET /v1/outputs\` · \`GET|PATCH|DELETE /v1/outputs/{id}\`
- 将图片输出转为参考素材：\`POST /v1/outputs/{id}/reference\`（0 积分）
- 重新从 Flow 下载 / 本地去除 Gemini 水印：\`POST /v1/outputs/{id}/redownload\` · \`POST /v1/outputs/{id}/clean-logo\`
- 管理与预同步角色：\`GET|POST /v1/characters\` · \`PATCH|DELETE /v1/characters/{id}\` · \`POST /v1/characters/sync\`

## 创建任务 — \`POST /v1/jobs\`
| 字段 | 说明 |
|---|---|
| \`mode\` | \`image\` · \`video_text\` · \`video_frames\`（首/尾帧）· \`video_ingredients\`（参考元素）· \`video_edit\`（编辑已上传视频） |
| \`model\` | 见价格表；图片使用图片模型，视频使用视频模型 |
| \`prompt\` | 提示词（≤ 4000 字符） |
| \`aspect\` | 图片：16:9、4:3、1:1、3:4、9:16 · 视频：16:9、9:16 |
| \`count\` | 输出数量 1–4（总积分按数量倍增） |
| \`resolution\`、\`durationSec\` | Omni 1.1（4/6/8/10s）或 Omni 1.2（3–15s） |
| \`startImage\`、\`endImage\` | \`video_frames\` 的首/尾帧图片 ref（\`startImage\` 必填） |
| \`references\` | 参考图片（image）或参考元素（video_ingredients） |
| \`characters\` | 角色 ID（来自 \`GET /v1/characters\`） |
| \`editVideo\` | \`video_edit\` 的视频 ref（上传时必须确认使用权） |

参考元素上限：Omni 最多 ${OMNI_MAX_INGREDIENTS} 项；Veo Lite/Fast 最多 ${VEO_INGREDIENT_SLOTS} 槽位（每个角色占 2 槽位）；
Veo Quality 不支持参考元素；图片生成最多 3 张参考图。

### 积分价格表
${priceTable()}

对已完成视频的后续操作（\`POST /v1/outputs/{id}/extend|edit|upscale\`，必须带 \`Idempotency-Key\`）：
- 延长视频（Veo 或 Omni 1.2，Flow 使用 Omni 1.2 Flash 延长 4 秒）：360p 源 4 积分，720p/Veo 源 12 积分。结果是拼接后的完整视频，需保留本机原文件。
- 提示词编辑（已完成片段，Flow 使用 Omni 1.2 Flash）：360p 为 1 积分/秒，720p 为 3 积分/秒（8 秒 Veo 视频：24 积分；上传视频预估 ${EDIT_PRICE_UPLOAD} 积分）。
- 高清放大：Omni 1.2 为 5 积分，旧模型 0 积分。
如 Flow 选中了不同版本，编辑/延长会在生成前自动中止；请检查 \`outputs[].actions\` 了解可执行操作。

## 任务状态
\`queued\`（等待空闲配置文件 — \`waitingReason\` 说明原因）→ \`running\`（\`stage\`：opening、project、settings、assets、prompt、price、submitting、generating、downloading）→ \`done\` | \`failed\`（\`error.code\`）| \`cancelled\`。
\`charged\` 表示 Flow 实际扣除的积分（尚未到达 Flow 时为 null）。

## 错误码
遵循 RFC 9457（\`application/problem+json\`）：包含 \`type\`、\`title\`、\`status\`、\`detail\`、\`code\`、\`errors\`（字段级错误）。
| HTTP | code | 说明 |
|---|---|---|
| 400 | \`idempotency_required\`、\`bad_request\` | 缺少 Idempotency-Key 或 JSON 格式错误 |
| 401 | \`unauthorized\` | 缺少密钥、密钥错误或已吊销 |
| 401 | \`link_invalid\` | 签名下载链接已过期（1 小时）或对应密钥已吊销 — 重新查询任务或输出获取新链接 |
| 403 | \`forbidden\`、\`origin_forbidden\` | 密钥缺少权限，或请求来自网页 |
| 403 | \`remote_not_allowed\`、\`remote_file_path\` | 密钥未开启“远程使用”，或远程调用发送了 \`file_path\` |
| 404 | \`not_found\` | 资源不存在或不属于当前密钥 |
| 409 | \`idempotency_conflict\`、\`no_profiles\`、\`busy\` | 防重键冲突、暂无配置文件或正忙 |
| 409 | \`uncertain\`、\`confirm_paid\` | 重试时提交状态未确认或已保存全部输出（确认后需传 \`force: true\`） |
| 410 | \`file_missing\` | 本机文件已删除 — 可先调用 \`redownload\` 从 Flow 重新下载 |
| 413 | \`too_large\` | JSON > ${API_JSON_MAX_BYTES / 1024} KB、图片 > 20 MB、视频 > 1 GB 或去水印文件超限 |
| 421 | \`host_mismatch\` | 请通过 127.0.0.1 或 localhost 访问 |
| 422 | \`invalid\`、\`rights_required\`、\`not_extendable\`、\`not_editable\`、\`not_upscalable\` | 参数不符合 Flow 规则 |
| 429 | \`rate_limited\`、\`daily_cap\`、\`too_many_inflight\` | 超过 ${API_RATE_PER_MIN} 次/分钟（见 \`Retry-After\`）、超过每日积分上限或并发过多 |
| 503 | \`unavailable\` | 功能在当前构建中不可用（例如未内置去水印引擎） |

## 远程访问（当用户开启“远程访问”时）
${opts.remoteUrl ? `当前公开地址：\`${opts.remoteUrl}\`（MCP：\`${opts.remoteUrl}/mcp\`）。` : "用户在“设置 → API 与 Agent → 远程访问”中开启后，应用会显示可供填入 Agent 的 \`https://…\` 地址。"}
- 与本机共用同一套 REST/MCP、积分及幂等规则。密钥需开启**远程使用**；云端 Agent（Claude.ai、ChatGPT 等）可通过 OAuth 连接，用户在浏览器授权页粘贴已开启远程使用的密钥即可。
- 远程不支持 \`file_path\`：图片请用 \`data_base64\`（MCP）或 \`POST /v1/references\`（REST，亦支持视频）。
- 每个输出均附带 1 小时有效的签名 \`downloadUrl\`，无需请求头即可直接下载。
- Cloudflare 临时隧道地址（\`*.trycloudflare.com\`）每次重启会变化；自定义域名则保持固定。

## 分页列表
- 任务列表：\`GET /v1/jobs?limit=${API_LIST_MAX}&cursor=…\`
- 素材库输出：\`GET /v1/outputs?limit=${API_LIST_MAX}&cursor=…&kind=image|video&favorite=true|false&job_id=…\`
均按最新优先排序，使用 \`nextCursor\` 获取下一页。

## MCP 接入（HTTP 与 stdio）
Flow Studio 同时支持两种 MCP 传输方式，共享同一套 26 个工具、密钥、权限与每日积分上限：

1. **Streamable HTTP**：\`${base}/mcp\`，请求头携带 \`Authorization: Bearer fsk_…\`。
2. **stdio 桥接（推荐用于 Claude Desktop、Cursor、Windsurf、Claude Code）**：运行随应用打包的 \`mcp-stdio.mjs\`（或命令行 \`gflow-mcp\`），通过环境变量传入地址和密钥（切勿将密钥写入命令行参数）：
\`\`\`json
{
  "mcpServers": {
    "flow-studio": {
      "command": "node",
      "args": ["<path-to>/mcp-stdio.mjs"],
      "env": {
        "GFLOW_API_URL": "${base}",
        "GFLOW_API_KEY": "fsk_…"
      }
    }
  }
}
\`\`\`
> 提示：若 Windows 电脑未安装 Node.js，可将 \`command\` 改为 \`FlowStudio.exe\` 并在 \`env\` 中加入 \`"ELECTRON_RUN_AS_NODE": "1"\`。

### 全部 26 个 MCP 工具
${MCP_TOOLS.map(([n, d]) => `- \`${n}\` — ${d}`).join("\n")}

完整 OpenAPI 3.1 文档：\`${base}/v1/openapi.json\`。
`;
}

/** English agent guide variant; Simplified Chinese (`zh`) is the default for API/MCP callers. */
function englishAgentGuide(opts: { port: number; version: string; remoteUrl?: string | null | undefined }): string {
  const base = apiBaseUrl(opts.port);
  const tools = [
    "Ready, held, and running profiles, Queue, and remaining credits. 0 credits.",
    "Per-profile readiness, sign-in state, hold reason, and usable credits (sanitized; no names, emails, or proxies). 0 credits.",
    "Models, modes, options, and observed Flow prices. 0 credits.",
    "Upload an image (≤ 20 MB) or video (≤ 1 GB, rights confirmation required) from a local path or base64 to get a ref. Do not read app folders. 0 credits.",
    "Generate images/videos with Flow. Uses real credits; request_id required.",
    "Get a job owned by this key. 0 credits.",
    `Wait for a job status change, up to ${API_WAIT_MAX_SEC} seconds. 0 credits.`,
    "List this key's jobs, newest first. 0 credits.",
    "Cancel a job. Credits already charged by Flow are not refunded.",
    "Retry a failed or cancelled job: 0-credit download resume when Flow already finished; paid regeneration enforces dailyCap and refuses uncertain/already-saved jobs unless force: true.",
    "List this key's library outputs with cursor pagination and optional kind, favorite, or job_id filters. 0 credits.",
    "Get one output owned by this key (including signed downloadUrl, favorite, and logo-removal state). 0 credits.",
    "Mark or unmark one output owned by this key as a favorite. 0 credits.",
    "Delete one output owned by this key from this machine (keeps the Flow cloud copy). 0 credits.",
    "Register a saved image output owned by this key directly as a reference ref without re-uploading. 0 credits.",
    "Re-download a previously removed output from Flow (download-only, never regenerates). 0 credits.",
    "Run local Gemini logo removal on a saved output owned by this key (keeps the original file). 0 credits.",
    "Extend a Veo or Omni 1.2 video by 4 seconds (Flow extends with Omni 1.2 Flash; the result is the whole extended video, and the source file must still be on the machine). 4 credits for a 360p source, 12 for a 720p/Veo source; request_id required.",
    "Edit a completed Flow video with a prompt (Flow edits with Omni 1.2 Flash). Priced on the source length: 1 credit per second at 360p, 3 at 720p (an 8-second Veo video: 24); request_id required.",
    "Create a 1080p Veo or 720p Omni 360p version. Omni 1.2: 5 credits; older models: 0; request_id required.",
    "List shared Characters (names, personalities, voices, and ready profile counts). 0 credits.",
    "Create a shared character from an uploaded portrait ref and voice. 0 credits (built in Flow on first use).",
    "Update a shared character's name, personality, portrait, body ref, or voice. 0 credits.",
    "Delete a shared character from this machine (Flow copies and historical jobs stay intact). 0 credits.",
    "Pre-sync 1–20 characters to selected or all profiles in Flow (queues 0-credit sync jobs owned by this key). 0 credits.",
    "List Flow's 30 preset voices with English and Chinese descriptions. 0 credits.",
  ];
  const prices = FLOW_MODELS.map((m) => {
    if (m.kind === "image") return `| \`${m.id}\` | image | 16:9, 4:3, 1:1, 3:4, 9:16 | 0 |`;
    if (m.resolutions && m.durations) return `| \`${m.id}\` | video | resolution 360p/720p; durationSec ${m.durations.join("/")} | ${m.resolutions.map((r) => `${r}: ${m.durations!.map((d) => `${d}s=${estimateCredits({ mode: "video_text", model: m.id, resolution: r, durationSec: d, count: 1 })}`).join(", ")}`).join("; ")} |`;
    return `| \`${m.id}\` | video | fixed 8 seconds, 720p | ${estimateCredits({ mode: "video_text", model: m.id, count: 1 })} |`;
  }).join("\n");
  return `# Flow Studio — agent guide

Flow Studio ${opts.version} runs on your computer and generates images/videos through Google Flow in each profile's real Chrome. Local API/MCP listens only at \`${base}\`. Websites (Origin header) are always rejected.

## Required rules
1. Generation uses real Flow credits. Prices below were observed on ${PRICES_OBSERVED}. The app checks Flow's current price before submitting; jobs stop without spending credits if the price exceeds your per-job cap.
2. Always send Idempotency-Key (REST) or request_id (MCP). Retrying the same key and body returns the existing job; a different body returns 409. Retry network failures with the same key.
3. Never resubmit an existing job: wait for it, or retry a failed job. Cancellation after Flow accepts a job does not refund credits.
4. Keys can have a daily credits cap (429 daily_cap) and a ${API_RATE_PER_MIN} requests/minute limit (429 with Retry-After).
5. Each key sees only its own jobs, outputs, and references. Characters are shared across the app.

## Authentication & scopes
Use Authorization: Bearer fsk_… . Create a key in Settings → API & agent; it appears only once.
Scopes:
- read: view status, profile summaries, models, voices, characters, jobs, and browse/download this key's outputs.
- generate: upload references, create/retry/cancel jobs, favorite/delete/redownload/clean-logo/reuse outputs, and extend/edit/upscale videos.
- characters: create, update, delete, and sync shared characters.

## REST workflow
1. GET ${base}/v1/status and GET ${base}/v1/profiles with your Authorization header.
2. Optionally POST ${base}/v1/references with Content-Type: image/png and the image as the binary body. Keep the returned ref. Video uploads require confirmed rights.
3. POST ${base}/v1/jobs with Content-Type: application/json, Authorization and Idempotency-Key headers.
Example body:
\`\`\`json
{"mode":"video_text","model":"omni-1.1-flash","prompt":"A paper boat floats along a rainy street","aspect":"16:9","count":1,"resolution":"360p","durationSec":4}
\`\`\`
4. GET ${base}/v1/jobs/<id>/wait?timeout=${API_WAIT_MAX_SEC} repeatedly until status is done/failed/cancelled.
5. GET ${base}/v1/outputs to browse outputs, or GET ${base}/v1/outputs/<outputId>/content to download the result.

Additional REST routes:
- Retry job: POST /v1/jobs/{id}/retry (optional {"force": false})
- Output management: GET /v1/outputs · GET|PATCH|DELETE /v1/outputs/{id} · POST /v1/outputs/{id}/reference|redownload|clean-logo
- Character management: GET|POST /v1/characters · PATCH|DELETE /v1/characters/{id} · POST /v1/characters/sync

## Job fields
- mode: image, video_text, video_frames (first/last frame), video_ingredients, video_edit (uploaded video).
- model: choose an image or video model from the table.
- prompt: up to 4000 characters.
- aspect: images 16:9, 4:3, 1:1, 3:4, 9:16; videos 16:9 or 9:16.
- count: 1–4 outputs; multiply prices by count.
- resolution and durationSec: Omni 1.1 (4/6/8/10s) or Omni 1.2 (3–15s).
- startImage/endImage: image refs for video_frames; startImage is required.
- references: image references or video ingredients.
- characters: IDs from GET /v1/characters.
- editVideo: uploaded video ref with confirmed rights.
Omni allows ${OMNI_MAX_INGREDIENTS} ingredients; Veo Lite/Fast allows ${VEO_INGREDIENT_SLOTS} slots (each character uses 2). Veo Quality does not accept ingredients. Images allow up to 3 references.

## Prices (credits per output)
| Model | Kind | Options | Credits per output |
|---|---|---|---|
${prices}

Follow-up actions: POST /v1/outputs/{id}/extend|edit|upscale, with Idempotency-Key.
Extend a Veo or Omni 1.2 video by 4 seconds with Omni 1.2 Flash: 4 credits for a 360p source, 12 for a 720p/Veo source. Edit a completed clip with a prompt using Omni 1.2 Flash: 1 credit per source second at 360p, 3 at 720p (uploaded video: estimated ${EDIT_PRICE_UPLOAD}). Upscale: Omni 1.2 5 credits, older models 0. The result is the whole extended video; keep the source file. Edits/extensions stop before generation if Flow selects another version; select the source in Flow history. Check outputs[].actions for available actions.

## Job status
queued (waitingReason explains why) → running (stage: opening, project, settings, assets, prompt, price, submitting, generating, downloading) → done | failed (error.code) | cancelled.
charged is the actual Flow charge, or null before reaching Flow.

## Errors
RFC 9457 application/problem+json: type, title, status, detail, code, errors (by field).
- 400 idempotency_required / bad_request: missing key or malformed JSON.
- 401 unauthorized: missing, invalid, or revoked key.
- 401 link_invalid: the download link expired (1 hour) or its key was revoked — read the job or output again for a new link.
- 403 forbidden / origin_forbidden: missing scope or website request.
- 403 remote_not_allowed / remote_file_path: remote call with a key that lacks Remote use; file_path sent remotely.
- 404 not_found: missing or owned by another key.
- 409 idempotency_conflict / no_profiles / busy: different body, no profiles, or busy.
- 409 uncertain / confirm_paid: retry requires force: true after an uncertain submit or when all outputs are already saved.
- 410 file_missing: file removed from disk — call redownload to fetch it from Flow again.
- 413 too_large: JSON > ${API_JSON_MAX_BYTES / 1024} KB, image > 20 MB, video > 1 GB, or file exceeds logo-cleaner limit.
- 421 host_mismatch: use 127.0.0.1 or localhost.
- 422 invalid / rights_required / not_extendable / not_editable / not_upscalable: invalid Flow inputs.
- 429 rate_limited / daily_cap / too_many_inflight: over ${API_RATE_PER_MIN}/minute (wait Retry-After), over the key's daily cap, or too many concurrent requests.
- 503 unavailable: feature unavailable in this build (e.g. no bundled logo-removal engine).

## Remote calls (when the user turns on Remote access)
${opts.remoteUrl ? `Current address: ${opts.remoteUrl} (MCP: ${opts.remoteUrl}/mcp).` : "The user turns it on in Settings → API & agent → Remote access; the app shows an https://… address to paste into the agent."}
- Same REST/MCP, same credit and idempotency rules. The key needs Remote use; cloud agents (Claude.ai, ChatGPT…) can connect with OAuth: the app opens an approval page where the user pastes a key with Remote use.
- No file_path remotely: send images as data_base64 (MCP) or POST /v1/references (REST, videos too).
- Every output has a signed downloadUrl that opens for 1 hour without a header — give that link to the user.
- A Quick tunnel address (*.trycloudflare.com) changes each time it starts; a custom domain stays fixed.

## Lists
- GET /v1/jobs?limit=${API_LIST_MAX}&cursor=… returns newest first.
- GET /v1/outputs?limit=${API_LIST_MAX}&cursor=…&kind=image|video&favorite=true|false&job_id=… returns newest first.
Use nextCursor for the next page.

## MCP (HTTP & stdio)
Flow Studio supports two MCP transports with the exact same 26 tools, keys, scopes, and daily credit caps:

1. **Streamable HTTP**: \`${base}/mcp\` with \`Authorization: Bearer fsk_…\`.
2. **stdio bridge** (for Claude Desktop, Cursor, Windsurf, Claude Code): run the bundled \`mcp-stdio.mjs\` (or \`gflow-mcp\`) with \`GFLOW_API_URL\` and \`GFLOW_API_KEY\` in \`env\` (never put the key in \`args\`):
\`\`\`json
{
  "mcpServers": {
    "flow-studio": {
      "command": "node",
      "args": ["<path-to>/mcp-stdio.mjs"],
      "env": {
        "GFLOW_API_URL": "${base}",
        "GFLOW_API_KEY": "fsk_…"
      }
    }
  }
}
\`\`\`
> Tip: On Windows without Node.js installed, set \`command\` to \`FlowStudio.exe\` and add \`"ELECTRON_RUN_AS_NODE": "1"\` in \`env\`.

### All 26 MCP tools
${MCP_TOOLS.map(([name], i) => `- \`${name}\` — ${tools[i]}`).join("\n")}

Full OpenAPI 3.1 specification: ${base}/v1/openapi.json
`;
}
