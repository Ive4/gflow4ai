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
  /** Why it is retrying / stopped (Vietnamese source text). */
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
  off: "Đang tắt",
  waiting_api: "Chờ bật máy chủ API",
  downloading: "Đang tải chương trình kết nối",
  starting: "Đang mở đường kết nối",
  verifying: "Đang kiểm tra địa chỉ công khai",
  online: "Đang chạy · truy cập được từ xa",
  retrying: "Đang thử lại",
  error: "Chưa chạy được",
};

export const REMOTE_MODE_LABEL: Record<RemoteMode, string> = {
  off: "Tắt",
  quick: "Đường tạm Cloudflare",
  named: "Tên miền riêng",
};

export const REMOTE_MODE_HINT: Record<RemoteMode, string> = {
  off: "Chỉ ứng dụng trên máy này gọi được API.",
  quick: "Không cần tài khoản. Địa chỉ ngẫu nhiên *.trycloudflare.com, đổi mỗi lần bật — hợp để thử nhanh.",
  named: "Địa chỉ cố định trên tên miền của anh qua Cloudflare Tunnel (miễn phí, cần tài khoản Cloudflare). Hợp để dùng lâu dài.",
};

/** User-facing tunnel messages (AC-RMT-14); the dictionary in ui/i18n/remote carries the English. */
export const TUNNEL_MSG = {
  unsupported: "Máy này chưa hỗ trợ đường kết nối Cloudflare",
  download: "Không tải được chương trình kết nối (cloudflared) — kiểm tra mạng rồi bấm Thử lại",
  hashMismatch: "Tệp chương trình kết nối không khớp mã kiểm tra — đã xoá, không chạy. Bấm Thử lại để tải lại",
  noEdge: "Không nối được tới Cloudflare — mạng có thể chặn kết nối ra ngoài (cổng 7844)",
  quickRefused: "Cloudflare tạm từ chối tạo đường tạm (giới hạn) — thử lại sau ít phút hoặc dùng tên miền riêng",
  badToken: "Token đường hầm không đúng hoặc đã bị xoá trong Cloudflare — dán lại token",
  verify: "Đường hầm đã chạy nhưng địa chỉ công khai chưa trả lời đúng app — kiểm tra Public Hostname trỏ về http://127.0.0.1:<cổng nhận>",
  gaveUp: "Đường kết nối dừng 5 lần liên tiếp — bấm Thử lại",
  missingNamed: "Chưa nhập đủ tên miền và token cho tên miền riêng",
  lost: "Mất kết nối tới Cloudflare, đang nối lại",
  portBusy: "Cổng nhận từ xa đang bận — chọn cổng khác",
  apiOff: "Bật máy chủ API trước, đường kết nối từ xa sẽ tự chạy",
  vault: "Máy này chưa bật mã hoá của Windows nên không lưu được token",
} as const;

// ───────────── validation ─────────────

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/** AC-RMT-15 — a public hostname: lowercase FQDN, no IP, scheme, port or path. Accepts a pasted URL. */
export function validateHostname(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  let s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!s) return { ok: false, error: "Nhập tên miền công khai (vd flow.example.com)" };
  s = s.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (/[/:?#@\s]/.test(s)) return { ok: false, error: "Chỉ nhập tên miền, không kèm cổng hay đường dẫn" };
  if (s.length > 253) return { ok: false, error: "Tên miền quá dài" };
  if (/^\d+(\.\d+){3}$/.test(s) || s.includes("[")) return { ok: false, error: "Cần tên miền, không phải địa chỉ IP" };
  const labels = s.split(".");
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l)) || /^\d+$/.test(labels[labels.length - 1]!)) return { ok: false, error: "Tên miền không hợp lệ" };
  if (s.endsWith(".trycloudflare.com")) return { ok: false, error: "Địa chỉ trycloudflare.com là đường tạm — chọn chế độ Đường tạm" };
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
  if (!s) return { ok: false, error: "Dán token đường hầm từ Cloudflare" };
  if (s.length > 4096 || !/^[A-Za-z0-9+/=_-]+$/.test(s)) return { ok: false, error: "Token không đúng dạng của Cloudflare" };
  const json = b64decode(s);
  let o: unknown = null;
  try {
    o = json ? JSON.parse(json) : null;
  } catch {
    o = null;
  }
  const r = o as { a?: unknown; t?: unknown; s?: unknown } | null;
  if (!r || typeof r.a !== "string" || typeof r.t !== "string" || typeof r.s !== "string" || !UUID.test(r.t) || !r.a || !r.s) return { ok: false, error: "Token không đúng dạng của Cloudflare" };
  return { ok: true, token: s, tunnelId: r.t.toLowerCase() };
}

export function checkRemotePort(port: unknown, apiPort: number): string | null {
  const bad = checkPort(port);
  if (bad) return bad;
  if (port === apiPort) return "Cổng nhận từ xa phải khác cổng API";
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
  if (!hostname) return { status: 503, code: "remote_offline", title: "Đường kết nối từ xa chưa sẵn sàng", detail: "App chưa có địa chỉ công khai — thử lại sau ít giây." };
  const host = (headers.host ?? "").trim().toLowerCase().replace(/:443$/, "");
  if (host !== hostname) return { status: 421, code: "host_mismatch", title: "Sai địa chỉ máy chủ", detail: `Gọi qua https://${hostname}.` };
  if (route === "api" && headers.origin !== undefined) return { status: 403, code: "origin_forbidden", title: "Không nhận yêu cầu từ trang web", detail: "API không nhận yêu cầu có header Origin; gọi từ máy chủ hoặc ứng dụng agent." };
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
  return s.slice(0, OAUTH_CLIENT_NAME_MAX) || "Ứng dụng agent";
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
