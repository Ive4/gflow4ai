/**
 * Remote access rules (docs/build-2.3/spec.md, AC-RMT-*, AC-OAU-*): pure and browser-safe, shared by the
 * Settings screen, the web demo and the Windows main process. The tunnel, the ingress listener and the OAuth
 * server live in desktop/src/main/api.
 */
import { API_PORT_MAX, API_PORT_MIN, checkPort, type ApiScope } from "./apiRules";

export type RemoteMode = "off" | "quick" | "named";
export const REMOTE_MODES: readonly RemoteMode[] = ["off", "quick", "named"];
export type RemoteState = "off" | "waiting_api" | "downloading" | "starting" | "verifying" | "online" | "retrying" | "error";

/** AC-RMT-15 — the ingress listener the tunnel forwards to (never the local API port). */
export const REMOTE_PORT_DEFAULT = 47832;
/** AC-RMT-09 */
export const REMOTE_LINK_TTL_SEC = 3600;
/** AC-RMT-04/05 */
export const TUNNEL_ONLINE_TIMEOUT_MS = 90_000;
export const TUNNEL_HEALTH_EVERY_MS = 60_000;
export const TUNNEL_FAILS_BEFORE_RESTART = 3;
export const TUNNEL_RESTART_DELAYS_SEC = [2, 5, 15, 30, 60] as const;
export const TUNNEL_STABLE_MS = 5 * 60_000;
export const TUNNEL_STOP_TIMEOUT_MS = 3_000;
export const TUNNEL_DOWNLOAD_TIMEOUT_MS = 5 * 60_000;

/** AC-OAU-03/04/05 */
export const OAUTH_ACCESS_TTL_SEC = 3600;
export const OAUTH_REFRESH_TTL_SEC = 30 * 86_400;
export const OAUTH_REFRESH_GRACE_SEC = 60;
export const OAUTH_CODE_TTL_SEC = 300;
export const OAUTH_CONSENT_TTL_SEC = 600;
export const OAUTH_CONSENT_TRIES = 5;
export const OAUTH_CLIENTS_MAX = 200;
export const OAUTH_CLIENT_STALE_MS = 24 * 60 * 60_000;
export const OAUTH_REDIRECTS_MAX = 5;
export const OAUTH_REDIRECT_MAX_LEN = 512;
export const OAUTH_CLIENT_NAME_MAX = 60;

/** What Settings shows about remote access (no token, no secret ever). */
export interface RemoteView {
  mode: RemoteMode;
  state: RemoteState;
  /** 0…1 while the tunnel program downloads. */
  progress: number | null;
  /** Public base address once known (`https://…`), without a trailing slash. */
  url: string | null;
  /** Why it is retrying / stopped (Simplified Chinese source text). */
  error: string | null;
  attempt: number;
  since: number | null;
  /** Named mode: the hostname the user entered. */
  hostname: string | null;
  /** Named mode: a token is stored in the vault. */
  hasToken: boolean;
  /** First 8 characters of the stored token's tunnel id, to recognise it. */
  tokenHint: string | null;
  /** Ingress listener port. */
  port: number;
  /** The OS vault can store a token (named mode needs it). */
  vaultAvailable: boolean;
  /** Pinned tunnel program version. */
  tunnelVersion: string;
  /** Web preview: nothing runs; the screen only shows how it behaves. */
  simulated?: boolean | undefined;
}

/** A connected OAuth app as Settings lists it. */
export interface OAuthGrantView {
  id: string;
  clientName: string;
  /** Host the browser returns to after approval (`claude.ai`). */
  redirectHost: string;
  keyId: string;
  keyName: string;
  scopes: ApiScope[];
  createdAt: number;
  lastUsedAt: number | null;
  /** When the connection needs approving again if unused. */
  expiresAt: number;
}

export interface RemoteInput {
  mode: RemoteMode;
  hostname?: string | null | undefined;
  /** New token to store (named); omitted = keep the stored one. */
  token?: string | undefined;
  /** Remove the stored token. */
  clearToken?: boolean | undefined;
  port?: number | undefined;
}

export const REMOTE_STATE_LABEL: Record<RemoteState, string> = {
  off: "未开启",
  waiting_api: "等待开启 API 服务",
  downloading: "正在下载连接程序",
  starting: "正在建立连接",
  verifying: "正在验证公网地址",
  online: "运行中 · 可远程访问",
  retrying: "正在重试",
  error: "无法启动",
};

export const REMOTE_MODE_LABEL: Record<RemoteMode, string> = {
  off: "关闭",
  quick: "Cloudflare 临时链接",
  named: "自定义域名",
};

