import type { GlossaryTerm } from "../types";

export const GLOSSARY: GlossaryTerm[] = [
  {
    "id": "flow",
    "term": {
      "en": "Google Flow",
      "zh": "Google Flow"
    },
    "definition": {
      "en": "Google’s service used to generate images and videos through your own account.",
      "zh": "Google 提供的生成服务，使用你自己的 Google 账号生成图片和视频。"
    }
  },
  {
    "id": "profile",
    "term": {
      "en": "Profile",
      "zh": "配置文件"
    },
    "definition": {
      "en": "A local app entry with its own Chrome data directory and optional proxy; it is not automatically a signed-in Google account.",
      "zh": "应用内的本地条目，拥有独立的 Chrome 数据目录与可选代理；创建配置文件并不自动等同于已登录 Google 账号。"
    }
  },
  {
    "id": "proxy",
    "term": {
      "en": "Proxy",
      "zh": "代理"
    },
    "definition": {
      "en": "The configured network route for a profile. A proxy failure does not silently switch the profile to your real IP. This is not an API proxy or a cloud bridge.",
      "zh": "为配置文件指定的网络线路。代理故障时，应用不会静默将配置文件切换回你的真实 IP。它并非 API 代理或云端桥接。"
    }
  },
  {
    "id": "credit",
    "term": {
      "en": "Credit",
      "zh": "积分"
    },
    "definition": {
      "en": "The unit Flow uses for generation costs. App credit caps are safeguards, not additional Google balance.",
      "zh": "Flow 用于计算生成消耗的单位。应用内的积分上限仅作安全护栏，并非 Google 额外赠送的余额。"
    }
  },
  {
    "id": "work-project",
    "term": {
      "en": "Work project",
      "zh": "工作项目"
    },
    "definition": {
      "en": "A Flow project the app uses for generated outputs, rotated by local day or the configured item threshold.",
      "zh": "应用用于存放生成成品的 Flow 项目，会按本机自然日或设定的条目上限自动轮换新建。"
    }
  },
  {
    "id": "store-project",
    "term": {
      "en": "Store project",
      "zh": "存储项目"
    },
    "definition": {
      "en": "A Flow project used to hold profile-specific character and voice bindings, distinct from work projects.",
      "zh": "用于保存单个配置文件专属角色与音色绑定的 Flow 项目，与工作项目相互独立。"
    }
  },
  {
    "id": "character",
    "term": {
      "en": "Character",
      "zh": "角色"
    },
    "definition": {
      "en": "A locally managed character definition with reference images; use in Flow requires a binding in the target profile. Definitions include voice and are shared app-wide, not isolated per API key.",
      "zh": "在本地管理的角色定义及其参考图；在 Flow 中使用时需先在目标配置文件中完成绑定。角色定义包含音色配置，在整个应用内共享，不按 API 密钥隔离。"
    }
  },
  {
    "id": "queue",
    "term": {
      "en": "Queue",
      "zh": "队列"
    },
    "definition": {
      "en": "The place to follow submitted jobs, their progress, and any reason they are waiting or need attention. The UI includes all owners; API lists include only the current key’s jobs.",
      "zh": "用于跟踪已提交任务、实时进度以及等待或需要处理原因的界面。应用界面会展示所有归属者的任务；API 列表则仅返回当前密钥名下的任务。"
    }
  },
  {
    "id": "job",
    "term": {
      "en": "Job",
      "zh": "任务"
    },
    "definition": {
      "en": "A tracked creation or related operation with its own specification, state, and outputs. One job can request multiple outputs. Its job_id differs from an output_id and the retry idempotency identifier.",
      "zh": "一次受跟踪的生成或后续操作，包含独立的参数规格、状态与输出结果。单个任务可请求多个输出。job_id 不同于 output_id，也不同于重试使用的幂等标识符。"
    }
  },
  {
    "id": "rotation",
    "term": {
      "en": "Rotation",
      "zh": "轮换"
    },
    "definition": {
      "en": "Selection among available profiles for queued work, subject to readiness and limits; it does not bypass Google restrictions.",
      "zh": "根据就绪状态与限额，在可用配置文件之间为排队任务进行调度分配；轮换不会绕过 Google 的账号限制。"
    }
  },
  {
    "id": "library",
    "term": {
      "en": "Library",
      "zh": "素材库"
    },
    "definition": {
      "en": "The app view for generated results and their locally saved files. The actual output directory is shown in Settings.",
      "zh": "用于浏览生成成品及其本地保存文件的视图。实际输出目录可在设置中查看。"
    }
  },
  {
    "id": "mcp",
    "term": {
      "en": "MCP",
      "zh": "MCP"
    },
    "definition": {
      "en": "Model Context Protocol: an optional local agent interface exposing 26 tools over authenticated Streamable HTTP (POST /mcp) or the bundled stdio bridge (mcp-stdio.mjs). Cloud agents reach POST /mcp through remote access instead of the loopback address.",
      "zh": "Model Context Protocol（模型上下文协议）：可选的本地 Agent 接口，通过带认证的 Streamable HTTP（POST /mcp）或内置 stdio 桥接（mcp-stdio.mjs）提供 26 个工具。云端 Agent 可通过远程访问接入 POST /mcp，而非本地回环地址。"
    }
  },
  {
    "id": "rest",
    "term": {
      "en": "REST",
      "zh": "REST"
    },
    "definition": {
      "en": "An optional local HTTP interface at /v1 for app operations. Protected routes use an API-key bearer header; health and OpenAPI schema are public but still loopback-only.",
      "zh": "位于 /v1 的可选本地 HTTP 接口，用于以编程方式操作应用。受保护路由需携带 API 密钥 Bearer 请求头；健康检查与 OpenAPI 文档虽无需鉴权，但仍仅限本机回环访问。"
    }
  },
  {
    "id": "api-key",
    "term": {
      "en": "API key",
      "zh": "API 密钥"
    },
    "definition": {
      "en": "A scoped local client credential sent as Authorization: Bearer <key>, not a Google password. Its full secret is shown once; jobs and outputs remain owned by the key that created them. The app stores an eight-character prefix and SHA-256 hash; scopes, an optional daily cap and revocation control access.",
      "zh": "具有权限范围限制的本地客户端凭据，通过 Authorization: Bearer <key> 发送，并非 Google 密码。完整密钥仅显示一次；任务和输出永久归属于创建它们的密钥。应用仅保存 8 位前缀和 SHA-256 哈希，并通过权限范围、可选每日上限与吊销机制控制访问。"
    }
  },
  {
    "id": "chrome-off-waiting",
    "term": {
      "en": "Chrome-off waiting",
      "zh": "关闭 Chrome 等待"
    },
    "definition": {
      "en": "The **Turn off Chrome** waiting mode: after eligible work is accepted and checks pass, the app can close managed Chrome, track the same job, and reopen the original profile for recovery. It is not an offline or cloud-generation mode.",
      "zh": "**关闭 Chrome** 等待模式：当符合条件的任务被 Flow 受理且状态校验通过后，应用可关闭托管 Chrome、继续跟踪同一任务，并在需要恢复时重新打开原配置文件。这并非离线或云端代生成模式。"
    }
  },
  {
    "id": "loopback",
    "term": {
      "en": "Loopback",
      "zh": "本地回环 (Loopback)"
    },
    "definition": {
      "en": "127.0.0.1 reaches the current runtime only; a cloud, WSL or container runtime may not reach the Windows app. Remote access is the way in for cloud agents.",
      "zh": "127.0.0.1 仅能访问当前运行环境本身；云端环境、WSL 或容器可能无法直连 Windows 宿主应用。云端 Agent 请通过远程访问接入。"
    }
  },
  {
    "id": "base-url",
    "term": {
      "en": "Base URL and endpoint",
      "zh": "基础 URL 与端点"
    },
    "definition": {
      "en": "The default base URL is http://127.0.0.1:47831; append /mcp or /v1/status to choose an endpoint. Use the current configured port.",
      "zh": "默认基础 URL 为 http://127.0.0.1:47831；在末尾拼接 /mcp 或 /v1/status 即可指定具体端点。请以当前配置的端口为准。"
    }
  },
  {
    "id": "streamable-http",
    "term": {
      "en": "Streamable HTTP",
      "zh": "Streamable HTTP"
    },
    "definition": {
      "en": "The MCP HTTP transport here uses authenticated POST /mcp and stateless JSON responses, without a separate GET/SSE stream. Local stdio clients can connect through the bundled mcp-stdio.mjs bridge, which forwards to POST /mcp.",
      "zh": "本应用实现的 MCP HTTP 传输方式，采用带认证的 POST /mcp 与无状态 JSON 响应，不提供独立的 GET/SSE 长连接流。本地 stdio 客户端可通过内置的 mcp-stdio.mjs 桥接转发至 POST /mcp。"
    }
  },
  {
    "id": "bearer",
    "term": {
      "en": "Bearer authorization",
      "zh": "Bearer 认证"
    },
    "definition": {
      "en": "Send Authorization: Bearer <key>. Query tokens and X-API-Key do not authenticate.",
      "zh": "通过请求头发送 Authorization: Bearer <key>。URL 查询参数令牌与 X-API-Key 均无法通过认证。"
    }
  },
  {
    "id": "scope",
    "term": {
      "en": "Scope",
      "zh": "权限范围 (Scope)"
    },
    "definition": {
      "en": "Key permissions: read for inspection, sanitized profile summaries, and downloads; generate for uploads, generation, retries, cancellation, and key-owned output management; characters for creating, updating, deleting, and syncing shared characters.",
      "zh": "密钥的权限划分：read 用于查询状态、脱敏配置文件摘要与下载成品；generate 用于上传参考素材、发起生成、重试、取消任务及管理本密钥输出；characters 用于创建、更新、删除与预同步共享角色。"
    }
  },
  {
    "id": "daily-cap",
    "term": {
      "en": "Daily cap",
      "zh": "每日上限"
    },
    "definition": {
      "en": "A per-key admission safeguard based on computer-local days and committed credits; 0 means unlimited. It is not Google balance.",
      "zh": "按单个密钥生效的准入保护机制，基于本机自然日与已占用积分计算；0 表示不限制。它并非 Google 实际余额。"
    }
  },
  {
    "id": "committed-credits",
    "term": {
      "en": "Committed credits",
      "zh": "已占用积分"
    },
    "definition": {
      "en": "Today’s submitted jobs count charged, falling back to price then estimate; unsubmitted queued estimates and running price-or-estimate holds also count, including older queued jobs.",
      "zh": "今日已提交任务按 charged 计入（缺失时依次回退至 price、estimate）；同时还会计入所有未提交排队任务的 estimate，以及运行中任务的 price 或 estimate 预留额度，包含跨天遗留的排队任务。"
    }
  },
  {
    "id": "credit-amounts",
    "term": {
      "en": "Estimate, price and charged",
      "zh": "Estimate、price 与 charged"
    },
    "definition": {
      "en": "estimate is a prediction, price is the observed price, and charged is the recorded charge. None is extra Flow balance.",
      "zh": "estimate 为预估消耗，price 为观测到的页面标价，charged 为记录的实际扣费。三者均不是额外提供的 Flow 余额。"
    }
  },
  {
    "id": "idempotency",
    "term": {
      "en": "Idempotency",
      "zh": "幂等性（防重复生成）"
    },
    "definition": {
      "en": "Idempotency-Key in REST or request_id in MCP accepts 1–200 visible ASCII characters without spaces. Reuse it with identical content to retry; ownership is per key and shared across operation kinds.",
      "zh": "REST 中的 Idempotency-Key 或 MCP 中的 request_id，接受 1–200 个不含空格的可见 ASCII 字符。重试时需保持标识符与请求内容完全一致；该标识符归属单个密钥，并在各类操作间共享命名空间。"
    }
  },
  {
    "id": "owner",
    "term": {
      "en": "Owner",
      "zh": "归属者"
    },
    "definition": {
      "en": "Jobs belong to the UI or key:<id>. A replacement key does not inherit an old key’s jobs, references or outputs; characters are shared.",
      "zh": "任务归属于应用界面（UI）或具体的 key:<id>。替换的新密钥不会继承旧密钥的任务、参考素材或输出成品；角色则在全应用内共享。"
    }
  },
  {
    "id": "reference",
    "term": {
      "en": "Reference / ref",
      "zh": "参考素材 / ref"
    },
    "definition": {
      "en": "An uploaded reference is addressed by a 32-character lowercase hexadecimal token, not a Windows file path.",
      "zh": "已上传的参考素材通过 32 位小写十六进制令牌进行引用，而不是使用 Windows 文件路径。"
    }
  },
  {
    "id": "output",
    "term": {
      "en": "Output / output_id",
      "zh": "输出 / output_id"
    },
    "definition": {
      "en": "A generated result has its own output_id, distinct from job_id. Download it through its contentUrl; a missing local file returns 410 file_missing.",
      "zh": "每份生成成品都有独立的 output_id，与 job_id 不同。请通过其 contentUrl 下载；若本地文件已缺失，接口将返回 410 file_missing。"
    }
  },
  {
    "id": "long-poll",
    "term": {
      "en": "Long-poll",
      "zh": "长轮询 (Long-poll)"
    },
    "definition": {
      "en": "Wait on an existing job with REST timeout or MCP timeout_sec: default 30 seconds, maximum 50. A timeout does not mean the job failed.",
      "zh": "使用 REST 的 timeout 或 MCP 的 timeout_sec 参数等待已有任务状态变化：默认 30 秒，最长 50 秒。等待超时并不意味着任务失败。"
    }
  },
  {
    "id": "wait-result",
    "term": {
      "en": "Wait result",
      "zh": "等待结果"
    },
    "definition": {
      "en": "REST x-wait-result and MCP waitResult report final, changed or timeout; inspect job status before waiting again.",
      "zh": "REST 响应头 x-wait-result 与 MCP 字段 waitResult 会返回 final、changed 或 timeout；再次等待前请先检查任务状态。"
    }
  },
  {
    "id": "request-limits",
    "term": {
      "en": "Request limits",
      "zh": "请求限制"
    },
    "definition": {
      "en": "60 HTTP requests per sliding minute per key and 8 in flight are separate from daily_cap. MCP batches allow at most 10 messages; larger batches return HTTP 400 / JSON-RPC -32600.",
      "zh": "每个密钥在滑动 1 分钟窗口内限 60 次 HTTP 请求且最多 8 个并发进行中请求，与 daily_cap 相互独立。MCP 批量请求最多允许 10 条消息；超出则返回 HTTP 400 与 JSON-RPC -32600。"
    }
  },
  {
    "id": "revoked-key",
    "term": {
      "en": "Revoked key",
      "zh": "已吊销密钥"
    },
    "definition": {
      "en": "Revocation rejects the next request, but does not cancel already authorized work or queued jobs.",
      "zh": "吊销操作会拦截后续新请求，但不会取消已经鉴权执行的操作或队列中已有的任务。"
    }
  },
  {
    "id": "uncertain",
    "term": {
      "en": "Uncertain result",
      "zh": "结果不确定 (Uncertain)"
    },
    "definition": {
      "en": "uncertain:true means check the existing job in the app before considering another generation, which may cost credits again.",
      "zh": "uncertain:true 表示请先在应用内检查已有任务状态，再决定是否重新生成，以免重复消耗积分。"
    }
  },
  {
    "id": "mcp-resource",
    "term": {
      "en": "MCP guide resource",
      "zh": "MCP 指南资源"
    },
    "definition": {
      "en": "flowstudio://guide is the server’s Markdown agent guide, without a key; it is not a public website URL.",
      "zh": "flowstudio://guide 是服务器内置的 Markdown 格式 Agent 指南资源（不含密钥），并非公开网站网址。"
    }
  },
  {
    "id": "remote-access",
    "term": {
      "en": "Remote access",
      "zh": "远程访问"
    },
    "definition": {
      "en": "An optional public HTTPS address for the app through a Cloudflare tunnel the app runs itself, so cloud agents can call MCP and REST. Off by default; only keys with Remote use work there.",
      "zh": "由应用自行运行 Cloudflare 隧道提供的可选公网 HTTPS 地址，便于云端 Agent 调用 MCP 和 REST。默认关闭，仅开启“允许远程使用”的密钥可通过该地址访问。"
    }
  },
  {
    "id": "quick-link",
    "term": {
      "en": "Quick link",
      "zh": "临时链接"
    },
    "definition": {
      "en": "A Cloudflare quick tunnel at a random *.trycloudflare.com address that needs no account and changes every time it restarts.",
      "zh": "使用随机 *.trycloudflare.com 域名的 Cloudflare 临时隧道，无需注册账号，但每次重启都会更换地址。"
    }
  },
  {
    "id": "connected-app",
    "term": {
      "en": "Connected app",
      "zh": "已连接的应用"
    },
    "definition": {
      "en": "An agent that signed in with OAuth on the connect page using a key with Remote use. It acts as that key and can be disconnected separately.",
      "zh": "在授权连接页通过开启“允许远程使用”的密钥完成 OAuth 登录的 Agent。它以该密钥的身份运行，并可随时单独断开连接。"
    }
  },
  {
    "id": "agent-runtime",
    "term": {
      "en": "Local and cloud agents",
      "zh": "本地与云端 Agent"
    },
    "definition": {
      "en": "A local agent must share the Windows app’s loopback context and support HTTP headers. A cloud agent cannot call that loopback; it uses remote access through Cloudflare with a key that has Remote use.",
      "zh": "本地 Agent 必须与 Windows 应用处于同一本机回环网络环境并支持自定义 HTTP 请求头。云端 Agent 无法访问该回环地址，需配合开启“允许远程使用”的密钥经 Cloudflare 远程访问接入。"
    }
  },
  {
    "id": "simulated-preview",
    "term": {
      "en": "Simulated preview",
      "zh": "模拟预览"
    },
    "definition": {
      "en": "The web preview simulates API settings without opening a real socket; use the Windows app for connections.",
      "zh": "网页预览仅模拟 API 设置界面，不会打开真实的网络端口；实际连接请使用 Windows 桌面端应用。"
    }
  },
  {
    "id": "api-problem",
    "term": {
      "en": "API problem and MCP isError",
      "zh": "API 错误响应与 MCP isError"
    },
    "definition": {
      "en": "REST uses RFC 9457 problem responses. MCP tool failure may return HTTP 200 with isError:true and problem details in structuredContent; Recent calls still marks it as an error.",
      "zh": "REST 采用 RFC 9457 错误详情格式。MCP 工具失败时可能返回 HTTP 200，并在响应中携带 isError:true 及位于 structuredContent 的问题详情；最近调用日志同样会将其标记为错误。"
    }
  }
];
