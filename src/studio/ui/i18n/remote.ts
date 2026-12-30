import type { Pattern } from "./types";

/** Remote access (docs/build-2.3): domain labels, validation and tunnel messages from the main process. */
export const EXACT: Record<string, string> = {
  // states / modes
  "未开启": "Off",
  "等待开启 API 服务": "Waiting for the API server",
  "正在下载连接程序": "Downloading the connector",
  "正在建立连接": "Opening the connection",
  "正在验证公网地址": "Checking the public address",
  "运行中 · 可远程访问": "Running · reachable remotely",
  "正在重试": "Retrying",
  "无法启动": "Could not start",
  "关闭": "Off",
  "Cloudflare 临时链接": "Cloudflare quick link",
  "自定义域名": "Your own domain",
  "仅本机上的应用可以调用 API。": "Only apps on this computer can call the API.",
  "无需账号。每次开启都会生成随机 *.trycloudflare.com 地址 — 适合快速试用。": "No account needed. A random *.trycloudflare.com address that changes every time you turn it on — good for a quick try.",
  "通过 Cloudflare Tunnel 使用你自己的固定域名（免费，需要 Cloudflare 账号）。适合长期日常使用。": "A fixed address on your own domain through Cloudflare Tunnel (free, needs a Cloudflare account). Best for everyday use.",
  // tunnel messages
  "此电脑暂不支持 Cloudflare 连接": "This computer does not support the Cloudflare connection",
  "无法下载连接程序（cloudflared）— 请检查网络后点击重试": "Could not download the connector (cloudflared) — check the network, then click Try again",
  "连接程序文件校验失败 — 已删除且未运行。请点击重试重新下载": "The connector file did not match its checksum — deleted, not run. Click Try again to download it again",
  "无法连接到 Cloudflare — 网络可能拦截了出站连接（端口 7844）": "Could not reach Cloudflare — the network may block outgoing connections (port 7844)",
  "Cloudflare 暂时拒绝创建临时链接（触发限流）— 请几分钟后重试或改用自定义域名": "Cloudflare is temporarily refusing quick links (rate limit) — try again in a few minutes or use your own domain",
  "隧道令牌无效或已在 Cloudflare 中删除 — 请重新粘贴令牌": "The tunnel token is wrong or was deleted in Cloudflare — paste the token again",
  "隧道已运行，但公网地址未返回本应用响应 — 请检查 Public Hostname 是否指向 http://127.0.0.1:<接收端口>": "The tunnel is running but the public address does not answer as this app — check that the Public Hostname points to http://127.0.0.1:<receiving port>",
  "连接连续中断 5 次 — 请点击重试": "The connection stopped 5 times in a row — click Try again",
  "请完整输入自定义域名和隧道令牌": "Enter both the domain and the token for your own domain",
  "与 Cloudflare 的连接已断开，正在重连": "Lost the connection to Cloudflare, reconnecting",
  "远程接收端口已被占用 — 请选择其他端口": "The remote receiving port is busy — choose another port",
  "请先开启 API 服务，远程连接将自动启动": "Turn on the API server first; the remote connection then starts by itself",
  "此电脑未启用 Windows 加密，无法保存令牌": "Windows encryption is not available on this computer, so the token cannot be stored",
  // validation & guard
  "请输入公网域名（例如 flow.example.com）": "Enter the public domain (e.g. flow.example.com)",
  "请仅输入域名，不要包含端口或路径": "Enter only the domain, without a port or path",
  "域名过长": "The domain is too long",
  "请输入域名，而不是 IP 地址": "A domain is needed, not an IP address",
  "域名无效": "Invalid domain",
  "trycloudflare.com 地址属于临时链接 — 请选择 Cloudflare 临时链接模式": "trycloudflare.com addresses are quick links — choose Cloudflare quick link instead",
  "请粘贴来自 Cloudflare 的隧道令牌": "Paste the tunnel token from Cloudflare",
  "这不是有效的 Cloudflare 隧道令牌": "This is not a Cloudflare tunnel token",
  "远程接收端口必须与 API 端口不同": "The remote receiving port must differ from the API port",
  "API 端口必须与远程接收端口不同": "The API port must differ from the remote receiving port",
  "远程连接尚未就绪": "Remote connection is not ready yet",
  "应用尚未获得公网地址 — 请几秒后重试。": "The app does not have a public address yet — try again in a few seconds.",
  "API 不接受包含 Origin 请求头的请求；请从服务器或 Agent 应用调用。": "The API does not accept requests with an Origin header; call it from a server or agent app.",
  "模式无效": "Invalid mode",
  "未找到已连接的应用": "Connected app not found",
  "密钥已吊销": "The key is revoked",
  "Agent 应用": "Agent app",
  // OAuth scope wording on the consent page (shown in Settings too)
  "查看状态、模型、任务，以及下载此连接创建的结果": "View status, models, jobs and download this connection's results",
};

export const PATTERNS: Pattern[] = [
  [/^远程接收端口已被占用 — 请选择其他端口 \((\d+)\)$/, (p) => `The remote receiving port is busy — choose another port (${p})`],
  [/^连接连续中断 5 次 — 请点击重试 \((.+)\)$/, (why) => `The connection stopped 5 times in a row — click Try again (${EXACT[why] ?? why})`],
  [/^隧道已运行，但公网地址未返回本应用响应 — 请检查 Public Hostname 是否指向 http:\/\/127\.0\.0\.1:(\d+)$/, (p) => `The tunnel is running but the public address does not answer as this app — check that the Public Hostname points to http://127.0.0.1:${p}`],
  [/^请通过 https:\/\/(.+) 调用。$/, (h) => `Use https://${h}.`],
];
