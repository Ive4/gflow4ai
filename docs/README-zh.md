<div align="center">

<img src="assets/banner.en.jpg" alt="GFlow4AI — 面向 AI Agent 的 GFlow。可由 Agent 驱动的 Windows 创意工作室。" width="100%" />

# GFlow4AI

### 面向 AI Agent 的 GFlow。

GFlow4AI 是一款免费、开源的 Windows 应用，将你自己的 Google Flow 账号变成一个创意工作室——配备提示词输入框、持久化队列和本地素材库——并让 Claude、ChatGPT、Cursor 或任何 MCP / REST Agent 用它生成图片与视频。

[**官网**](https://gflow4ai.andrewbabo.com/zh) ·
[**功能**](https://gflow4ai.andrewbabo.com/zh/features) ·
[**下载**](https://gflow4ai.andrewbabo.com/zh/download) ·
[**使用指南**](https://gflow4ai.andrewbabo.com/zh/docs) ·
[**Agent 接入**](https://gflow4ai.andrewbabo.com/zh/agents) ·
[更新日志](../CHANGELOG.md) ·
[English](../README.md)

![license MIT](https://img.shields.io/badge/license-MIT-0C8054?style=flat-square)
![version 0.5.15 · public beta](https://img.shields.io/badge/version-0.5.15%20%C2%B7%20public%20beta-E0704F?style=flat-square)
![Windows 10 / 11 x64](https://img.shields.io/badge/Windows-10%20%2F%2011%20x64-1A50D7?style=flat-square)
[![CI](https://github.com/andrew-babo/gflow4ai/actions/workflows/ci.yml/badge.svg)](https://github.com/andrew-babo/gflow4ai/actions/workflows/ci.yml)
![MCP 26 tools](https://img.shields.io/badge/MCP-26%20tools-0C8054?style=flat-square)
![tests 700+](https://img.shields.io/badge/tests-700%2B-0C8054?style=flat-square)

</div>

> GFlow4AI 目前处于公测阶段。**独立于 Google：** 本应用并非 Google 官方产品，未获 Google 赞助或背书，也不提供 Flow 访问权限或积分。Google Flow、Veo 与 Gemini 均为 Google 产品。应用驱动的是*你自己*已登录的 Google 账号；遵守 Google 服务条款由你本人负责，Google 可能会对使用自动化的账号施加限制。

**0.5.15（2026 年 12 月 29 日）：** 安装程序与便携 ZIP 包（附 SHA-256 校验和）可在[下载页](https://gflow4ai.andrewbabo.com/zh/download)获取。

## 一次请求，从头到尾

<img src="assets/demo-create.en.gif" alt="GFlow4AI 的四张真实界面截图：编写视频提示词、队列、已完成轮次及后续操作、本地素材库" width="100%" />

你用自然语言描述画面——或由你的 Agent 描述。请求会进入重启后不丢失的持久化队列；空闲的配置文件接单后，GFlow4AI 通过该配置文件的真实 Chrome 在 Google Flow 中生成内容，并将成品图片或视频下载到你硬盘上的本地素材库中。

## 快速开始

1. **安装。** 在已安装 Google Chrome 的 Windows 10 / 11 x64 系统上，运行[下载页](https://gflow4ai.andrewbabo.com/zh/download)的安装程序。当前版本尚未代码签名，如出现 SmartScreen 提示请选择 **更多信息 → 仍要运行**，并核对页面上的 SHA-256 校验和。[分步指南](https://gflow4ai.andrewbabo.com/zh/docs/install)。
2. **添加配置文件。** 打开 **配置文件 → 添加配置文件**，填写名称并按需配置代理。一个配置文件 = 一个 Google 账号 = 一个独立的 Chrome。[添加配置文件](https://gflow4ai.andrewbabo.com/zh/docs/add-profile)。
3. **登录 Google。** 点击 **登录 Google**，在打开的普通 Chrome 窗口中完成登录，然后点击 **完成**。应用会检测登录状态并关闭 Chrome。[登录指南](https://gflow4ai.andrewbabo.com/zh/docs/sign-in-google)。
4. **开始创作。** 在 **工作室** 中输入提示词，选择图片或视频以及模型，然后发送。[生成视频](https://gflow4ai.andrewbabo.com/zh/docs/create-video)。
5. **连接你的 Agent（可选）。** 打开 **设置 → API 与 Agent**，开启服务器并创建 API 密钥（`fsk_…`，仅显示一次）。在设置页复制 **Streamable HTTP**（`/mcp`）或 **本地 `stdio`**（`mcp-stdio.mjs` / `gflow-mcp`）配置，或直接调用 REST 接口。[各 Agent 配置方式](https://gflow4ai.andrewbabo.com/zh/agents)。

```json
{
  "mcpServers": {
    "gflow4ai": {
      "type": "http",
      "url": "http://127.0.0.1:47831/mcp",
      "headers": { "Authorization": "Bearer fsk_…" }
    }
  }
}
```

或使用 **本地 `stdio`**（适合 Claude Desktop 等仅支持 stdio 的客户端；密钥请放在 `env` 中，勿写入 `args`；未安装 Node.js 的 Windows 电脑也可配合 `"ELECTRON_RUN_AS_NODE": "1"` 使用 `FlowStudio.exe` 运行）：

```json
{
  "mcpServers": {
    "flow-studio": {
      "command": "node",
      "args": ["<路径>/mcp-stdio.mjs"],
      "env": {
        "GFLOW_API_URL": "http://127.0.0.1:47831",
        "GFLOW_API_KEY": "fsk_…"
      }
    }
  }
}
```

```text
# 然后直接用自然语言对已连接的 Agent 说
检查 GFlow4AI 的状态，然后生成一段 3 秒 360p 的视频：雨天街道上漂浮的小纸船。等生成完成后告诉我文件保存在哪里。
```

## 整体协作方式

<img src="assets/how-it-fits.en.jpg" alt="你用自然语言向 Agent 提问；Agent 通过 MCP 或 REST 连接你电脑上的 GFlow4AI；GFlow4AI 通过你自己的 Flow 账号执行生成；成品保存在本地硬盘" width="100%" />

```text
  你 ──▶ 你的 Agent（Claude · ChatGPT · Cursor · Codex · n8n · 自定义脚本）
                 │   MCP（HTTP / stdio）· REST  自然语言下达指令
                 ▼
        ┌────────────────────────────┐   配置文件、队列、角色、素材库、
        │  Windows 电脑上的 GFlow4AI │   密钥与日志全部保存在本地硬盘
        └────────────────────────────┘
           │            │            │      一个配置文件 = 一个 Google 账号、
       配置文件 A   配置文件 B   配置文件 C 独立真实 Chrome 与独立代理
           └────────────┴────────────┘
                 ▼
            Google Flow  （使用对应账号的积分实际执行生成）
```

无需注册 GFlow4AI 账号，没有中转服务器，也没有遥测统计——应用对官网的唯一请求仅用于检查新版本。应用数据保存在 `%APPDATA%\Flow Studio`（目录名与 `FlowStudio.exe` 沿用旧名，避免破坏已有配置文件）。Google、你使用的代理服务商以及你的 Agent 提供商仍会按其规则处理你发送的内容。

## 核心能力

| | |
| --- | --- |
| **图片与视频** | 支持文生图、文生视频、首尾帧生视频、素材图生视频，使用你账号可用的 Flow 模型。2026 年 12 月已实测支持 Nano Banana 2 Lite / 2.1 / 3、Omni 1.2 Flash（3–15 秒，360p 或 720p）和 Veo 3.1 Lite。 |
| **后续编辑** | 将已有视频延长 4 秒、用提示词编辑视频、生成高清放大版本，或编辑电脑上的本地视频。 |
| **持久队列，告别手忙脚乱** | 批量提交提示词，在多个配置文件间轮转调度，支持暂停、取消、重试。Flow 已接收的任务绝不会重复提交——崩溃重启后应用仅读取状态并下载成品。 |
| **多账号隔离，统一工作区** | 每个配置文件都是拥有独立数据目录和可选代理（HTTP、HTTPS 或 SOCKS5）的真实 Chrome。代理失败时不会打开 Chrome，避免暴露真实 IP。 |
| **实时监控所有浏览器** | 实时浏览器墙一览所有运行中的配置文件；点开任意窗口即可在应用内直接点击、输入和滚动。 |
| **角色与音色** | 在本地管理角色肖像与音色设定；首次需要时应用会在各配置文件的 Flow 中自动重建角色。 |
| **积分保护** | 发送前估算费用，点击生成前再次读取 Flow 实时标价，支持单任务上限与每日上限。超出上限自动停止，消耗 0 积分。 |
| **去除 Gemini 水印** | 可选在本地电脑上自动去除下载成品中的可见 Gemini 水印，同时始终保留原始文件。 |
| **中英双语界面** | 完整界面与内置离线使用指南均提供简体中文与英文。对 Flow 页面的操作基于图标和布局而非文字，因此其他语言的 Google 账号同样适用。 |

[查看全部功能 →](https://gflow4ai.andrewbabo.com/zh/features)

## 让 Flow 干活，让 Chrome 休息

<img src="assets/chrome-rests.jpg" alt="一只沉睡在合上笔记本上的月亮吉祥物，旁边星星吉祥物正把胶片和照片送进文件夹" width="100%" />

登录二十个账号，不意味着要同时开着二十个浏览器。

- **登录后**：点击“完成”后，应用检查登录状态并保持 Chrome 关闭。
- **任务结束后**：配置文件的 Chrome 会在最后一个任务完成后 15 秒、或空闲 10 分钟后自动关闭（两项均可配置）；有新任务时自动重新打开。
- **Flow 渲染期间**：可选 *保持 Flow 打开*（默认）、*Chrome 轻度休眠* 或 *关闭 Chrome*。一旦 Flow 接收了受支持的视频任务，应用会关闭该配置文件的 Chrome，通过对应代理向 Flow 查询进度并下载成品。[查看支持的任务类型](https://gflow4ai.andrewbabo.com/zh/docs/chrome-off-waiting)。

## Agent 可以做什么

<img src="assets/demo-agent.en.gif" alt="设置 → API 与 Agent 的三张真实截图：启用 API 与创建密钥、各 Agent 配置方式、远程访问" width="100%" />

API 默认关闭，仅在手动启用后监听 `127.0.0.1`，每个 Agent 使用独立密钥。每个密钥只能访问自身创建的任务、成品和参考素材，可配置每日积分上限，并限制每分钟 60 次请求。所有来自浏览器网页的跨域请求均会被拒绝。

两种接入方式：提供 **26 个工具** 的 [MCP](https://gflow4ai.andrewbabo.com/zh/docs/mcp-setup)（支持 **Streamable HTTP** `/mcp` 与 **本地 `stdio` 桥接** `mcp-stdio.mjs` / `gflow-mcp`，通过 `GFLOW_API_URL` 和 `GFLOW_API_KEY` 配置），以及 `/v1` 下的 [REST](https://gflow4ai.andrewbabo.com/zh/docs/rest-api)（`/v1/openapi.json` 提供 OpenAPI 3.1 文档）。

权限逐级包含：`read`（查看状态、脱敏配置文件列表、模型、音色、任务与输出）→ `generate`（上传/复用参考、创建、重试、取消任务及管理自身输出与去水印）→ `characters`（创建、更新、删除与同步共享角色）。

| 需求 | MCP（26 个工具） | REST |
| --- | --- | --- |
| 查看状态、队列、积分与脱敏配置文件 | `flow_status` · `flow_list_profiles` | `GET /v1/status` · `GET /v1/profiles` |
| 列出模型及实测价格 | `flow_models` | `GET /v1/models` |
| 上传参考素材或复用已有图片输出 | `flow_upload_reference` · `flow_use_output_as_reference` | `POST /v1/references` · `POST /v1/outputs/{id}/reference` |
| 生成图片或视频 | `flow_generate` | `POST /v1/jobs` |
| 查询、列表、等待、重试或取消任务 | `flow_get_job` · `flow_list_jobs` · `flow_wait_job` · `flow_retry_job` · `flow_cancel_job` | `GET /v1/jobs` · `{id}` · `wait` · `POST retry` · `cancel` |
| 延长、编辑或高清放大视频 | `flow_extend_video` · `flow_edit_video` · `flow_upscale` | `POST /v1/outputs/{id}/extend` · `edit` · `upscale` |
| 管理素材库输出与去除 Gemini 水印 | `flow_list_outputs` · `flow_get_output` · `flow_favorite_output` · `flow_delete_output` · `flow_redownload_output` · `flow_clean_logo` | `GET/PATCH/DELETE /v1/outputs/{id}` · `content` · `redownload` · `clean-logo` |
| 管理角色与预设音色 | `flow_list_characters` · `flow_create_character` · `flow_update_character` · `flow_delete_character` · `flow_sync_characters` · `flow_list_voices` | `GET/POST/PATCH/DELETE /v1/characters` · `sync` · `GET /v1/voices` |

每次创建调用均携带 `request_id`（MCP）或 `Idempotency-Key`（REST）：使用相同键重试会直接返回原任务，不会重复扣除积分。

配置指南：[Claude Code](https://gflow4ai.andrewbabo.com/zh/agents/claude-code)、[Cursor](https://gflow4ai.andrewbabo.com/zh/agents/cursor)、[Codex](https://gflow4ai.andrewbabo.com/zh/agents/codex)、[GitHub Copilot](https://gflow4ai.andrewbabo.com/zh/agents/vscode-copilot)、[n8n](https://gflow4ai.andrewbabo.com/zh/agents/n8n)、[Gemini CLI](https://gflow4ai.andrewbabo.com/zh/agents/gemini-cli) 及[更多 Agent](https://gflow4ai.andrewbabo.com/zh/agents)。面向机器的文档：[llms.txt](https://gflow4ai.andrewbabo.com/llms.txt) 以及可在设置页直接下载的 Agent 指南。

## 云端 Agent 远程访问

Claude.ai、ChatGPT 等云端 Agent 无法直连 `127.0.0.1`。从 0.5.12 起，**设置 → API 与 Agent → 远程访问** 可通过应用自管启停的 Cloudflare Tunnel 暴露同一套 API——无需在电脑上开放本地端口。

| 模式 | 说明 |
| --- | --- |
| **关闭**（默认） | 仅允许本机程序连接。 |
| **Cloudflare 临时链接** | 无需 Cloudflare 账号即可获取临时 `https://….trycloudflare.com` 地址，每次开启都会变化。 |
| **自有域名** | 通过你的 Cloudflare Tunnel 令牌绑定固定地址。 |

- 仅当某个密钥开启 **允许远程使用** 时，才能用于远程调用。
- 云端 Agent 通过 **OAuth** 连接：将 `…/mcp` 地址粘贴到 Agent 中，并在授权页面输入一个允许远程使用的密钥。**已连接的应用** 列表可查看并随时断开任意连接。
- 远程调用不能读取本机文件路径；成品以有效期 1 小时的签名下载链接返回，活动日志会标记远程调用并脱敏记录 IP。
- 仅在电脑开机且应用处于运行状态时可用。

[远程访问](https://gflow4ai.andrewbabo.com/zh/docs/remote-access) · [自有域名](https://gflow4ai.andrewbabo.com/zh/docs/remote-domain) · [安全说明](https://gflow4ai.andrewbabo.com/zh/docs/remote-security)

## 界面截图

以下为使用标注示例数据的真实应用界面；代理地址、IP、邮箱、密钥与路径均已做模糊处理。

<table>
  <tr>
    <td width="50%"><img src="assets/shots/studio-home.en.webp" alt="工作室 — 上方为历史轮次，下方为提示词输入框。" width="100%" /></td>
    <td width="50%"><img src="assets/shots/composer-settings.en.webp" alt="模型与设置 — 模型、模式、画质、时长、比例与输出数量。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>工作室</b> — 上方为历史轮次，下方为提示词输入框。</td>
    <td align="center"><b>模型与设置</b> — 模型、画质、时长、比例、输出数量。</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/queue-list.en.webp" alt="队列 — 展示每个任务、当前阶段与所用配置文件。" width="100%" /></td>
    <td width="50%"><img src="assets/shots/library-grid.en.webp" alt="素材库 — 保存在本机硬盘上的所有成品。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>队列</b> — 展示每个任务、当前阶段与所用配置文件。</td>
    <td align="center"><b>素材库</b> — 保存在本机硬盘上的所有成品。</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/profiles-list.en.webp" alt="配置文件 — 每个账号的登录状态、Chrome 与代理状态。" width="100%" /></td>
    <td width="50%"><img src="assets/shots/browsers-wall.en.webp" alt="浏览器 — 同时实时预览所有运行中的配置文件。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>配置文件</b> — 每个账号的登录状态、Chrome 与代理状态。</td>
    <td align="center"><b>浏览器</b> — 同时实时预览所有运行中的配置文件。</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/viewer.en.webp" alt="实时画面 — 查看并直接操作单个配置文件的 Chrome。" width="100%" /></td>
    <td width="50%"><img src="assets/shots/characters-list.en.webp" alt="角色 — 保存在本机的肖像与音色设定。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>实时画面</b> — 查看并直接操作单个配置文件的 Chrome。</td>
    <td align="center"><b>角色</b> — 保存在本机的肖像与音色设定。</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/output-menu.en.webp" alt="后续操作 — 对已完成视频进行延长、编辑或高清放大。" width="100%" /></td>
    <td width="50%"><img src="assets/shots/settings-api-remote.en.webp" alt="远程访问 — Cloudflare 临时链接或自有域名。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>后续操作</b> — 对已完成视频进行延长、编辑或高清放大。</td>
    <td align="center"><b>远程访问</b> — 临时链接或自有域名。</td>
  </tr>
</table>

## 实测数据

| | 项目 | 测试条件 |
| --- | --- | --- |
| **43 / 43** | Windows 自检步骤全部通过 | 0.5.15 正式发布包在 Windows Server 2019 实测，总耗时 168 秒，含 3 段去水印视频测试（2026/12/29）。自行运行：`FlowStudio.exe --self-test=C:\report`。 |
| **913 → 64 MiB** | 视频渲染期间应用 + Chrome 内存占用 | 开启 *关闭 Chrome* 等待模式，于 Windows VPS 实测。 |
| **16 秒** | 最后一个任务结束后关闭 Chrome 耗时 | 真实 Flow 账号，0.5.14 版本，默认 15 秒等待设置（2026/12/29）。 |
| **约 9 秒** | 建立 Cloudflare 临时链接耗时 | 真实公网环境；随后通过该链接完成 OAuth、MCP 工具调用与签名下载。 |

2026/12/29 在测试账号上观测到的积分价格（Flow 自行定价且可能随时调整，因此应用每次发送前都会重新读取价格）：图片 0 积分；Omni 1.2 Flash 360p 每秒 1 积分、720p 每秒 3 积分；Veo 3.1 Lite（8 秒、720p）10 积分；延长 4 秒对 360p 源视频消耗 4 积分，对 720p 或 Veo 源视频消耗 12 积分。

## 限制、隐私与安全

- 生成消耗的是你自己的 Flow 账号积分与额度。GFlow4AI 不改变任何限制，也不是绕过 Google 政策的工具。
- 仅在电脑开机且应用打开时运行。定时调度由你的 Agent 负责。
- 应用通过 Flow 网页操作*你本人*的已登录会话，当 Google 改动网页结构时可能短暂失效（2026 年 12 月曾发生过，0.5.13 已跟进修复）。
- 角色按账号分别重建，不保证不同账号之间人脸或音色完全一致。
- 代理密码使用 Windows 原生加密机制（DPAPI）保护；若系统不支持加密，应用将拒绝保存密码。不伪造浏览器指纹，不使用魔改 Chromium——运行的是你系统已安装的真实 Chrome。
- 去除水印仅移除可见标志，Google 的不可见 AI 水印仍然保留；你仍需对生成媒体的标注与使用方式负责。

[隐私政策](https://gflow4ai.andrewbabo.com/zh/legal/privacy) · [免责声明](https://gflow4ai.andrewbabo.com/zh/legal/disclaimer) · [安全与数据](https://gflow4ai.andrewbabo.com/zh/docs/safety-and-data)

## 路线图

仅为规划意向，不做承诺，不设具体日期。

- 具备代码签名的 Windows 安装程序。
- 根据电脑可用内存动态限制同时打开的 Chrome 窗口数量。
- 在 Windows 应用内一键批准云端 Agent，无需手动粘贴密钥。

## 从源码构建

```bash
# 桌面应用（Windows / macOS）
cd desktop               # 需要 Node.js 22+ 和 bun（或 npm）
bun install              # 若仅运行测试，可设置 ELECTRON_SKIP_BINARY_DOWNLOAD=1
bun run typecheck
bun run test
bun run package:win      # Windows 文件夹 + ZIP 包（需要 zip 工具）
bun run package:mac      # macOS .app + ZIP 包（默认本机架构，可传 -- --arch=arm64|x64|universal）
bun run package:mac:dmg  # macOS .app + ZIP + DMG 安装镜像（需在 macOS 上运行）

# 官网与共享工作室界面（/studio 提供示例数据预览）
cd ..
bun install
bun run test
bun run dev
```

macOS 本地构建产物未经过 Apple 签名公证，若首次启动被 Gatekeeper 拦截，可先执行 `xattr -cr FlowStudio.app` 清除隔离属性再打开；内置 MCP `stdio` 桥接脚本位于 `FlowStudio.app/Contents/Resources/mcp-stdio.mjs`。

| 目录 | 说明 |
| --- | --- |
| `desktop/` | Electron 桌面应用：Chrome 会话、按配置文件隔离的代理转发器、队列、Flow 驱动、本地数据库、REST/MCP 服务器、远程隧道。拥有独立包配置与测试，详见 [`desktop/README.md`](../desktop/README.md)。 |
| `src/studio/` | 基于 React 编写的全部应用界面，桌面应用与 `/studio` 网页示例共用；纯业务规则在 `src/studio/domain/`，内置使用指南在 `src/studio/guide/`。 |
| `src/site/`、`src/routes/` | 官网（TanStack Start），支持英文与简体中文。 |

每次推送代码时，GitHub Actions 都会运行单元测试、类型检查与构建验证；每天还会自动审计依赖、扫描密钥泄漏并冒烟测试线上网站，出现失败会自动创建 Issue。

## 社区

缺陷反馈与功能建议：欢迎使用中文或英文[提交 Issue](https://github.com/andrew-babo/gflow4ai/issues/new/choose)。参与贡献：[CONTRIBUTING.md](../CONTRIBUTING.md) · [行为准则](../CODE_OF_CONDUCT.md)。私密报告安全问题：[SECURITY.md](../SECURITY.md)。

同作者项目：[Muse4AI](https://github.com/andrew-babo/muse4ai)。

## 许可证

[MIT](../LICENSE) © 2026 Andrew Babo。第三方声明：[NOTICE.md](../NOTICE.md)。“Google”、“Google Flow”、“Veo”、“Gemini”与“Chrome”均为 Google LLC 的商标；各 Agent 名称及徽标归其各自所有者所有，不代表任何背书关系。吉祥物与横幅为 AI 生成插画；界面截图为加载示例数据的真实应用画面——[素材来源](assets/README.md)。
