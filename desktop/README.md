# Flow Studio — Windows 桌面应用

在一台 Windows 电脑上管理多个 Google Flow 配置文件：每个配置文件对应**一个独立的真实 Chrome**（独立用户数据目录）与**独立代理**，可同时查看所有账号的实时画面，并支持打开、切换、关闭标签页。所有数据均保留在用户本机——无中转服务器，也无需 Flow Studio 账号。

## 使用说明

1. 解压 `FlowStudio-<version>-win-x64.zip`，运行 `FlowStudio.exe`（需已安装 Google Chrome）。
2. **添加配置文件**（或通过 *批量操作 → 从代理列表批量添加配置文件*），粘贴格式如 `host:port:user:pass`、`user:pass@host:port` 或 `socks5://…` 的代理。
3. 点击 **登录 Google** → 自 0.1.4 起默认打开**普通 Chrome**（不挂载应用控制通道，与手动打开 Chrome 相同；仍走独立代理并保持语言设定）。登录完成后点击 **完成，打开以开始工作**：应用会温和关闭普通 Chrome（促使 Chrome 落盘写入 Cookie），从磁盘读取登录状态，随后以受控模式重新打开 Flow 页面。之后直接点击 **打开 Chrome** 即可。可在 *设置 → Chrome → 登录 Google 方式* 中切换登录模式。
4. **浏览器**：实时浏览所有已打开的 Chrome 缩略画面；点击任一画面可放大查看、管理标签页或打开新网址。
5. **批量生成**（自 0.2.0 起）：每行一条提示词；选择图片 / 文生视频 / 首尾帧视频 / 素材视频、模型、比例与输出数量；选择执行配置文件及分配方式（*轮流分配* 或 *每个配置文件全部执行*）。应用会在发送前估算积分，并在点击生成前再次读取 Flow 实时标价，若超过单任务上限或每日上限（*设置 → 自动生成*）则自动停止。
6. **队列与素材库**：追踪每个任务进度，预览已下载的图片/视频，支持取消、重试、继续生成；一键打开输出目录（默认 `Documents\Flow Studio`，可在设置中更改）。
7. **在应用内收起 Chrome**（默认开启）：受控 Chrome 会打开在所有显示器范围之外，你可直接在放大画面中**实时查看并操控**（支持点击、拖拽、滚动、输入——包括中文输入法与粘贴；网页上传按钮会唤起应用自带的文件选择框）。当配置文件正在执行生成任务时，画面为只读模式。仅在使用右键菜单或 Chrome 原生弹窗时才需要点击 **移出 Chrome**；之后可点击 **收起至应用** 放回。*平铺窗口* 也会将所有受控 Chrome 移至屏幕可见区域。用于登录的普通 Chrome 始终正常显示（Google 登录需要无挂载的真实窗口）。
8. **工作室与历史记录**（自 0.3.0 起）：对话式提示词输入框、历史时间线、素材库、角色与音色。长历史记录（超过 400 个任务）支持向上滚动或点击“从本机加载更多”分批载入（自 0.4.1 起）。**试听音色**（0.4.1）：预设音色首次试听会经由配置文件网络下载 Flow 公开音频样本一次（0 积分，不打开 Chrome），之后直接本地播放；自定义音色试听其基础音色。
9. **时区与语言**（位于 *编辑配置文件* 中）：默认跟随代理 IP——Chrome 自动采用代理出口所在地区的时区与语言（例如美国 IP → 美国时区、美式英语）。也可固定指定或沿用本机/Chrome 设置。若在 Chrome 运行时修改，将于下次启动生效。
10. **轻量等待**（0.5.0，*设置 → 自动生成 → Flow 生成视频期间*）：**保持 Flow 打开**（默认，与此前一致）· **Chrome 轻度休眠**（Chrome 仅保留极轻量同源页面并自行轮询 Flow）· **关闭 Chrome**（Flow 接单后彻底关闭该配置文件的 Chrome，由应用通过对应代理经 HTTP/2 查询状态并下载成品）。VPS 实测：等待期间应用 + Chrome 内存由 913 MiB 降至 64 MiB。适用范围（0.5.3，经 3 个账号约 30 次真实任务验证）：文生视频支持 Omni、Veo Lite、Veo Fast 1–4 条及 Veo Quality 1 条；首尾帧支持 Omni 1–2 条及 Veo Lite/Fast 1 条；素材视频支持 Omni / Veo Lite / Veo Fast；编辑 Flow 已生成的视频；延长视频（仅在最后重新打开 Chrome 合成并导出整段场景）；其余类型仍保持 Flow 页面打开。设置页中的说明直接读取该白名单。多输出任务若 Flow 仅成功生成部分成品，应用会保存已成功部分并标注“k/N 条”。若 Flow 弹出图片使用权确认，应用不会自动同意，而是暂停该配置文件，由你打开 Chrome 手动确认后点击“继续运行”。一旦出现异常（被拒绝、断网、你手动打开了 Chrome），任务会切回该配置文件的 Flow 页面继续读取或下载——**绝不会第二次点击生成**。浏览器页面会分组显示“休眠中的 Chrome”。

