import type { GuideArticle } from "../types";

/** Remote access (docs/build-2.3): cloud agents reach the Windows app through a Cloudflare tunnel. */
export const REMOTE: GuideArticle[] = [
  {
    slug: "remote-access",
    chapter: "agents",
    order: 6,
    title: { en: "Remote access for cloud agents", zh: "云端 Agent 远程访问" },
    summary: {
      en: "Let Claude.ai, ChatGPT, n8n cloud and other remote agents call the app through Cloudflare, without opening a port on your PC.",
      zh: "通过 Cloudflare 让 Claude.ai、ChatGPT、n8n 云端版及其他远程 Agent 调用本应用，无需在电脑上开放端口。",
    },
    before: [
      { en: "GFlow4AI running on Windows with Internet access; the web preview only simulates the screen.", zh: "GFlow4AI 已在可联网的 Windows 电脑上运行；网页预览仅模拟界面。" },
      { en: "The local API server turned on ([Connect an AI agent](/docs/connect-overview)).", zh: "本地 API 服务器已开启（参见[连接 AI Agent](/docs/connect-overview)）。" },
    ],
    steps: [
      {
        title: { en: "Know when you need it", zh: "了解何时需要远程访问" },
        body: {
          en: "Agents on this PC (Claude Desktop, Cursor, Claude Code, local n8n) keep using `http://127.0.0.1:47831` — no remote access needed.\n\nTurn on remote access when the agent runs somewhere else: Claude.ai or ChatGPT in the browser, hosted n8n, Make, Zapier, a VPS, or another computer. The app opens an outgoing connection to Cloudflare; nothing on your PC listens on the Internet and all work still runs here, with your Google accounts and credits.",
          zh: "运行在本机上的 Agent（Claude Desktop、Cursor、Claude Code、本地 n8n）继续使用 `http://127.0.0.1:47831` 即可，无需开启远程访问。\n\n当 Agent 运行在其他环境时（如浏览器中的 Claude.ai 或 ChatGPT、云端托管的 n8n、Make、Zapier、VPS 或另一台电脑），再开启远程访问。应用会主动向 Cloudflare 建立出站连接，本机不会对公网监听任何端口，所有任务仍在本机使用你的 Google 账号和积分执行。",
        },
      },
      {
        title: { en: "Turn on a connection", zh: "开启远程连接" },
        body: {
          en: "Open **Settings** → **API & agent** → **Remote access** and pick a mode:\n\n- **Cloudflare quick link**: no account, ready in about 10 seconds. The address is random (`*.trycloudflare.com`) and changes every time it restarts or the app reopens.\n- **Your own domain**: a fixed address such as `flow.yourdomain.com` through a free Cloudflare Tunnel — best for everyday use ([set it up](/docs/remote-domain)).\n\nThe first time, the app downloads the official `cloudflared` (about 55 MB) and checks its SHA-256 before running it. Wait for **Running · reachable remotely**: the app only shows it after its public address answered the app's own check.",
          zh: "打开**设置** → **API 与 Agent** → **远程访问**，选择一种连接模式：\n\n- **Cloudflare 临时链接**：无需账号，约 10 秒即可就绪。地址为随机域名（`*.trycloudflare.com`），每次重启隧道或重新打开应用时都会变化。\n- **自有域名**：通过免费的 Cloudflare Tunnel 绑定固定地址（例如 `flow.yourdomain.com`），最适合日常长期使用（参见[自有域名配置](/docs/remote-domain)）。\n\n首次启用时，应用会自动下载官方 `cloudflared`（约 55 MB）并在运行前校验其 SHA-256。请等待状态变为**运行中 · 可远程访问**：应用只有在确认公网地址正确响应自身的健康校验后才会显示此状态。",
        },
        tip: { en: "Copy the **MCP address** shown under the status — it ends in `/mcp`.", zh: "复制状态下方显示的 **MCP 地址**——该地址以 `/mcp` 结尾。" },
        shot: "settings-api-remote",
      },
      {
        title: { en: "Create a key with Remote use", zh: "创建允许远程使用的密钥" },
        body: {
          en: "Keys are local-only unless you allow them. Choose **Create key**, give it a name such as `Claude.ai`, keep only the permissions it needs, set a **Daily credits cap**, and tick **Remote use**. For an existing key, switch it on in the **Remote** column.\n\nA local-only key called through the remote address gets 403 `remote_not_allowed`; it keeps working on this PC.",
          zh: "默认情况下，密钥仅限本机使用。点击**创建密钥**，为其命名（例如 `Claude.ai`），仅保留必要权限，设置**每日积分上限**并勾选**允许远程使用**。对于已有密钥，可在**远程**列中单独开启。\n\n仅限本机的密钥如果通过远程地址调用，会收到 403 `remote_not_allowed`；它在本机上仍可正常使用。",
        },
        shot: "settings-api-key",
      },
      {
        title: { en: "Connect Claude.ai, ChatGPT and other OAuth apps", zh: "连接 Claude.ai、ChatGPT 及其他 OAuth 应用" },
        body: {
          en: "In the agent, add a custom connector (remote MCP server) and paste the **MCP address**. Leave client ID and secret empty — the app registers itself.\n\nYour browser opens **GFlow4AI · Connect agent**. Check the app name and where it returns, paste a key with **Remote use**, then choose **Allow**. The connection gets exactly that key's permissions and daily cap; only allow it when you started the connection yourself.",
          zh: "在目标 Agent 中添加自定义连接器（远程 MCP 服务器），粘贴 **MCP 地址**。Client ID 与 Client Secret 留空即可——应用支持自动动态注册。\n\n浏览器将打开 **GFlow4AI · 连接 Agent** 授权页面。请仔细核对应用名称与回调地址，粘贴已开启**允许远程使用**的密钥，然后点击**允许**。该连接将完全继承对应密钥的权限与每日积分上限；请仅在你本人发起连接时点击允许。",
        },
        warning: {
          en: "Never paste a key into a connect page someone sent you. The page always lives on your own remote address.",
          zh: "切勿向他人发来的连接页面粘贴密钥。合法的授权页始终位于你自己的远程地址下。",
        },
        code: { lang: "text", text: "https://flow.yourdomain.com/mcp", caption: { en: "MCP address to paste (yours is shown in the app)", zh: "需要粘贴的 MCP 地址（请以应用内实际显示的为准）" } },
      },
      {
        title: { en: "Connect agents that send a key", zh: "连接直接发送密钥的 Agent" },
        body: {
          en: "Claude Code, Cursor, Codex, hosted n8n, Make and scripts can send the key as a header instead of signing in. **Connect an agent** in the app has ready-to-copy versions; replace `fsk_…` with a key that has **Remote use**.",
          zh: "Claude Code、Cursor、Codex、云端 n8n、Make 及脚本可直接通过请求头携带密钥，而无需 OAuth 登录。应用内的**连接 Agent** 区域提供了可直接复制的命令与配置模板，请将 `fsk_…` 替换为已开启**允许远程使用**的密钥。",
        },
        code: { lang: "bash", text: 'claude mcp add --transport http gflow4ai https://flow.yourdomain.com/mcp --header "Authorization: Bearer fsk_…"', caption: { en: "Claude Code", zh: "Claude Code" } },
      },
      {
        title: { en: "Send files and get results remotely", zh: "远程上传文件与获取成品" },
        body: {
          en: "A remote agent cannot read paths on your PC, so `file_path` is refused with `remote_file_path`. Send reference images as `data_base64` (MCP) or upload them with `POST /v1/references` (REST).\n\nFinished outputs include `downloadUrl`: a signed link on your remote address that works for 1 hour without a header — handy for agents that only fetch URLs. It stops working at once when the key is revoked or loses **Remote use**; ask the job again for a fresh link.",
          zh: "远程 Agent 无法访问你电脑上的本地路径，因此传入 `file_path` 会被拒绝并返回 `remote_file_path`。请通过 `data_base64`（MCP）发送参考图，或通过 `POST /v1/references`（REST）上传。\n\n已完成的输出会附带 `downloadUrl`：这是一个指向你远程地址的签名链接，1 小时内无需请求头即可直接下载，适合仅支持抓取 URL 的 Agent。一旦对应密钥被吊销或关闭**允许远程使用**，该链接会立即失效；再次查询任务即可获取新的有效链接。",
        },
      },
      {
        title: { en: "Watch and disconnect", zh: "监控连接与断开授权" },
        body: {
          en: "**Connected apps** lists every app that signed in, with its key and last use; **Disconnect** stops it on its next call. Revoking the key or turning off its **Remote use** disconnects all its apps too.\n\n**Recent calls** marks remote calls with **remote** and a partly hidden IP. Turn the mode to **Off** when you no longer need access from outside.",
          zh: "**已连接的应用**会列出所有通过 OAuth 登录的应用及其所用密钥和最近使用时间；点击**断开连接**会在其下一次调用时拦截访问。吊销密钥或关闭其**允许远程使用**开关，也会同步断开该密钥下的所有已连接应用。\n\n**最近调用**会为远程请求标注**远程**标签与部分脱敏的 IP。不再需要外部访问时，请将远程访问模式切换回**关闭**。",
        },
        shot: "settings-api-apps",
      },
    ],
    success: {
      en: "Your cloud agent lists the 26 GFlow4AI tools and can create through this PC while the app is open.",
      zh: "你的云端 Agent 已列出 26 个 GFlow4AI 工具，并可在应用保持打开期间通过本机生成内容。",
    },
    troubleshoot: [
      {
        q: { en: "The status stays on Retrying or Could not start", zh: "状态一直停留在“正在重试”或“无法启动”" },
        a: {
          en: "Read the message under the status. Most often the network blocks outgoing port 7844 to Cloudflare (try another network), Cloudflare limited quick links (wait a few minutes or use your own domain), or the token was deleted in Cloudflare (paste it again). Then choose **Try again**.",
          zh: "请查看状态行下方的具体提示。常见原因包括：当前网络拦截了前往 Cloudflare 的出站 7844 端口（可切换网络测试）、Cloudflare 对临时链接触发了限流（稍等几分钟或改用自有域名），或 Token 已在 Cloudflare 后台被删除（重新粘贴有效 Token）。处理后点击**重试**。",
        },
      },
      {
        q: { en: "The agent worked yesterday and now cannot connect", zh: "昨天还能正常连接，今天连不上了" },
        a: {
          en: "A quick link gets a new address every time it restarts. Copy the new **MCP address** into the agent, or switch to your own domain for a fixed address. The app must also be open: when the PC sleeps or the app is closed, remote calls fail.",
          zh: "临时链接在每次重启后都会生成新的随机地址。请将新的 **MCP 地址**更新到 Agent，或改用自有域名获得固定地址。同时桌面端应用必须保持打开：电脑休眠或关闭应用后，远程调用都会失败。",
        },
      },
      {
        q: { en: "The connect page says the key cannot be used", zh: "授权页提示密钥无法使用" },
        a: {
          en: "The key must be active and have **Remote use** on. After 5 wrong tries the page closes; start the connection again from the agent.",
          zh: "所用密钥必须处于有效状态且已开启**允许远程使用**。连续输错 5 次后授权页会关闭，需从 Agent 端重新发起连接。",
        },
      },
      {
        q: { en: "Is this safe to leave on?", zh: "一直保持开启安全吗？" },
        a: {
          en: "Anyone who knows the address still needs a key with Remote use. Read [Remote access security](/docs/remote-security) for what is protected and what stays your responsibility.",
          zh: "即使他人知道了远程地址，也仍需持有开启“允许远程使用”的密钥才能调用。请参阅[远程访问安全说明](/docs/remote-security)，了解应用的防护范围以及你需要自行把控的安全事项。",
        },
      },
    ],
    related: ["remote-domain", "remote-security", "api-keys", "mcp-setup", "agent-limits"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
  {
    slug: "remote-domain",
    chapter: "agents",
    order: 7,
    title: { en: "Use your own domain with Cloudflare Tunnel", zh: "通过 Cloudflare Tunnel 使用自有域名" },
    summary: {
      en: "Give remote agents a fixed address such as flow.yourdomain.com with a free Cloudflare Tunnel that the app runs for you.",
      zh: "使用应用自动运行的免费 Cloudflare Tunnel，为远程 Agent 提供如 flow.yourdomain.com 这样的固定地址。",
    },
    before: [
      { en: "A free Cloudflare account with a domain added to it (its nameservers point to Cloudflare).", zh: "拥有免费 Cloudflare 账号并已托管一个域名（域名的 NS 记录已指向 Cloudflare）。" },
      { en: "Remote access understood ([Remote access for cloud agents](/docs/remote-access)).", zh: "已了解远程访问机制（参见[云端 Agent 远程访问](/docs/remote-access)）。" },
    ],
    steps: [
      {
        title: { en: "Create a tunnel in Cloudflare", zh: "在 Cloudflare 中创建隧道" },
        body: {
          en: "In the Cloudflare dashboard open **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel**, choose **Cloudflared** and name it, for example `gflow4ai`.\n\nOn the install page, copy the token (or the whole command that contains `--token`). You do not need to run that command or install anything — the app runs its own pinned `cloudflared`.",
          zh: "在 Cloudflare 控制台依次打开 **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel**，选择 **Cloudflared** 并填写名称（例如 `gflow4ai`）。\n\n在安装指引页复制 Token（或包含 `--token` 的整条命令）。你无需在电脑上手动运行该命令或安装任何组件——应用会自行运行经过版本锁定与校验的 `cloudflared`。",
        },
      },
      {
        title: { en: "Point a hostname at the app", zh: "将域名指向本机应用" },
        body: {
          en: "In the tunnel, add a **Public Hostname**: pick a subdomain (for example `flow`) on your domain, then set **Service** to type **HTTP** and URL `127.0.0.1:47832`.\n\n`47832` is the app's remote receiving port (shown under **Advanced**). If you changed it, use the number the app shows. Do not point it at the API port 47831.",
          zh: "在该隧道中添加一条 **Public Hostname**：在你的域名下选择一个子域（例如 `flow`），然后将 **Service** 类型设为 **HTTP**、URL 设为 `127.0.0.1:47832`。\n\n`47832` 是应用的远程接收端口（可在**高级**选项中查看）。若你修改过该端口，请填写应用当前显示的端口号。请勿将其指向本地 API 端口 47831。",
        },
        code: { lang: "text", text: "HTTP  127.0.0.1:47832", caption: { en: "Service of the Public Hostname", zh: "Public Hostname 的 Service 配置" } },
      },
      {
        title: { en: "Paste it into the app", zh: "粘贴到应用中并连接" },
        body: {
          en: "In **Settings** → **API & agent** → **Remote access**, choose **Your own domain**, type the hostname (for example `flow.yourdomain.com`), paste the token and choose **Save and connect**.\n\nThe token is stored encrypted by Windows on this PC only and is never shown again; the app shows only the first characters of the tunnel id.",
          zh: "在**设置** → **API 与 Agent** → **远程访问**中选择**自有域名**，输入完整主机名（例如 `flow.yourdomain.com`），粘贴 Token 后点击**保存并连接**。\n\nToken 仅经 Windows 加密后保存在本机，且不会再次明文显示；界面上仅展示隧道 ID 的前几位字符。",
        },
        shot: "settings-api-remote-named",
      },
      {
        title: { en: "Check it from outside", zh: "从外部网络验证连通性" },
        body: {
          en: "When the status shows **Running · reachable remotely**, open the health address from a phone on mobile data or any other machine. It answers without a key and shows the app version.",
          zh: "当状态变为**运行中 · 可远程访问**后，使用开启蜂窝数据的手机或其他电脑访问健康检查地址。该接口无需密钥即可响应，并返回当前应用版本号。",
        },
        code: { lang: "bash", text: "curl https://flow.yourdomain.com/v1/health" },
      },
      {
        title: { en: "Replace or remove the token", zh: "更换或移除 Token" },
        body: {
          en: "**Replace token** stores a new one (for example after you rotated it in Cloudflare). **Remove token** deletes it from this PC and turns remote access off. Deleting the tunnel in Cloudflare also stops it; the app then reports that the token is no longer valid.",
          zh: "点击**更换 Token** 可保存新的 Token（例如你在 Cloudflare 轮换密钥后）。点击**移除 Token** 会从本机删除它并关闭远程访问。在 Cloudflare 后台直接删除隧道同样会中断连接，此时应用会提示 Token 已失效。",
        },
      },
    ],
    success: {
      en: "Your agents keep one fixed MCP address, even after the app or PC restarts.",
      zh: "即使重启应用或电脑，你的 Agent 也能持续使用同一个固定的 MCP 地址。",
    },
    troubleshoot: [
      {
        q: { en: "The status says the public address does not answer as this app", zh: "状态提示公网地址未响应为本应用" },
        a: {
          en: "The tunnel runs, but the hostname points somewhere else. Check that the Public Hostname is exactly the one typed in the app and its Service is HTTP `127.0.0.1:<receiving port>`.",
          zh: "隧道本身已运行，但该域名指向了其他目标。请核对 Public Hostname 与应用中输入的主机名完全一致，且 Service 为 HTTP `127.0.0.1:<接收端口>`。",
        },
      },
      {
        q: { en: "Cloudflare shows error 1033", zh: "Cloudflare 显示 1033 错误" },
        a: {
          en: "No connector is online for that tunnel: the app is closed, remote access is off, or the PC has no Internet. Open the app and wait for the running status.",
          zh: "该隧道当前没有在线连接器：可能是应用未打开、远程访问已关闭或本机断网。请打开应用并等待状态变为运行中。",
        },
      },
      {
        q: { en: "Can I run the same token on two PCs?", zh: "可以在两台电脑上使用同一个 Token 吗？" },
        a: {
          en: "Do not. Cloudflare would spread calls between both PCs, and each has its own keys and jobs. Create one tunnel and hostname per PC.",
          zh: "不要这样做。Cloudflare 会在两台电脑之间分发请求，而每台电脑拥有各自独立的密钥与任务记录。请为每台电脑分别创建单独的隧道和主机名。",
        },
      },
    ],
    related: ["remote-access", "remote-security"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
  {
    slug: "remote-security",
    chapter: "agents",
    order: 8,
    advanced: true,
    title: { en: "Remote access security", zh: "远程访问安全说明" },
    summary: {
      en: "What the remote address protects, the limits it applies, and what stays your responsibility.",
      zh: "了解远程地址提供哪些保护、应用哪些限制，以及哪些安全责任仍需由你自行把控。",
    },
    before: [{ en: "Remote access set up ([Remote access for cloud agents](/docs/remote-access)).", zh: "已完成远程访问配置（参见[云端 Agent 远程访问](/docs/remote-access)）。" }],
    steps: [
      {
        title: { en: "What reaches your PC", zh: "哪些流量可以到达你的电脑" },
        body: {
          en: "- No inbound port: `cloudflared` dials out to Cloudflare and forwards to a separate listener on `127.0.0.1:47832`.\n- That listener answers only the current public hostname (others get 421) and refuses browser `Origin` on API routes (403).\n- Every API and MCP call needs a key with **Remote use** or an OAuth token made from one; only `/v1/health`, the OpenAPI file, OAuth metadata and the connect page are public.\n- HTTPS ends at Cloudflare, which carries the traffic to your PC; prompts and results pass through Cloudflare like any website behind it.",
          zh: "- 不开放入站端口：`cloudflared` 主动向 Cloudflare 发起出站连接，再将请求转发至本机独立的监听地址 `127.0.0.1:47832`。\n- 该监听端口仅响应当前的公网主机名（其他 Host 返回 421），并在 API 路由上拒绝携带浏览器 `Origin` 头的请求（返回 403）。\n- 所有 API 和 MCP 调用均需使用开启**允许远程使用**的密钥，或基于该密钥签发的 OAuth 令牌；仅 `/v1/health`、OpenAPI 文档、OAuth 元数据和授权连接页可公开访问。\n- HTTPS 在 Cloudflare 边缘节点终结，随后由 Cloudflare 加密隧道传输至本机；提示词与成品会像其他托管在 Cloudflare 后的网站一样经由 Cloudflare 传输。",
        },
        shot: "settings-api-remote",
      },
      {
        title: { en: "How OAuth sign-in is limited", zh: "OAuth 授权登录的安全限制" },
        body: {
          en: "- Apps register themselves (public clients, up to 200; https redirects, or http only back to this PC).\n- PKCE S256 is required; codes are single-use and expire in 5 minutes — reusing one revokes what it produced.\n- The connect page lasts 10 minutes and closes after 5 wrong keys; it only accepts its own form.\n- Access tokens last 1 hour; refresh tokens 30 days and rotate on every use. The app stores only SHA-256 hashes of keys, codes and tokens.\n- A connection never gets more than its key: same permissions, same daily cap, same jobs.",
          zh: "- 应用通过动态注册接入（公开客户端上限 200 个；回调地址仅允许 `https`，或仅指向本机的 `http`）。\n- 强制要求 PKCE S256；授权码仅限单次使用且 5 分钟过期——重复使用授权码会自动吊销其已签发的全部令牌。\n- 授权连接页有效期为 10 分钟，连续输错 5 次密钥即自动关闭，且仅接受自身表单提交。\n- 访问令牌（Access Token）有效期为 1 小时；刷新令牌（Refresh Token）有效期为 30 天且每次使用都会轮换。应用本地仅保存密钥、授权码与令牌的 SHA-256 哈希值。\n- OAuth 连接绝不会获得超出源密钥的权限：权限范围、每日上限和任务归属完全一致。",
        },
        shot: "settings-api-apps",
      },
      {
        title: { en: "Limits for remote callers", zh: "远程调用方的限制" },
        body: {
          en: "Remote calls share the key limits of [agent limits](/docs/agent-limits) (60 requests a minute, 8 at once per key). OAuth endpoints allow 60 requests a minute per IP. `file_path` is refused; files arrive as base64 or uploads. Result links are signed per key and expire after 1 hour.",
          zh: "远程调用与本地共用[Agent 限制](/docs/agent-limits)中的单密钥限额（每分钟 60 次请求、最多 8 个并发）。OAuth 端点按 IP 限制为每分钟 60 次请求。远程调用拒绝 `file_path`，文件必须通过 base64 或上传接口提交。成品下载链接按密钥签名，1 小时后自动过期。",
        },
      },
      {
        title: { en: "What you keep safe", zh: "需要由你自行守护的安全事项" },
        body: {
          en: "- Give each remote app its own key with the smallest permissions and a daily cap; revoke it if it leaks.\n- Quick-link addresses are random but public: treat them as shareable, never as a password.\n- Keep the tunnel token private; anyone with it can run a connector for your hostname. Rotate it in Cloudflare if exposed, then **Replace token**.\n- Turn remote access **Off** when you are not using it.",
          zh: "- 为每个远程应用分配独立密钥，授予最小权限并设置每日上限；一旦泄露立即吊销。\n- 临时链接地址虽为随机生成，但仍属公开地址：请将其视为可被知晓的网址，切勿当作密码依赖。\n- 妥善保管隧道 Token；任何持有该 Token 的人都可为你的主机名运行连接器。若不慎泄露，请在 Cloudflare 轮换后在应用中点击**更换 Token**。\n- 不使用时请将远程访问切换为**关闭**。",
        },
      },
    ],
    success: {
      en: "You know which parts are enforced by the app and which settings to keep tight.",
      zh: "你已清楚哪些安全措施由应用自动执行，以及哪些设置需要自己严格把控。",
    },
    troubleshoot: [
      {
        q: { en: "Can Cloudflare see my prompts?", zh: "Cloudflare 能看到我的提示词吗？" },
        a: {
          en: "Traffic is encrypted between the agent and Cloudflare and between Cloudflare and your PC, but Cloudflare terminates HTTPS in the middle, as for any site it serves. Do not send content you would not put through a Cloudflare-hosted website.",
          zh: "Agent 与 Cloudflare 之间、以及 Cloudflare 与你电脑之间的流量均已加密，但与所有接入 Cloudflare 的网站一样，Cloudflare 会在中间节点终结 HTTPS。请勿发送你不愿经由 Cloudflare 托管网站传输的敏感内容。",
        },
      },
      {
        q: { en: "Does turning it off stop running jobs?", zh: "关闭远程访问会中止正在运行的任务吗？" },
        a: {
          en: "No. Jobs already accepted keep running in the Queue; only new remote calls stop. Cancel jobs in the app if needed.",
          zh: "不会。已受理的任务仍会在队列中继续执行，仅会阻止新的远程调用。如需中止任务，请在应用内手动取消。",
        },
      },
    ],
    related: ["remote-access", "remote-domain", "agent-limits", "api-keys"],
    appScreen: "settings:api",
    updated: "2026-11-12",
  },
];
