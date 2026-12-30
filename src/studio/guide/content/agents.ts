import type { GuideArticle } from "../types";

export const AGENTS: GuideArticle[] = [
  {
    "slug": "connect-overview",
    "chapter": "agents",
    "order": 1,
    "title": {
      "en": "Connect an AI agent",
      "zh": "连接 AI Agent"
    },
    "summary": {
      "en": "Choose a local client, enable the server, and verify read-only access before generation.",
      "zh": "选择本地客户端，启用服务器，并在生成内容前先验证只读访问权限。"
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "zh": "在 Windows 上运行 GFlow4AI（应用界面显示为 Flow Studio）；网页预览不会打开真实端口。"
      },
      {
        "en": "Check whether the client runs on this PC; cloud agents use [remote access](/docs/remote-access).",
        "zh": "确认客户端是否运行在本机；云端 Agent 请使用[远程访问](/docs/remote-access)。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check where the agent runs",
          "zh": "确认 Agent 的运行位置"
        },
        "body": {
          "en": "The server binds only IPv4 `127.0.0.1`, not LAN or Internet. Clients on this PC call it directly. Claude.ai, ChatGPT, hosted n8n, Make and agents on another machine cannot reach your loopback: turn on [remote access](/docs/remote-access), which connects through Cloudflare without opening a port. WSL, containers and SSH workspaces may also have a different loopback.",
          "zh": "服务器仅绑定 IPv4 `127.0.0.1`，不监听局域网或公网。本机上的客户端可直接调用。Claude.ai、ChatGPT、云端 n8n、Make 以及另一台电脑上的 Agent 无法访问你的本地回环地址：请开启[远程访问](/docs/remote-access)，它通过 Cloudflare 建立连接且无需开放端口。WSL、容器及 SSH 工作区也可能处于独立的回环网络环境中。"
        }
      },
      {
        "title": {
          "en": "Enable the server",
          "zh": "启用服务器"
        },
        "body": {
          "en": "Open **Settings** → **API & agent**, then turn on **Enable API server**. Check **Running · this computer only** and copy the displayed address; the default is `http://127.0.0.1:47831`. Keep the desktop app running.",
          "zh": "打开**设置** → **API 与 Agent**，开启**启用 API 服务器**。确认状态显示为**运行中 · 仅限本机**并复制页面显示的地址；默认地址为 `http://127.0.0.1:47831`。请保持桌面端应用处于运行状态。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Create a separate key",
          "zh": "创建独立密钥"
        },
        "body": {
          "en": "Create one named key per client with only the needed scopes and a daily cap. Save its full secret before closing the reveal dialog; see [API keys](/docs/api-keys). Do not use Google passwords or cookies.",
          "zh": "为每个客户端创建独立的命名密钥，仅授予所需权限并设置每日上限。关闭展示弹窗前务必保存完整密钥；详情参见[API 密钥](/docs/api-keys)。切勿使用 Google 密码或 Cookie。"
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Choose MCP or REST",
          "zh": "选择 MCP 或 REST"
        },
        "body": {
          "en": "Use [MCP setup](/docs/mcp-setup) for a local client over Streamable HTTP or the bundled stdio bridge (`mcp-stdio.mjs`), or [REST](/docs/rest-api) for scripts. HTTP callers use this exact header, with the full local key replacing the placeholder (stdio passes the key via `GFLOW_API_KEY`). Query tokens and `X-API-Key` do not authenticate.",
          "zh": "本地客户端可通过 Streamable HTTP 或内置 stdio 桥接（`mcp-stdio.mjs`）接入，请参考[配置本地 MCP](/docs/mcp-setup)；脚本或程序调用请参考[本地 REST API](/docs/rest-api)。HTTP 调用方使用下方所示的精确请求头并替换为完整密钥（stdio 则通过环境变量 `GFLOW_API_KEY` 传入）。URL 查询参数令牌与 `X-API-Key` 均无法通过认证。"
        },
        "shot": "settings-api-agents",
        "code": {
          "lang": "http",
          "text": "Authorization: Bearer fsk_…"
        }
      },
      {
        "title": {
          "en": "Test reading before generation",
          "zh": "生成前先测试只读接口"
        },
        "body": {
          "en": "Call `flow_status` or `GET /v1/status`, then inspect models. Generation may cost credits: keep the same idempotency identifier on retries and follow the existing job. Review [agent limits](/docs/agent-limits) before allowing unattended work.",
          "zh": "先调用 `flow_status` 或 `GET /v1/status`，然后查看可用模型。生成内容可能会消耗积分：重试时务必沿用相同的幂等标识符并跟踪已有任务。允许无人值守运行前，请先阅读[Agent 限制与日志](/docs/agent-limits)。"
        }
      }
    ],
    "success": {
      "en": "Your local client can read authenticated status without exposing the server to the network.",
      "zh": "你的本地客户端已能在不向外部网络暴露服务器的前提下读取带认证的状态信息。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can a cloud connector not connect?",
          "zh": "为什么云端连接器无法连接？"
        },
        "a": {
          "en": "Its 127.0.0.1 is not your PC. Use the MCP address from [remote access](/docs/remote-access) instead, with a key that has Remote use.",
          "zh": "云端环境中的 127.0.0.1 并不是你的电脑。请改用[远程访问](/docs/remote-access)提供的 MCP 地址，并配合已开启“允许远程使用”的密钥。"
        }
      },
      {
        "q": {
          "en": "Why does the web preview not respond?",
          "zh": "为什么网页预览没有响应？"
        },
        "a": {
          "en": "It simulates settings without opening a socket. Start the Windows app and enable its server.",
          "zh": "网页预览仅模拟设置界面，不会监听真实端口。请启动 Windows 桌面端应用并启用 API 服务器。"
        }
      },
      {
        "q": {
          "en": "Why is the connection refused?",
          "zh": "为什么提示连接被拒绝？"
        },
        "a": {
          "en": "Check the running status and current port, then use 127.0.0.1 explicitly. Update every client after changing the port.",
          "zh": "检查服务器运行状态和当前端口号，并明确使用 127.0.0.1。修改端口后，请同步更新所有客户端配置。"
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "rest-api",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "api-keys",
    "chapter": "agents",
    "order": 2,
    "title": {
      "en": "Create and protect API keys",
      "zh": "创建并保护 API 密钥"
    },
    "summary": {
      "en": "Give each local client minimal permissions and a daily credit budget, then save its secret once.",
      "zh": "为每个本地客户端分配最小权限与每日积分预算，并在创建时妥善保存完整密钥。"
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "zh": "在 Windows 上运行 GFlow4AI（应用界面显示为 Flow Studio）；网页预览不会打开真实端口。"
      },
      {
        "en": "Enable the local server and decide which operations the client needs.",
        "zh": "已启用本地服务器，并明确客户端需要执行哪些操作。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the key list",
          "zh": "打开密钥列表"
        },
        "body": {
          "en": "Open **Settings** → **API & agent** and find **API keys**. Choose **Create key** for a separate client identity; at most 50 active keys are allowed.",
          "zh": "打开**设置** → **API 与 Agent**，找到 **API 密钥**区域。点击**创建密钥**为客户端分配独立身份；最多允许同时存在 50 个有效密钥。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Name the client and choose scopes",
          "zh": "为客户端命名并选择权限范围"
        },
        "body": {
          "en": "Use a required name of at most 60 characters; whitespace is normalized and active names must be unique ignoring case. Defaults are `read` + `generate`: **read** covers status, sanitized profile summaries, models, voices, jobs, and browsing/downloading this key’s outputs; **generate** covers uploads, generation, retries, follow-ups, cancellation, and key-owned output actions (favorite, delete, redownload, logo removal, reuse as reference). **characters** permits creating, updating, deleting, and pre-syncing shared characters; monitoring a generation also needs `read`.",
          "zh": "名称为必填项，最长 60 个字符；空白符会被规范化，且有效密钥的名称不区分大小写、不可重复。默认权限为 `read` + `generate`：**读取**（`read`）涵盖状态、脱敏配置文件摘要、模型、音色、任务查询及浏览/下载本密钥输出；**生成**（`generate`）涵盖参考素材上传、生成、重试、后续操作、取消任务及管理本密钥输出（收藏、删除、重新下载、去除水印、转为参考素材）；**角色**（`characters`）允许创建、更新、删除与预同步共享角色。注意跟踪生成进度同样需要 `read` 权限。"
        }
      },
      {
        "title": {
          "en": "Set a meaningful cap",
          "zh": "设置合理的每日积分上限"
        },
        "body": {
          "en": "Set **Daily credits cap** to an integer from 0 to 100,000; the initial value is 200. Zero or a blank field means unlimited, not a zero-credit allowance. The cap uses computer-local days and includes committed queued work; see [agent limits](/docs/agent-limits).",
          "zh": "将**每日积分上限**设为 0 到 100,000 之间的整数，初始值为 200。填写 0 或留空表示不限制，而不是只允许消耗 0 积分。该上限按本机自然日统计，并包含排队中已占用的预留预算；详情参见[Agent 限制与日志](/docs/agent-limits)。"
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Save the secret and configuration",
          "zh": "保存完整密钥与配置"
        },
        "body": {
          "en": "After creating the key, copy the full secret and, if needed, **MCP configuration with this key** before choosing **Key saved**. Keys are `fsk_` plus 32 letters/digits; storage keeps a SHA-256 hash and eight-character prefix, not the full secret. The app does not clear your clipboard or client configuration for you.",
          "zh": "创建完成后，请在点击**已保存密钥**之前，先复制完整密钥以及（如需要）**包含此密钥的 MCP 配置**。密钥格式为 `fsk_` 加上 32 位字母数字；应用本地仅存储 SHA-256 哈希和 8 位前缀，不保存明文密钥。应用不会代你清空剪贴板或客户端配置文件。"
        },
        "code": {
          "lang": "http",
          "text": "Authorization: Bearer fsk_…"
        }
      },
      {
        "title": {
          "en": "Check ownership and usage",
          "zh": "查看归属关系与使用情况"
        },
        "body": {
          "en": "Return to the masked key list to inspect usage and last use; last-use updates are throttled to 30 seconds. A key can read only its own jobs, references and output files, while characters are shared across the app. A replacement key is a different owner and cannot retrieve the old key’s jobs.",
          "zh": "返回脱敏显示的密钥列表，即可查看已用额度与最近使用时间；最近使用时间按至少 30 秒间隔节流更新。每个密钥只能读取自己创建的任务、参考素材与输出文件，而角色则在全应用内共享。新创建的替换密钥属于不同归属者，无法读取旧密钥的任务。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Replace or revoke safely",
          "zh": "安全替换或吊销密钥"
        },
        "body": {
          "en": "There is no edit-name, edit-scope, edit-cap or expiry control for an existing key: create a replacement, update the client, then choose **Revoke** for the old key and confirm. **Keep key** leaves it active. Revocation rejects the next request, not already authorized work; cancel queued jobs separately in the app.",
          "zh": "已有密钥不支持修改名称、权限、上限或设置有效期：请先创建新密钥、更新客户端配置，再对旧密钥点击**吊销**并确认。点击**保留密钥**则会使其继续有效。吊销只会拒绝后续新请求，不会中止已鉴权的操作；队列中的既有任务需在应用内单独取消。"
        }
      }
    ],
    "success": {
      "en": "The client uses its saved key, and you can identify its masked record and budget in the list.",
      "zh": "客户端已开始使用保存的密钥，你也可以在列表中清晰辨认其脱敏记录与预算占用。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "I lost the full key. Can I reveal it again?",
          "zh": "完整密钥弄丢了，还能再次查看吗？"
        },
        "a": {
          "en": "No. Create a replacement and revoke the lost key; old jobs remain owned by the old key.",
          "zh": "不能。请创建替换密钥并吊销丢失的密钥；原有任务仍归属于旧密钥。"
        }
      },
      {
        "q": {
          "en": "Why is key creation rejected?",
          "zh": "为什么创建密钥被拒绝？"
        },
        "a": {
          "en": "Use a unique nonempty name of at most 60 characters, at least one scope, and an integer cap within 0–100000. Revoke unused keys if 50 are active.",
          "zh": "请填写不重复且非空的名称（最多 60 字符）、至少勾选一项权限，并将上限设为 0–100000 的整数。若有效密钥已达 50 个上限，请先吊销不再使用的密钥。"
        }
      },
      {
        "q": {
          "en": "Why does status work but generation fail?",
          "zh": "为什么查询状态成功，但发起生成却失败？"
        },
        "a": {
          "en": "Check generate scope, the daily cap, and profile readiness. A read-only key cannot submit or cancel jobs.",
          "zh": "请检查密钥是否拥有 `generate` 权限、是否触及每日上限，以及配置文件是否就绪。只读密钥无法提交或取消任务。"
        }
      }
    ],
    "related": [
      "connect-overview",
      "mcp-setup",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "mcp-setup",
    "chapter": "agents",
    "order": 3,
    "title": {
      "en": "Set up local MCP",
      "zh": "配置本地 MCP"
    },
    "summary": {
      "en": "Connect over Streamable HTTP or the bundled stdio bridge, discover all 26 tools, and follow one job without duplicate generation.",
      "zh": "通过 Streamable HTTP 或内置 stdio 桥接连接服务器、发现全部 26 个工具，并跟踪单个任务以避免重复生成。"
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "zh": "在 Windows 上运行 GFlow4AI（应用界面显示为 Flow Studio）；网页预览不会打开真实端口。"
      },
      {
        "en": "Check whether the client runs on this PC; cloud agents use [remote access](/docs/remote-access).",
        "zh": "确认客户端是否运行在本机；云端 Agent 请使用[远程访问](/docs/remote-access)。"
      },
      {
        "en": "Save a key with read; add generate only when ready to submit work.",
        "zh": "先保存一个带有 `read` 权限的密钥；准备好提交任务时再添加 `generate` 权限。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check client transport support",
          "zh": "确认客户端的传输方式支持"
        },
        "body": {
          "en": "Your client must run in the Windows app’s local network context and support either Streamable HTTP MCP (with custom Authorization headers) or local stdio MCP. Streamable HTTP accepts POST `/mcp` with JSON (not a separate GET/SSE stream). For stdio clients (such as Claude Desktop, Cursor, Windsurf, or Claude Code), run the bundled `mcp-stdio.mjs` bridge with `node` and pass `GFLOW_API_URL` and `GFLOW_API_KEY` in `env`—it forwards JSON-RPC to local `/mcp` with the exact same keys, scopes, and daily credit caps. Supported protocol versions are `2025-06-18`, `2025-03-26` and `2024-11-05`.",
          "zh": "客户端需与 Windows 应用处于同一本机网络上下文，并支持 Streamable HTTP MCP（携带自定义 Authorization 请求头）或本地 stdio MCP。Streamable HTTP 接受 JSON 格式的 POST `/mcp`（不提供独立的 GET/SSE 流）。对于 stdio 客户端（如 Claude Desktop、Cursor、Windsurf 或 Claude Code），可用 `node` 运行内置的 `mcp-stdio.mjs` 桥接程序并通过环境变量 `GFLOW_API_URL` 与 `GFLOW_API_KEY` 传入配置——它会将 JSON-RPC 转发至本地 `/mcp`，复用完全相同的密钥、权限和每日积分上限。支持的协议版本为 `2025-06-18`、`2025-03-26` 和 `2024-11-05`。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Copy the HTTP configuration",
          "zh": "复制 HTTP 传输配置"
        },
        "body": {
          "en": "Open **Settings** → **API & agent**, enable the server, create a key, and use the **HTTP / stdio** toggle to pick the transport your client uses. Copy the keyed configuration while its reveal dialog is open; the later MCP section contains only a placeholder. Below is the app-generated Streamable HTTP format: replace `fsk_…` and use the current port.",
          "zh": "打开**设置** → **API 与 Agent**，启用服务器并创建密钥，再使用 **HTTP / stdio** 切换开关选择客户端所需的传输方式。请在密钥展示弹窗尚未关闭时复制含密钥的配置；下方 MCP 区域的示例仅含占位符。以下为应用生成的 Streamable HTTP 格式：请替换 `fsk_…` 并核对当前端口。"
        },
        "code": {
          "lang": "json",
          "text": "{\n  \"mcpServers\": {\n    \"flow-studio\": {\n      \"type\": \"http\",\n      \"url\": \"http://127.0.0.1:47831/mcp\",\n      \"headers\": {\n        \"Authorization\": \"Bearer fsk_…\"\n      }\n    }\n  }\n}"
        }
      },
      {
        "title": {
          "en": "Or connect via the bundled stdio bridge",
          "zh": "或通过内置 stdio 桥接连接"
        },
        "body": {
          "en": "For desktop clients that launch local MCP servers over stdin/stdout (such as Claude Desktop, Cursor, Windsurf, or Claude Code), switch the toggle in **Settings** → **API & agent** to **stdio** and copy the snippet with your machine’s actual path to `mcp-stdio.mjs`. Pass `GFLOW_API_URL` and `GFLOW_API_KEY` via `env` (never place the key in command arguments), and keep the desktop app running. On Windows machines without Node.js, set `command` to `FlowStudio.exe` and add `\"ELECTRON_RUN_AS_NODE\": \"1\"` inside `env`.",
          "zh": "对于通过 stdin/stdout 启动本地 MCP 服务器的桌面客户端（如 Claude Desktop、Cursor、Windsurf 或 Claude Code），请在**设置** → **API 与 Agent**中将配置切换为 **stdio**，并复制包含本机实际 `mcp-stdio.mjs` 路径的配置片段。请通过 `env` 传入 `GFLOW_API_URL` 和 `GFLOW_API_KEY`（切勿将密钥写入命令行参数），并保持桌面端应用运行。若 Windows 电脑未安装 Node.js，可将 `command` 改为 `FlowStudio.exe` 并在 `env` 中加入 `\"ELECTRON_RUN_AS_NODE\": \"1\"`。"
        },
        "code": {
          "lang": "json",
          "text": "{\n  \"mcpServers\": {\n    \"flow-studio\": {\n      \"command\": \"node\",\n      \"args\": [\"<path>/mcp-stdio.mjs\"],\n      \"env\": {\n        \"GFLOW_API_URL\": \"http://127.0.0.1:47831\",\n        \"GFLOW_API_KEY\": \"fsk_…\"\n      }\n    }\n  }\n}"
        }
      },
      {
        "title": {
          "en": "Adapt the client format carefully",
          "zh": "按目标客户端规范适配配置格式"
        },
        "body": {
          "en": "Check your client’s docs for the current schema and location; merge the server entry without overwriting other servers. Claude Desktop, Cursor, Claude Code, LM Studio, Cline, Warp, Google Antigravity and Grok CLI can use either HTTP (with custom headers) or the bundled stdio bridge depending on client support; check each client’s docs for native files or commands. VS Code/GitHub Copilot may need a different wrapper, Codex a TOML format, Windsurf or Gemini CLI different URL fields, OpenCode a remote schema, Hermes Agent YAML, and OpenClaw or local n8n UI fields. None of these client-specific formats or versions is certified by this repository; cloud Claude, Lovable, Manus and ChatGPT have no working direct loopback configuration.",
          "zh": "请查阅对应客户端的官方文档以确认最新的配置结构与文件路径，并将本服务器条目合并进去，切勿覆盖其他已配置的服务器。Claude Desktop、Cursor、Claude Code、LM Studio、Cline、Warp、Google Antigravity 与 Grok CLI 可按各自支持情况选择 HTTP（携带自定义请求头）或内置 stdio 桥接，请以各客户端官方文档中的配置文件与命令为准。VS Code / GitHub Copilot 可能需要不同的外层字段，Codex 使用 TOML 格式，Windsurf 或 Gemini CLI 可能使用不同的 URL 字段，OpenCode 有专用 remote 结构，Hermes Agent 使用 YAML，而 OpenClaw 或本地 n8n 则通过界面表单配置。本仓库不认证这些特定客户端格式或版本；云端 Claude、Lovable、Manus 和 ChatGPT 无法通过本机回环地址直连。"
        },
        "shot": "settings-api-agents"
      },
      {
        "title": {
          "en": "Initialize and discover tools",
          "zh": "初始化并发现工具列表"
        },
        "body": {
          "en": "Use the client’s connect/discover action, or send these JSON-RPC bodies in separate authenticated POST requests to `/mcp` with `Content-Type: application/json`. Expect negotiated protocol details, then 26 tool schemas; initialization alone does not prove generation permissions. This batch is also a valid discovery request.",
          "zh": "使用客户端自带的连接/发现功能，或携带 `Content-Type: application/json` 与认证头向 `/mcp` 发送以下 JSON-RPC POST 请求。服务器会先返回协商后的协议信息，随后返回 26 个工具的 Schema；注意初始化成功并不代表拥有生成权限。下方批量请求同样是合法的发现请求。"
        },
        "code": {
          "lang": "json",
          "text": "[\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 1,\n    \"method\": \"initialize\",\n    \"params\": {\n      \"protocolVersion\": \"2025-06-18\",\n      \"capabilities\": {},\n      \"clientInfo\": {\n        \"name\": \"local-check\",\n        \"version\": \"1\"\n      }\n    }\n  },\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 2,\n    \"method\": \"tools/list\",\n    \"params\": {}\n  }\n]"
        }
      },
      {
        "title": {
          "en": "Read status and the guide",
          "zh": "读取服务状态与内置指南"
        },
        "body": {
          "en": "Call `flow_status`, `flow_list_profiles`, and `flow_models` with `{}` before paid work; models include observations, costs and follow-up information. Read the guide resource using the request below. Results contain text plus `structuredContent`; check JSON-RPC `error` and tool `isError:true` even when HTTP status is 200.",
          "zh": "在执行消耗积分的操作前，先以 `{}` 调用 `flow_status`、`flow_list_profiles` 和 `flow_models`；模型列表包含观测信息、费用与支持的后续操作。可用下方请求读取内置指南资源。返回结果同时包含文本与 `structuredContent`；即使 HTTP 状态码为 200，也请检查 JSON-RPC `error` 与工具的 `isError:true`。"
        },
        "code": {
          "lang": "json",
          "text": "[\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 3,\n    \"method\": \"tools/call\",\n    \"params\": {\n      \"name\": \"flow_status\",\n      \"arguments\": {}\n    }\n  },\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 4,\n    \"method\": \"resources/read\",\n    \"params\": {\n      \"uri\": \"flowstudio://guide\"\n    }\n  }\n]"
        }
      },
      {
        "title": {
          "en": "Submit once and follow the returned job",
          "zh": "提交一次并跟踪返回的任务"
        },
        "body": {
          "en": "After confirming the model in `flow_models`, use `flow_generate` with the example below; it may cost credits. Save the returned `id`, then call `flow_get_job` or `flow_wait_job` with `job_id` (and optional `timeout_sec`, 0–50). Reuse the same `request_id` and identical arguments after a lost response; `replayed` indicates reuse and `waitResult` reports final/changed/timeout. If `uncertain:true`, inspect the existing job in the app instead of creating a replacement.",
          "zh": "在 `flow_models` 中确认模型可用后，可参照下方示例调用 `flow_generate`（可能消耗积分）。保存返回的 `id`，随后使用 `job_id`（及可选的 `timeout_sec`，范围 0–50）调用 `flow_get_job` 或 `flow_wait_job`。若响应丢失需要重试，请沿用完全相同的 `request_id` 和参数；`replayed` 表示复用了既有任务，`waitResult` 会返回 `final`/`changed`/`timeout`。若出现 `uncertain:true`，请在应用内检查原任务，切勿另建替代任务。"
        },
        "code": {
          "lang": "json",
          "text": "{\n  \"jsonrpc\": \"2.0\",\n  \"id\": 5,\n  \"method\": \"tools/call\",\n  \"params\": {\n    \"name\": \"flow_generate\",\n    \"arguments\": {\n      \"request_id\": \"guide-image-001\",\n      \"mode\": \"image\",\n      \"model\": \"nano-banana-2.1\",\n      \"prompt\": \"A paper boat on a calm lake\",\n      \"count\": 1\n    }\n  }\n}"
        }
      },
      {
        "title": {
          "en": "Use all 26 tools within their scope",
          "zh": "在权限范围内使用全部 26 个工具"
        },
        "body": {
          "en": "The 26 tools cover status & profiles (`flow_status`, `flow_list_profiles`, `flow_models`, `flow_list_voices`), references & generation (`flow_upload_reference`, `flow_generate`, `flow_get_job`, `flow_wait_job`, `flow_list_jobs`, `flow_cancel_job`, `flow_retry_job`), key-owned outputs & library (`flow_list_outputs`, `flow_get_output`, `flow_favorite_output`, `flow_delete_output`, `flow_use_output_as_reference`, `flow_redownload_output`, `flow_clean_logo`), video follow-ups (`flow_extend_video`, `flow_edit_video`, `flow_upscale`), and shared characters (`flow_list_characters`, `flow_create_character`, `flow_update_character`, `flow_delete_character`, `flow_sync_characters`).\n\n`flow_list_profiles` returns sanitized readiness, hold reasons, and credits without account names, emails, proxies, or paths. `flow_retry_job` resumes download-only failures at 0 credits; paid regeneration enforces the daily cap and refuses uncertain or already-saved jobs unless `force:true`. Output tools are isolated to the creating key, and `flow_use_output_as_reference` registers a saved image output directly as a `ref` without re-uploading. Follow-ups require `output_id` and `request_id` (extend/edit also require `prompt`); character creation is not idempotent. Upload accepts `file_path` or image-only `data_base64` with absolute paths outside app-private/library folders (no UNC/device/ADS paths; videos need `rights_confirmed:true`). Binary file downloads still use the returned REST `contentUrl` (with the same key) or signed `downloadUrl`.",
          "zh": "全部 26 个工具分为五类：状态与配置文件（`flow_status`、`flow_list_profiles`、`flow_models`、`flow_list_voices`）、参考素材与生成任务（`flow_upload_reference`、`flow_generate`、`flow_get_job`、`flow_wait_job`、`flow_list_jobs`、`flow_cancel_job`、`flow_retry_job`）、本密钥输出与素材库管理（`flow_list_outputs`、`flow_get_output`、`flow_favorite_output`、`flow_delete_output`、`flow_use_output_as_reference`、`flow_redownload_output`、`flow_clean_logo`）、视频后续操作（`flow_extend_video`、`flow_edit_video`、`flow_upscale`）以及共享角色管理（`flow_list_characters`、`flow_create_character`、`flow_update_character`、`flow_delete_character`、`flow_sync_characters`）。\n\n`flow_list_profiles` 仅返回脱敏后的就绪状态、暂停原因与可用积分，不含账号名、邮箱、代理或本地路径。`flow_retry_job` 在仅缺下载时以 0 积分续传；涉及重新生成时受每日积分上限约束，遇到提交状态未确认或已完整保存的任务默认拒绝（除非显式传入 `force:true`）。所有输出工具均按创建密钥隔离，`flow_use_output_as_reference` 可将已保存的图片输出直接登记为参考素材 `ref` 而无需重新上传。延长、编辑、高清放大等后续操作需要 `output_id` 和 `request_id`（延长/编辑还需 `prompt`）；创建角色不具备幂等性。上传参考素材接受 `file_path` 或仅限图片的 `data_base64`，路径必须为位于应用私有目录及素材库目录之外的绝对路径（禁止 UNC/设备/ADS 路径，视频需 `rights_confirmed:true`）。下载二进制成品文件仍请使用同一密钥访问返回的 REST `contentUrl` 或签名 `downloadUrl`。"
        }
      }
    ],
    "success": {
      "en": "The client discovers 26 tools over HTTP or stdio and reads status and the guide without submitting a generation.",
      "zh": "客户端已通过 HTTP 或 stdio 成功发现全部 26 个工具，并在未发起生成的前提下读取了状态与内置指南。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "The client only supports stdio. What command should I enter?",
          "zh": "客户端只支持 stdio，应该填写什么命令？"
        },
        "a": {
          "en": "Switch the MCP snippet toggle in **Settings** → **API & agent** to **stdio** and copy the generated configuration. It runs `node <path>/mcp-stdio.mjs` with `GFLOW_API_URL` and `GFLOW_API_KEY` in `env` (or `FlowStudio.exe` with `ELECTRON_RUN_AS_NODE=1` if Node.js is not installed). Keep the desktop app and local API server running.",
          "zh": "在**设置** → **API 与 Agent**中将 MCP 配置切换为 **stdio** 并复制生成的片段。它会以 `node <路径>/mcp-stdio.mjs` 启动桥接，并在 `env` 中传入 `GFLOW_API_URL` 与 `GFLOW_API_KEY`（未安装 Node.js 时可改用 `FlowStudio.exe` 配合 `ELECTRON_RUN_AS_NODE=1`）。请保持桌面端应用与本地 API 服务器运行。"
        }
      },
      {
        "q": {
          "en": "Why does GET /mcp return 405?",
          "zh": "为什么 GET /mcp 返回 405？"
        },
        "a": {
          "en": "Only JSON POST is accepted on `/mcp`. Clients requiring an independent SSE stream cannot use that transport; use Streamable HTTP POST or the bundled `mcp-stdio.mjs` bridge instead.",
          "zh": "`/mcp` 仅接受 JSON 格式的 POST 请求。强制要求独立 SSE 流的客户端无法使用该模式；请改用 Streamable HTTP POST 或内置的 `mcp-stdio.mjs` 桥接。"
        }
      },
      {
        "q": {
          "en": "HTTP succeeded but the tool failed. Why?",
          "zh": "为什么 HTTP 请求成功了，但工具调用却失败？"
        },
        "a": {
          "en": "Inspect isError and structuredContent for the actual error, scopes or validation details. Failed tool calls are marked as errors in the API log too.",
          "zh": "请检查响应中的 `isError` 和 `structuredContent` 以获取真实错误原因、权限不足或参数校验详情。失败的工具调用在 API 日志中同样会被标记为错误。"
        }
      }
    ],
    "related": [
      "api-keys",
      "rest-api",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "rest-api",
    "chapter": "agents",
    "order": 4,
    "title": {
      "en": "Use the local REST API",
      "zh": "使用本地 REST API"
    },
    "summary": {
      "en": "Check status, submit one idempotent job, wait for it, and download its actual output.",
      "zh": "检查服务状态、提交带幂等键的单个任务、等待完成并下载对应的实际输出文件。"
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "zh": "在 Windows 上运行 GFlow4AI（应用界面显示为 Flow Studio）；网页预览不会打开真实端口。"
      },
      {
        "en": "Use Windows PowerShell with curl.exe and a saved read + generate key; replace placeholders before running.",
        "zh": "使用带 `curl.exe` 的 Windows PowerShell，并准备已保存的 `read` + `generate` 密钥；执行前请替换占位符。"
      },
      {
        "en": "Sign in a ready Google Flow profile and review the model and possible credit cost.",
        "zh": "确保至少有一个 Google Flow 配置文件处于就绪状态，并提前核对模型及可能产生的积分消耗。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Copy the current server address",
          "zh": "复制当前服务器地址"
        },
        "body": {
          "en": "In **Settings** → **API & agent**, enable the server and copy its current address. The following commands use PowerShell and the default port 47831; change it if your app uses another port. Keep this shell open so its variables remain available.",
          "zh": "在**设置** → **API 与 Agent**中启用服务器并复制当前地址。下方命令基于 PowerShell 及默认端口 47831；若你更改过端口，请同步修改。请保持该终端窗口打开以便后续复用变量。"
        },
        "shot": "settings-api",
        "code": {
          "lang": "powershell",
          "text": "$base = 'http://127.0.0.1:47831'\n$key = 'fsk_…'"
        }
      },
      {
        "title": {
          "en": "Test public and authenticated reads",
          "zh": "测试公开与需认证的只读接口"
        },
        "body": {
          "en": "Health returns `{ok:true,version}` and the OpenAPI document describes schemas; neither tests the key. Authenticated status returns profile readiness, queue state and aggregate credits, not a promise that this key can spend that balance. The live schema is useful but not a complete operational reference; use the rules below too.",
          "zh": "健康检查接口返回 `{ok:true,version}`，OpenAPI 文档描述接口结构，这两者都不会校验密钥。需认证的状态接口返回配置文件就绪度、队列状态与汇总积分，但这并不意味着当前密钥可消耗全部余额。实时 Schema 适合速查，但不能替代完整的运行规则；请一并遵循下文说明。"
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -sS \"$base/v1/health\"\ncurl.exe -sS \"$base/v1/openapi.json\"\ncurl.exe -sS \"$base/v1/status\" -H \"Authorization: Bearer $key\"\ncurl.exe -sS \"$base/v1/models\" -H \"Authorization: Bearer $key\""
        }
      },
      {
        "title": {
          "en": "Prepare model and optional references",
          "zh": "准备模型与可选参考素材"
        },
        "body": {
          "en": "Read `/v1/models` for models, observed information and follow-up support before selecting a model. `POST /v1/references` takes raw PNG/JPEG/WebP up to 20 MiB or MP4/MOV/AVI/WMV up to 1 GiB, not multipart; videos require `X-Rights-Confirmed: true`, and optional `X-File-Name` is percent-decoded. Save its returned reference ID (32 lowercase hex characters); JSON job fields use IDs, not Windows paths. The optional image upload below requires an existing file.",
          "zh": "选定模型前，先读取 `/v1/models` 查看可用模型、观测信息及支持的后续操作。`POST /v1/references` 接收原始二进制流（非 multipart），图片支持 PNG/JPEG/WebP（最大 20 MiB），视频支持 MP4/MOV/AVI/WMV（最大 1 GiB）；上传视频需附带 `X-Rights-Confirmed: true`，可选的 `X-File-Name` 会进行百分号解码。请保存返回的参考素材 ID（32 位小写十六进制字符）；JSON 任务字段只接受该 ID，不接受 Windows 文件路径。下方可选图片上传命令需要指向一个真实存在的文件。"
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -sS \"$base/v1/references\" -H \"Authorization: Bearer $key\" -H \"Content-Type: image/png\" -H \"X-File-Name: reference.png\" --data-binary \"@C:/path/reference.png\""
        }
      },
      {
        "title": {
          "en": "Create one idempotent job",
          "zh": "创建一个带幂等键的任务"
        },
        "body": {
          "en": "Confirm `nano-banana-2.1` is available, then run this example; generation may cost credits. Required JSON fields are `mode`, `model`, `prompt`; defaults are aspect 16:9 and count 1; optional fields are `resolution`, `durationSec`, `startImage`, `endImage`, `references`, `characters`, `editVideo`. Modes are `image`, `video_text`, `video_frames`, `video_ingredients`, `video_edit`; model-specific validation still applies and unknown properties are rejected. A new job returns 201 and `location`; identical retries with the same `Idempotency-Key` return 200 and `idempotent-replayed:true`; reuse with changed content conflicts.",
          "zh": "确认 `nano-banana-2.1` 可用后再运行此示例（生成可能消耗积分）。必填 JSON 字段为 `mode`、`model`、`prompt`；默认画面比例 16:9、数量 1；可选字段包括 `resolution`、`durationSec`、`startImage`、`endImage`、`references`、`characters`、`editVideo`。模式可选 `image`、`video_text`、`video_frames`、`video_ingredients`、`video_edit`；各模型专属校验仍会生效，且未知字段会被拒绝。新建任务返回 201 与 `location`；携带相同 `Idempotency-Key` 与完全一致内容的重试返回 200 及 `idempotent-replayed:true`；若内容改变却复用同一键则会报冲突。"
        },
        "code": {
          "lang": "powershell",
          "text": "@'\n{\"mode\":\"image\",\"model\":\"nano-banana-2.1\",\"prompt\":\"A paper boat on a calm lake\",\"count\":1}\n'@ | Set-Content -Encoding ascii -Path ./flow-job.json\n$job = curl.exe -sS \"$base/v1/jobs\" -H \"Authorization: Bearer $key\" -H 'Content-Type: application/json' -H 'Idempotency-Key: guide-image-001' --data-binary '@flow-job.json' | ConvertFrom-Json\n$job | ConvertTo-Json -Depth 10\n$jobId = $job.id"
        }
      },
      {
        "title": {
          "en": "Wait on the returned job",
          "zh": "等待返回的任务完成"
        },
        "body": {
          "en": "Use the actual returned ID, never guess one. The job includes status/stage, request fields, estimate/price/charged, waitingReason/note/error, uncertain, ISO timestamps, expectedOutputs and outputs; final statuses are `done`, `failed`, `cancelled`. Wait defaults to 30 seconds and clamps to 0–50; `x-wait-result` is final/changed/timeout, so timeout is not failure. If `uncertain:true`, inspect the existing job in the app rather than submitting another; cancellation cannot undo actual Flow charges.",
          "zh": "务必使用实际返回的任务 ID，切勿自行猜测。任务对象包含 status/stage、请求参数、estimate/price/charged、waitingReason/note/error、uncertain、ISO 时间戳、expectedOutputs 及 outputs；终态为 `done`、`failed`、`cancelled`。等待时间默认 30 秒，范围限制在 0–50 秒；响应头 `x-wait-result` 为 `final`/`changed`/`timeout`，超时不代表失败。若 `uncertain:true`，请在应用内查看原任务而非另行提交；取消操作无法退还 Flow 已实际扣除的积分。"
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -i \"$base/v1/jobs/$jobId/wait?timeout=30\" -H \"Authorization: Bearer $key\"\n$job = curl.exe -sS \"$base/v1/jobs/$jobId\" -H \"Authorization: Bearer $key\" | ConvertFrom-Json\n$job | ConvertTo-Json -Depth 10"
        }
      },
      {
        "title": {
          "en": "Download the actual output",
          "zh": "下载实际输出文件"
        },
        "body": {
          "en": "After local saving completes, inspect `outputs` and use its actual `contentUrl`; the example saves the first output as a generic binary file. Outputs include id/index/kind/variant, dimensions, durationMs, bytes and action eligibility; choose a suitable extension afterward. GET/HEAD `/v1/outputs/{id}/content` supports one byte range (206); 410 `file_missing` means the local file is gone, so inspect the app and results folder before considering recovery. Follow-ups are allowed only when output actions say so and can cost credits again.",
          "zh": "待本地保存完成后，读取 `outputs` 并使用其中的真实 `contentUrl`；下方示例会将第一份输出保存为通用二进制文件。输出条目包含 id/index/kind/variant、宽高尺寸、durationMs、bytes 以及可执行操作标志，保存后请按类型选择合适的扩展名。GET/HEAD `/v1/outputs/{id}/content` 支持单段字节范围请求（206）；返回 410 `file_missing` 表示本地文件已不存在，请先检查应用与保存文件夹再决定是否恢复。仅当输出条目的可执行操作明确允许时才能发起后续操作，且后续操作可能再次消耗积分。"
        },
        "code": {
          "lang": "powershell",
          "text": "$output = $job.outputs | Select-Object -First 1\nif (-not $output) { throw \"No saved output yet; inspect the existing job.\" }\ncurl.exe --fail-with-body -L \"$base$($output.contentUrl)\" -H \"Authorization: Bearer $key\" --output ./flow-output.bin"
        }
      },
      {
        "title": {
          "en": "Use the remaining routes safely",
          "zh": "安全使用其余 REST 路由"
        },
        "body": {
          "en": "All routes except health/schema require the bearer key; reads need `read`. GET `/v1/profiles` returns sanitized profile readiness, holds, and credits. GET `/v1/jobs?limit=20` returns `{jobs,nextCursor}` (limit 1–100; cursor is opaque); job detail/wait/retry/outputs/content are key-owned. GET `/v1/outputs` supports cursor pagination plus `kind`, `favorite`, and `job_id` filters, with GET/PATCH/DELETE `/v1/outputs/{id}` and POST `/v1/outputs/{id}/reference`, `/redownload`, and `/clean-logo` (`generate` for mutations). GET `/v1/voices` returns `{voices:[{id,gender,description,descriptionZh}]}` and GET `/v1/characters` returns `{characters:[{id,name,personality,voice,readyOnProfiles,createdAt,updatedAt}]}`; POST `/v1/characters`, PATCH/DELETE `/v1/characters/{id}`, and POST `/v1/characters/sync` need `characters` (voice supports auto/preset/custom). POST `/v1/jobs/{id}/cancel` and `/retry` (optional `{force}`) need `generate`; POST `/v1/outputs/{id}/extend` and `/edit` require `{prompt}`, while `/upscale` accepts empty or `{}`—all follow-ups need `generate` and `Idempotency-Key`, returning 201 or replay 200.",
          "zh": "除健康检查与 OpenAPI 文档外，所有路由均需携带 Bearer 密钥；读取接口需要 `read` 权限。GET `/v1/profiles` 返回脱敏后的配置文件就绪状态、暂停原因与可用积分。GET `/v1/jobs?limit=20` 返回 `{jobs,nextCursor}`（limit 范围 1–100，cursor 为不透明游标）；任务详情、等待、重试、输出及内容下载均受密钥归属限制。GET `/v1/outputs` 支持游标分页及 `kind`、`favorite`、`job_id` 筛选，并提供 GET/PATCH/DELETE `/v1/outputs/{id}` 以及 POST `/v1/outputs/{id}/reference`、`/redownload`、`/clean-logo`（修改类操作需 `generate` 权限）。GET `/v1/voices` 返回 `{voices:[{id,gender,description,descriptionZh}]}`，GET `/v1/characters` 返回 `{characters:[{id,name,personality,voice,readyOnProfiles,createdAt,updatedAt}]}`；POST `/v1/characters`、PATCH/DELETE `/v1/characters/{id}` 以及 POST `/v1/characters/sync` 均需 `characters` 权限（音色支持 `auto`/`preset`/`custom`）。POST `/v1/jobs/{id}/cancel` 与 `/retry`（可选 `{force}`）需要 `generate` 权限；POST `/v1/outputs/{id}/extend` 和 `/edit` 必填 `{prompt}`，`/upscale` 可传空或 `{}`——所有后续操作均需 `generate` 权限与 `Idempotency-Key`，新建返回 201，幂等重放返回 200。"
        }
      }
    ],
    "success": {
      "en": "You have followed one returned job ID and downloaded a saved output using the same key.",
      "zh": "你已成功跟踪一个返回的任务 ID，并使用同一密钥下载了已保存的输出成品。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does health work but status fail?",
          "zh": "为什么 health 接口正常，但 status 接口报错？"
        },
        "a": {
          "en": "Health is public. Check the full bearer key and read scope; health does not validate either.",
          "zh": "health 接口是公开的。请检查是否传入了完整的 Bearer 密钥以及是否具备 `read` 权限；health 不会校验这两项。"
        }
      },
      {
        "q": {
          "en": "What should I do after a lost POST response?",
          "zh": "POST 请求丢失响应后该怎么办？"
        },
        "a": {
          "en": "Retry identical content with the same Idempotency-Key (1–200 visible ASCII characters, without spaces), not a new one. Once you have the ID, poll that job.",
          "zh": "使用完全一致的请求体和相同的 `Idempotency-Key`（1–200 个不含空格的可见 ASCII 字符）重试，切勿更换新键。拿到任务 ID 后直接轮询该任务即可。"
        }
      },
      {
        "q": {
          "en": "Why does another key return not found?",
          "zh": "为什么换用另一个密钥后会提示找不到资源？"
        },
        "a": {
          "en": "Jobs and outputs belong to the creating key. Use that key, or inspect the existing job in the app if it has been revoked.",
          "zh": "任务和输出归属于创建它们的密钥。请使用原密钥查询；若原密钥已被吊销，请直接在应用界面中查看既有任务。"
        }
      },
      {
        "q": {
          "en": "Why did JSON parsing fail in PowerShell?",
          "zh": "为什么在 PowerShell 中解析 JSON 失败？"
        },
        "a": {
          "en": "Check the server address and raw response first. Use curl.exe, not the curl alias, and the file-based JSON example to avoid native quoting differences.",
          "zh": "请先检查服务器地址与原始响应文本。务必显式调用 `curl.exe` 而非 PowerShell 的 `curl` 别名，并使用示例中通过文件传入 JSON 的方式，以避免外部命令引号转义差异。"
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "agent-limits",
    "chapter": "agents",
    "order": 5,
    "title": {
      "en": "Understand agent limits and logs",
      "zh": "了解 Agent 限制与日志"
    },
    "summary": {
      "en": "Control credit commitments, pace requests, and use the API log without confusing HTTP success with tool success.",
      "zh": "合理控制已占用积分、控制请求节奏，并正确解读 API 日志，避免混淆 HTTP 成功与工具成功。"
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "zh": "在 Windows 上运行 GFlow4AI（应用界面显示为 Flow Studio）；网页预览不会打开真实端口。"
      },
      {
        "en": "Know the key that owns your jobs and keep its saved secret private.",
        "zh": "明确拥有任务归属权的密钥，并妥善保管已保存的明文密钥。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Keep the loopback boundary",
          "zh": "守住本地回环边界"
        },
        "body": {
          "en": "Only `127.0.0.1` is bound; valid Host values are `127.0.0.1` or `localhost` with the current port. Any Origin header, even empty, is rejected with 403 `origin_forbidden`; a wrong Host gives 421 `host_mismatch`. The local door has no CORS headers or OAuth; use a local non-browser client, not a web page. Remote callers use the separate [remote access](/docs/remote-access) door with its own rules. Ports must be integers from 1024 to 65535; default 47831.",
          "zh": "本地服务仅绑定 `127.0.0.1`；合法的 Host 头只能是带当前端口的 `127.0.0.1` 或 `localhost`。任何携带 `Origin` 头（即使为空）的请求都会被拒绝并返回 403 `origin_forbidden`；Host 不匹配则返回 421 `host_mismatch`。本地入口不提供 CORS 头或 OAuth，请使用本地非浏览器客户端而非网页直接调用。远程调用方须通过独立的[远程访问](/docs/remote-access)入口并遵守其规则。端口须为 1024–65535 的整数，默认 47831。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Budget committed work",
          "zh": "将已占用任务纳入预算考量"
        },
        "body": {
          "en": "Create a minimal-scope key with **Daily credits cap**; default 200, integer 0–100000, with blank/0 meaning unlimited. Admission counts today’s submitted charged credits (fallback price, then estimate) plus estimates for all unsubmitted queued jobs and live price or estimate for running ones. Old unsubmitted jobs still reserve budget across midnight; the displayed usage is committed usage, not just settled charges. The cap is a safeguard, not extra Google balance or a universal final-price guarantee.",
          "zh": "请为密钥分配最小权限并设置**每日积分上限**；默认 200，可填 0–100000 的整数，留空或 0 表示不限制。准入校验会累加今日已提交任务的实扣积分（`charged`，缺失时依次回退至 `price`、`estimate`），再加上所有未提交排队任务的 `estimate`，以及运行中任务的实时 `price` 或 `estimate`。跨零点遗留的未提交排队任务仍会占用预算；界面显示的是已占用额度，而不仅限于已结算扣费。上限只是安全护栏，不会增加 Google 余额，也不能替代所有场景下的最终扣费承诺。"
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Pace requests and waits",
          "zh": "合理控制请求与等待节奏"
        },
        "body": {
          "en": "REST and MCP share 60 HTTP requests per sliding minute per key and at most 8 in flight; the server allows 64 sockets total. Invalid-key anonymous requests share a 60/minute bucket; public health/schema bypass the authenticated limiter. Waits default to 30 seconds, at most 50, so prefer waiting over rapid polling; back off on 429. JSON-RPC batches count as one HTTP request toward the per-minute limit; each batch allows at most 10 messages. Larger batches return HTTP 400 with JSON-RPC error `-32600`.",
          "zh": "REST 与 MCP 共用单密钥每滑动分钟 60 次 HTTP 请求和最多 8 个并发进行中请求的配额；服务器总连接上限为 64 个 Socket。携带无效密钥的匿名请求共享每分钟 60 次的限流桶；公开的 health 与 schema 接口不受鉴权限流器限制。等待接口默认 30 秒、最长 50 秒，请优先使用长轮询等待而非高频轮询，遇到 429 时主动退避。JSON-RPC 批量请求在每分钟限额中计为 1 次 HTTP 请求，每批最多包含 10 条消息；超出则返回 HTTP 400 与 JSON-RPC 错误 `-32600`。"
        }
      },
      {
        "title": {
          "en": "Respect body and file limits",
          "zh": "遵守请求体与文件大小限制"
        },
        "body": {
          "en": "Ordinary REST JSON bodies are limited to 256 KiB; MCP bodies to 28 MiB including base64 overhead. Images are limited to 20 MiB and videos to 1 GiB; MCP base64 accepts images only, while videos use checked local paths and rights confirmation. Body inactivity times out after 30 seconds; the overall request-arrival deadline is 10 minutes. Keep files outside app-private/library folders for MCP path uploads and never share Google passwords, cookies or private profile paths.",
          "zh": "常规 REST JSON 请求体上限为 256 KiB；MCP 请求体上限为 28 MiB（含 base64 编码开销）。单张图片上限 20 MiB，单个视频上限 1 GiB；MCP 的 base64 仅支持图片，视频需使用通过安全校验的本地路径并确认版权。请求体传输静默超时为 30 秒，整条请求接收总时限为 10 分钟。通过 MCP 路径上传时，请将文件放在应用私有目录与素材库目录之外，且切勿泄露 Google 密码、Cookie 或私密配置文件路径。"
        }
      },
      {
        "title": {
          "en": "Avoid accidental paid retries",
          "zh": "避免误触发二次扣费重试"
        },
        "body": {
          "en": "Idempotency is per key across generation and follow-up operations: give each distinct intent a new identifier and retry the same intent with unchanged content and identifier. Cancellation does not undo Flow charges, and `uncertain:true` means inspect the existing job, not submit a new one. When Flow accepted a job and all results were saved, retry uses **Generate again…** and asks **Generate this job again?** before a new generation that may cost credits again; accepted jobs not fully saved only resume/download at 0 credit.",
          "zh": "幂等性按单个密钥生效，且跨生成与后续操作共享：请为每个新意图分配独立标识符，重试同一意图时保持内容与标识符完全不变。取消任务无法撤销 Flow 扣费，遇到 `uncertain:true` 时应先检查已有任务而非提交新任务。当任务已被 Flow 受理且全部输出均已保存时，界面重试会显示**重新生成…** 并弹出**确定重新生成此任务吗？** 确认框，再次生成可能重新扣减积分；而已受理但未完整保存的任务仅执行续传与下载，不消耗积分。"
        },
        "shot": "queue-confirm"
      },
      {
        "title": {
          "en": "Read the recent API log",
          "zh": "查看最近的 API 日志"
        },
        "body": {
          "en": "Return to **Settings** → **API & agent**, find **Recent calls** and use **Reload log** if needed; it also refreshes every 5 seconds while visible. Rows show time, key, REST/MCP, method/path template, status and elapsed milliseconds—not bodies, prompts, secrets or raw file paths. MCP records only known method/tool names; unknown names appear as `(other)`; tool calls returning `isError` receive an error mark (shown as ` · error` in English) and appear as errors even when HTTP returns 200, so inspect `isError` and the returned problem. Retention is 7 days or 5,000 rows, pruned when a row is inserted; the log list includes only the last 7 days; the controller fetches up to 200 latest rows and the UI displays up to 100.",
          "zh": "返回**设置** → **API 与 Agent**，找到**最近调用**，必要时点击**刷新日志**；页面可见时它也会每 5 秒自动刷新。日志行仅记录时间、密钥、REST/MCP、方法/路径模板、状态码与耗时（毫秒），不会记录请求体、提示词、密钥明文或原始文件路径。MCP 仅记录已知的方法/工具名，未知名称显示为 `(其他)`；返回 `isError` 的工具调用会附带错误标记（中文显示为 ` · 错误`）并按错误展示，即使 HTTP 返回 200 也是如此，因此务必检查 `isError` 与返回的错误详情。日志保留 7 天或 5,000 条记录，在写入新行时自动清理；列表仅展示最近 7 天，控制器最多拉取最新 200 条，界面最多展示 100 条。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Revoke compromised credentials",
          "zh": "吊销已泄露的密钥凭据"
        },
        "body": {
          "en": "Choose **Revoke** for a compromised key and confirm, then remove it from client config and clipboard history where applicable. The next request is rejected, but an already authorized request may finish and queued jobs remain. Inspect or cancel those jobs separately in the app; a new key does not inherit old job ownership.",
          "zh": "对疑似泄露的密钥点击**吊销**并确认，随后从客户端配置文件与剪贴板历史中彻底清除该密钥。吊销后会拒绝后续请求，但已通过鉴权的进行中请求仍可能执行完成，排队任务也会保留。请在应用内单独检查或取消这些任务；新建密钥不会继承旧密钥的任务归属权。"
        }
      }
    ],
    "success": {
      "en": "You can explain reserved credit, pace your client, and identify failed calls without exposing request content.",
      "zh": "你已掌握预留积分的计算方式、客户端请求节流方法，并能在不泄露请求内容的前提下识别失败调用。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the cap reached before settled spending reaches it?",
          "zh": "为什么已结算消耗还没到上限，却提示触及每日上限？"
        },
        "a": {
          "en": "Queued and running unsubmitted work reserves estimates or live prices, even if queued on an earlier day. Inspect existing jobs before submitting more.",
          "zh": "排队中与运行中尚未结算的任务会按预估或实时标价提前占用预算，哪怕这些任务是前一天排队的。提交新任务前请先检查现有任务。"
        }
      },
      {
        "q": {
          "en": "Does revocation cancel queued jobs?",
          "zh": "吊销密钥会自动取消队列中的任务吗？"
        },
        "a": {
          "en": "No. It blocks subsequent requests; cancel existing work separately in the app. Charges already incurred are not undone.",
          "zh": "不会。吊销仅拦截后续新请求，既有任务需在应用内单独取消。已产生的积分消耗不会退还。"
        }
      },
      {
        "q": {
          "en": "Why is an old log row still visible?",
          "zh": "为什么还能看到过期很久的旧日志行？"
        },
        "a": {
          "en": "Retention cleanup runs on insertion, not a background timer. Refreshing alone does not insert a row or guarantee immediate expiry.",
          "zh": "日志清理仅在插入新日志行时触发，而非依赖后台定时器。单纯刷新页面不会写入新行，因此不会立即清除过期记录。"
        }
      },
      {
        "q": {
          "en": "Does HTTP 200 always mean an MCP tool worked?",
          "zh": "HTTP 200 是否一定代表 MCP 工具执行成功？"
        },
        "a": {
          "en": "No. Check JSON-RPC error and tool isError/structuredContent. The API log marks failed tool calls as errors.",
          "zh": "不一定。请同时检查 JSON-RPC 的 `error` 以及工具返回的 `isError`/`structuredContent`。API 日志同样会将失败的工具调用标记为错误。"
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "rest-api"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  }
];