export const REMOTE_MODE_HINT: Record<RemoteMode, string> = {
  off: "仅本机上的应用可以调用 API。",
  quick: "无需账号。每次开启都会生成随机 *.trycloudflare.com 地址 — 适合快速试用。",
  named: "通过 Cloudflare Tunnel 使用你自己的固定域名（免费，需要 Cloudflare 账号）。适合长期日常使用。",
};

/** User-facing tunnel messages (AC-RMT-14); the dictionary in ui/i18n/remote carries the English. */
export const TUNNEL_MSG = {
  unsupported: "此电脑暂不支持 Cloudflare 连接",
  download: "无法下载连接程序（cloudflared）— 请检查网络后点击重试",
  hashMismatch: "连接程序文件校验失败 — 已删除且未运行。请点击重试重新下载",
  noEdge: "无法连接到 Cloudflare — 网络可能拦截了出站连接（端口 7844）",
  quickRefused: "Cloudflare 暂时拒绝创建临时链接（触发限流）— 请几分钟后重试或改用自定义域名",
  badToken: "隧道令牌无效或已在 Cloudflare 中删除 — 请重新粘贴令牌",
  verify: "隧道已运行，但公网地址未返回本应用响应 — 请检查 Public Hostname 是否指向 http://127.0.0.1:<接收端口>",
  gaveUp: "连接连续中断 5 次 — 请点击重试",
  missingNamed: "请完整输入自定义域名和隧道令牌",
  lost: "与 Cloudflare 的连接已断开，正在重连",
  portBusy: "远程接收端口已被占用 — 请选择其他端口",
  apiOff: "请先开启 API 服务，远程连接将自动启动",
  vault: "此电脑未启用 Windows 加密，无法保存令牌",
} as const;

// ───────────── validation ─────────────

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/** AC-RMT-15 — a public hostname: lowercase FQDN, no IP, scheme, port or path. Accepts a pasted URL. */
export function validateHostname(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  let s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!s) return { ok: false, error: "请输入公网域名（例如 flow.example.com）" };
  s = s.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (/[/:?#@\s]/.test(s)) return { ok: false, error: "请仅输入域名，不要包含端口或路径" };
  if (s.length > 253) return { ok: false, error: "域名过长" };
  if (/^\d+(\.\d+){3}$/.test(s) || s.includes("[")) return { ok: false, error: "请输入域名，而不是 IP 地址" };
  const labels = s.split(".");
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l)) || /^\d+$/.test(labels[labels.length - 1]!)) return { ok: false, error: "域名无效" };
  if (s.endsWith(".trycloudflare.com")) return { ok: false, error: "trycloudflare.com 地址属于临时链接 — 请选择 Cloudflare 临时链接模式" };
  return { ok: true, value: s };
}