数据目录：`%APPDATA%\Flow Studio\`（`flow-studio.db`、`profiles\<id>\`、`logs\`）。代理密码使用 Windows 系统密钥（DPAPI）加密；若本机无法加密，应用会拒绝保存密码。

## 架构

```text
renderer（src/studio，与网页预览版共享）
   │  StudioApi → preload bridge（固定通道）
main process ── IPC 校验来源 app://bundle + zod
   ├─ StudioService   配置文件、Chrome 状态、实时画面、设置、窗口收起/移出
   ├─ JobQueue        每个配置文件运行任务；空闲配置文件领取下一任务（优先积分多、久未使用的配置），
   │                  失败 → 冷却 2 分钟；15 分钟内 3 次失败 / 积分不足 / 退出登录 → 暂停配置文件
   ├─ FlowDriver      通过真实鼠标/键盘驱动 Flow 界面，从页面自身响应读取状态，
   │                  经配置文件代理转发器下载 Flow 签名链接（先 HTTP/1.1 后 HTTP/2，校验文件类型与 SHA-256）
   ├─ LightWatch      轻量等待：Flow 接单后，在 Chrome 休眠/关闭期间仅通过只读 RPC（HTTP/2 + 保留转发器）查询状态；
   │                  遇到任何异常即回退至 Flow 页面继续，绝不重新生成
   ├─ Store           node:sqlite，密码仅以加密形式保存
   ├─ Forwarder       127.0.0.1:<port> → 上游代理（http/https/socks5），失败即阻断（fail-closed）
   ├─ ChromeSession   chrome.exe --user-data-dir=<独立目录> --remote-debugging-pipe
   │                  标签页、截屏（隔离世界，不启用 Runtime.enable）、Cookie 名称 → 登录状态
   └─ PlainChrome     chrome.exe --user-data-dir=<独立目录>（无调试管道/端口）——仅用于手动登录；
                      应用跟踪 PID 以便感知关闭并温和退出；关闭后从磁盘 Cookie 文件读取登录状态
```

- 代理机制：打开 Chrome 前会通过该配置文件自身的转发器预检代理；代理不通则**不打开 Chrome**（防止暴露真实 IP）。运行中代理断开时所有请求均失败，绝不直连。
- 不开放 TCP 调试端口；不附加自动化标记；WebRTC 仅走代理，不泄露局域网 IP。
- 轻量化网络一致性，始终使用真实 Chrome（不魔改 Chromium，不伪造指纹）：在脚本运行前通过 CDP 为所有页面/iframe/worker 设置时区；通过 `Preferences` 设置网页语言，通过 `Local State` + `--lang` 设置 Chrome 显示语言。自 0.1.3 起按要求移除 `--host-resolver-rules` 以消除 Chrome 警告横幅；经由转发器的域名仍由代理端解析（SOCKS 使用 `socks5h`），但**不再全局锁定 Chrome DNS，无法保证阻断后台/预解析 DNS**。出口国家不符或无法解析时区时**不打开 Chrome**。
- 窗口尺寸仅在首次启动时设置，之后由 Chrome 自动记住各配置文件的窗口位置和大小。收起时窗口置于所有屏幕左侧之外（启动传 `--window-position`，若 Chrome 纠正回屏内则通过 CDP 移出）；禁用 `CalculateNativeWinOcclusion` 并启用 `--disable-backgrounding-occluded-windows` 确保页面持续渲染（VPS 实测 60+ FPS，实时画面与生成均正常）。关闭收起选项且已存位置在屏幕外时，应用会将窗口移回屏幕中央。
- Flow 已接收的任务绝不重复生成：故障或重启后仅查询进度与下载成品，避免重复扣费。同一 media ID 可能同时存在封面图（`/image/<id>`）与视频（`/video/<id>`）；应用按类型分别记录 URL，仅在获得视频 URL 或明确状态后才判定视频完成。
- Google 登录状态通过 Cookie 名称（`SID`/`__Secure-1PSID`）保守判断——仅显示“似乎已登录”，不保证 Flow 一定可用。Chrome 关闭后应用从配置文件的 `Cookies` 文件只读**名称与域名**（不读取值）；Windows 在 Chrome 运行时会锁文件，期间保持上次状态。
- **普通 Chrome（手动登录）**——借鉴 Youtube Content Clearer 做法：无调试管道/端口、无 CDP、无实时画面参数；仍保留 `--proxy-server` 经由转发器（启动前预检，失败阻断）、WebRTC 走代理、语言设定及按配置名设置的 `--window-name`。限制：不支持实时画面/标签列表/平铺窗口，且**时区为本机时区**（仅受控连接可覆盖时区）——应用会明确标示本机时间并在与代理 IP 时区不一致时给出提示。这并非反检测功能，没有任何测试证明 Google 更容易放行。温和关闭方式：Windows 使用 `taskkill /PID`（不加 `/F`，等同点击关闭按钮），其他平台使用 SIGINT（实测 SIGTERM 常在 Cookie 落盘前退出）。

## 开发与测试

```bash
cd desktop
bun install               # 仅运行测试时可加 ELECTRON_SKIP_BINARY_DOWNLOAD=1（也可用 npm install）
bun run test              # vitest：参数、CDP 管道、转发器阻断、数据库、服务、IPC、偏好、队列、下载、Flow 协议、打包
                          # 设置 FS_CHROME=<chrome> 可追加真实 Chromium 测试（时区/语言/worker/DNS、普通 Chrome 关闭存 Cookie）
bun run typecheck
bun run package:win       # Windows：out/ → release/FlowStudio-win32-x64 + ZIP（内置图标与元数据）
bun run package:mac       # macOS：out/ → release/FlowStudio-darwin-<arch>/FlowStudio.app + ZIP（支持 -- --arch=arm64|x64|universal）
bun run package:mac:dmg   # macOS：在 package:mac 基础上额外生成可拖拽安装的 DMG（需在 macOS 上运行）
```

macOS 本地构建产物未经过 Apple 公证，首次打开若被 Gatekeeper 拦截，可先在终端运行 `xattr -cr FlowStudio.app` 再启动；独立 MCP `stdio` 桥接脚本位于 `FlowStudio.app/Contents/Resources/mcp-stdio.mjs`。

真实 Windows 端到端自检（不触碰用户数据）：

```powershell
FlowStudio.exe --self-test=C:\fs\report
```

自检在临时数据目录运行，在 `127.0.0.1` 启动带鉴权的上游代理，拉起真实 Chrome，依次验证标签页/画面/会话/代理阻断/时区与语言/DNS/WebRTC/窗口关闭/删除配置文件、屏幕外收起持续渲染与移出收起、画面内直接操控（点击、中文输入、退格、Ctrl+A、滚动、经应用文件选择器上传且窗口保持收起）、素材库仅经 `fsmedia://` 提供访问、队列暂停/取消（不向 Flow 发送请求）、普通 Chrome（无调试标志、走代理、置顶窗口、关闭后磁盘保留 google.com Cookie、重新以受控模式打开并匹配代理时区），输出 `report.json` 与截图。退出码 0 表示全部通过。附加 `--self-test-proxy=<文件>`（每行一个代理，最多 20 个）可验证真实代理：页面 IP 等于预检 IP、时区与语言一致；读取后立即删除该文件，密码绝不写入报告。