function b64decode(s: string): string | null {
  try {
    const norm = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(norm + "=".repeat((4 - (norm.length % 4)) % 4));
    return bin;
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * AC-RMT-15 — a Cloudflare connector token is base64 JSON `{a: account tag, t: tunnel id, s: secret}`.
 * Also accepts the whole `cloudflared … --token <token>` command people copy from the dashboard.
 */
export function parseTunnelToken(raw: unknown): { ok: true; token: string; tunnelId: string } | { ok: false; error: string } {
  let s = typeof raw === "string" ? raw.trim() : "";
  const m = /--token\s+(\S+)/.exec(s);
  if (m) s = m[1]!;
  s = s.replace(/^["']|["']$/g, "");
  if (!s) return { ok: false, error: "请粘贴来自 Cloudflare 的隧道令牌" };
  if (s.length > 4096 || !/^[A-Za-z0-9+/=_-]+$/.test(s)) return { ok: false, error: "这不是有效的 Cloudflare 隧道令牌" };
  const json = b64decode(s);
  let o: unknown = null;
  try {
    o = json ? JSON.parse(json) : null;
  } catch {
    o = null;
  }
  const r = o as { a?: unknown; t?: unknown; s?: unknown } | null;
  if (!r || typeof r.a !== "string" || typeof r.t !== "string" || typeof r.s !== "string" || !UUID.test(r.t) || !r.a || !r.s) return { ok: false, error: "这不是有效的 Cloudflare 隧道令牌" };
  return { ok: true, token: s, tunnelId: r.t.toLowerCase() };
}

export function checkRemotePort(port: unknown, apiPort: number): string | null {
  const bad = checkPort(port);
  if (bad) return bad;
  if (port === apiPort) return "远程接收端口必须与 API 端口不同";
  return null;
}

export { API_PORT_MIN as REMOTE_PORT_MIN, API_PORT_MAX as REMOTE_PORT_MAX };

// ───────────── request guard (ingress listener) ─────────────

export interface RemoteGuardResult {
  status: 403 | 421 | 503;
  code: "origin_forbidden" | "host_mismatch" | "remote_offline";
  title: string;
  detail: string;
}

/**
 * AC-RMT-06/11 — the ingress listener answers only the current public hostname. API routes refuse any Origin;
 * OAuth routes accept CORS callers, and the consent form only its own origin (checked by the OAuth handler).
 */
export function guardRemote(headers: { host?: string | undefined; origin?: string | undefined }, hostname: string | null, route: "api" | "oauth"): RemoteGuardResult | null {
  if (!hostname) return { status: 503, code: "remote_offline", title: "远程连接尚未就绪", detail: "应用尚未获得公网地址 — 请几秒后重试。" };
  const host = (headers.host ?? "").trim().toLowerCase().replace(/:443$/, "");
  if (host !== hostname) return { status: 421, code: "host_mismatch", title: "服务器地址错误", detail: `请通过 https://${hostname} 调用。` };
  if (route === "api" && headers.origin !== undefined) return { status: 403, code: "origin_forbidden", title: "不接受来自网页的请求", detail: "API 不接受包含 Origin 请求头的请求；请从服务器或 Agent 应用调用。" };
  return null;
}

/** Paths the ingress listener sends to the OAuth server (AC-OAU-01). */
export function isOAuthPath(pathname: string): boolean {
  return pathname.startsWith("/oauth/") || pathname.startsWith("/.well-known/oauth-") || pathname === "/.well-known/openid-configuration";
}

// ───────────── display helpers ─────────────

/** AC-RMT-10 — `203.0.•••.•5` / `2001:db8:•••`. */
export function maskIp(raw: string | null | undefined): string | null {
  const ip = (raw ?? "").trim().replace(/^::ffff:/, "");
  if (!ip) return null;
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.•••.•${v4[4]!.slice(-1)}`;
  if (ip.includes(":")) return `${ip.split(":").slice(0, 2).join(":")}:•••`;
  return null;
}

export const remoteMcpUrl = (base: string) => `${base}/mcp`;

/** Ready-to-paste setups for agents that send a bearer key over the public address. */
export function remoteClientSnippets(base: string, key = "fsk_…") {
  const mcp = remoteMcpUrl(base);
  return {
    mcpUrl: mcp,
    claudeCode: `claude mcp add --transport http gflow4ai ${mcp} --header "Authorization: Bearer ${key}"`,
    json: JSON.stringify({ mcpServers: { gflow4ai: { url: mcp, headers: { Authorization: `Bearer ${key}` } } } }, null, 2),
    codex: `[mcp_servers.gflow4ai]\nurl = "${mcp}"\nhttp_headers = { Authorization = "Bearer ${key}" }`,
    curl: `curl -s ${base}/v1/status -H "Authorization: Bearer ${key}"`,
  };
}

// ───────────── OAuth pure rules ─────────────

const LOOPBACK_REDIRECT = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** AC-OAU-03 — https anywhere, or http only back to this machine (desktop agents); never a fragment. */
export function validRedirectUri(uri: unknown): boolean {
  if (typeof uri !== "string" || !uri || uri.length > OAUTH_REDIRECT_MAX_LEN || /[\s<>"]/.test(uri)) return false;
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  if (u.hash || u.username || u.password) return false;
  if (u.protocol === "https:") return !!u.hostname;
  return u.protocol === "http:" && LOOPBACK_REDIRECT.has(u.hostname);
}

export function redirectHost(uri: string): string {
  try {
    return new URL(uri).host;
  } catch {
    return "?";
  }
}

/** One line, no markup, bounded (client-chosen text shown on the consent page and in Settings). */
export function cleanClientName(raw: unknown): string {
  const s = (typeof raw === "string" ? raw : "").replace(/[\u0000-\u001f\u007f<>"'`]/g, " ").replace(/\s+/g, " ").trim();
  return s.slice(0, OAUTH_CLIENT_NAME_MAX) || "Agent 应用";
}

/** AC-OAU-05 — key scopes ∩ requested; nothing requested = the key's scopes; unknown scopes grant nothing. */
export function grantScopes(requested: string | null | undefined, keyScopes: readonly ApiScope[]): ApiScope[] {
  const known = new Set<string>(["read", "generate", "characters"]);
  const want = new Set((requested ?? "").split(/[\s,]+/).filter((x) => known.has(x)));
  // Clients often ask for scopes of their own (openid, mcp…): only scopes this app knows narrow the grant.
  if (!want.size) return [...keyScopes];
  return keyScopes.filter((s) => want.has(s));
}

/** AC-OAU-07 — the resource indicator, when sent, names this MCP endpoint or the server itself. */
export function resourceAllowed(resource: string | null | undefined, base: string): boolean {
  if (resource === undefined || resource === null || resource === "") return true;
  const r = resource.replace(/\/+$/, "");
  return r === base || r === remoteMcpUrl(base);
}