自检同时覆盖：空工作室界面（3 条建议，点击仅填入提示词框）、临时库写入 1,000 条记录时打开工作室耗时 ≤ 500 ms（5 次中位数）并上滚加载更多 30 条、从 `fsmedia://` 抽取画面帧、本地待编辑视频（从文件头读取时长、版权确认勾选框）、角色保存与同步。自检窗口会附带防遮挡降帧参数，所有窗口指令均带超时，失败会明确报错而不会卡死。

`tools/` 仅供内部开发（VPS 测试机）使用，不打包进应用。`tools/ui-check/p4_ac.py` 使用 Playwright 在网页预览版（示例数据）上校验 P4 界面验收项。

## 第三方许可

Electron (MIT)、React (MIT)、lucide-react (ISC)、proxy-chain (Apache-2.0)、zod (MIT)、Google Sans Flex 字体（SIL OFL 1.1 — `src/renderer/fonts/OFL.txt`）；去水印引擎 `@pilio/gemini-watermark-remover` 1.0.48（MIT，包含 AllenK 的 FDnCNN 模型 — MIT、ONNX Runtime Web — MIT、mediabunny — MPL-2.0）。发布包内附 `THIRD_PARTY_NOTICES.txt`。

## API 与 Agent（0.4.0+）

设置 → **API 与 Agent**：开启本地服务器（默认关闭，仅监听 `http://127.0.0.1:47831`），创建 `fsk_…` 密钥（仅显示一次），在同页面可切换复制 **Streamable HTTP** 或 **本地 `stdio`** MCP 配置，也可下载完整 Agent 指南。REST 文档位于 `/v1/openapi.json`；MCP 提供 **26 个工具**（涵盖状态与脱敏配置文件列表、模型/音色、生成/等待/重试/取消任务、素材库输出查询/收藏/删除/复用为参考/重新下载/去除 Gemini 水印、以及角色的创建/更新/删除/同步）：
- **Streamable HTTP**：`http://127.0.0.1:47831/mcp`（Header `Authorization: Bearer fsk_…`）。
- **本地 `stdio` 桥接**：运行打包在 `FlowStudio.exe` 同级的 `mcp-stdio.mjs`（或 CLI `gflow-mcp`），通过环境变量 `GFLOW_API_URL` 与 `GFLOW_API_KEY` 认证；未安装 Node.js 的 Windows 电脑可设置 `ELECTRON_RUN_AS_NODE=1` 由 `FlowStudio.exe` 直接执行 `mcp-stdio.mjs`。
- 每个密钥只能访问自身创建的任务、参考素材和成品，支持每日积分上限与每分钟 60 次限流。

## 远程访问（0.5.12，docs/build-2.3）

设置 → **API 与 Agent** → **远程访问**：关闭（默认）· **Cloudflare 临时链接**（`*.trycloudflare.com`，无需账号，每次开启变更）· **自有域名**（Cloudflare Tunnel：粘贴令牌，Public Hostname 指向 `HTTP 127.0.0.1:47832`）。应用自动下载官方固定版本 `cloudflared` 2026.10.7 至 `%APPDATA%\Flow Studio\bin`，每次启动前校验 SHA-256，以隐藏子进程运行（不安装系统服务），令牌仅存于加密保险库并仅通过子进程环境变量传入。仅当公网地址返回本应用正确的实例 ID 时才显示“运行中”。
- 密钥需开启 **允许远程使用**；未开启的密钥在远程调用时返回 403 `remote_not_allowed`（本机仍可正常使用）。
- 云端 Agent（Claude.ai、ChatGPT 等）通过 OAuth 接入：粘贴 `…/mcp` 地址，在“GFlow4AI · 连接 Agent”页面输入允许远程使用的密钥即可按该密钥权限授权。“已连接的应用”可查看并逐个断开。
- 远程调用不接受 `file_path`；成品返回有效期 1 小时的签名 `downloadUrl`。审计日志标记“远程”并脱敏记录 IP。
- 测试：`tests/remote.test.ts`、`tests/tunnel.test.ts`；真实公网：`GFLOW_REAL_TUNNEL=1 npx vitest run tests/tunnel.real.test.ts`；Windows 端到端：`--self-test` 中的“remote access”步骤。
