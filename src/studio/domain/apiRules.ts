/**
 * Local API & MCP rules — pure, shared by the Settings screen, the web demo and the Windows main process
 * (docs/build-2.0/spec.md §5.8, AC-API-01…15, AC-MCP-01…05). The server itself lives in desktop/src/main/api.
 */

export type ApiScope = "read" | "generate" | "characters";
export const API_SCOPES: readonly ApiScope[] = ["read", "generate", "characters"];
export const SCOPE_LABEL: Record<ApiScope, string> = { read: "đọc", generate: "tạo", characters: "nhân vật" };
export const SCOPE_HINT: Record<ApiScope, string> = {
  read: "Xem trạng thái, model, việc và tải kết quả của chính khoá",
  generate: "Tải ảnh/video tham chiếu, tạo việc (tốn credit), huỷ việc",
  characters: "Tạo và sửa nhân vật dùng chung trong app",
};

export const API_PORT_DEFAULT = 47831;
export const API_PORT_MIN = 1024;
export const API_PORT_MAX = 65535;
export const API_KEY_PREFIX = "fsk_";
export const API_KEY_SECRET_LEN = 32;
/** `fsk_` + 32 base62 characters. */
export const API_KEY_LENGTH = API_KEY_PREFIX.length + API_KEY_SECRET_LEN;
export const API_KEY_RE = /^fsk_[0-9A-Za-z]{32}$/;
/** Characters of a key shown after it was created (`fsk_7Qx2`); the rest is never stored. */
export const API_KEY_VISIBLE = 8;
export const API_KEY_NAME_MAX = 60;
export const API_KEYS_MAX = 50;
export const API_DAILY_CAP_MAX = 100_000;
export const API_RATE_PER_MIN = 60;
export const API_JSON_MAX_BYTES = 256 * 1024;
export const API_WAIT_MAX_SEC = 50;
export const API_WAIT_DEFAULT_SEC = 30;
export const API_LIST_MAX = 100;
export const API_LIST_DEFAULT = 20;
export const API_AUDIT_SHOWN = 200;
export const API_GUIDE_URI = "flowstudio://guide";
/** AC-RMCP-01 — the first entry is what an unknown requested version is answered with. */
export const MCP_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"] as const;
/** Open sockets the local server accepts at once (any caller, before authentication) — TECH-03. */
export const API_MAX_CONNECTIONS = 64;
/** Requests one key may have in flight at once (long-polls included). */
export const API_MAX_INFLIGHT_PER_KEY = 8;
/** A request body that sends nothing for this long is dropped (and a partial upload removed). */
export const API_BODY_IDLE_MS = 30_000;
/** The whole request (headers + body, not the reply) must arrive within this time; 1 GB over loopback needs seconds. */
export const API_REQUEST_TIMEOUT_MS = 10 * 60_000;

/**
 * MCP `file_path` must name a file on a local drive, checked before the file system is touched (TECH-02):
 * no UNC or device paths (`\\server\share`, `\\?\…`, `\\.\…`, `//…`), which would make Windows contact a network
 * host, no NTFS alternate data streams (`C:\a.png:secret`), no NUL. Returns why it is refused, or null.
 */
export function localPathProblem(p: string, platform: string): string | null {
  if (!p || p.includes("\0")) return "Đường dẫn không hợp lệ";
  if (platform === "win32") {
    if (/^[\\/]{2}/.test(p)) return "Không nhận đường dẫn mạng hay thiết bị (\\\\…) — chép tệp về ổ đĩa của máy";
    if (!/^[A-Za-z]:[\\/]/.test(p)) return "file_path phải là đường dẫn tuyệt đối trên ổ đĩa của máy (vd C:\\Users\\…\\anh.png)";
    if (p.indexOf(":", 2) !== -1) return "Không nhận luồng dữ liệu phụ (dấu : sau ổ đĩa)";
    return null;
  }
  if (!p.startsWith("/") || p.startsWith("//")) return "file_path phải là đường dẫn tuyệt đối";
  return null;
}

export const ownerOfKey = (keyId: string) => `key:${keyId}`;
export const keyIdOfOwner = (owner: string): string | null => (owner.startsWith("key:") ? owner.slice(4) : null);

export function checkPort(port: unknown): string | null {
  if (typeof port !== "number" || !Number.isInteger(port)) return "Cổng phải là số nguyên";
  if (port < API_PORT_MIN || port > API_PORT_MAX) return `Cổng từ ${API_PORT_MIN} đến ${API_PORT_MAX}`;
  return null;
}

export const apiBaseUrl = (port: number) => `http://127.0.0.1:${port}`;

export interface GuardResult {
  status: 403 | 421;
  code: "origin_forbidden" | "host_mismatch";
  title: string;
  detail: string;
}

/**
 * Browser pages always send `Origin` on cross-site requests, so any Origin is refused (a web page must never
 * drive the user's Flow accounts). A Host other than the loopback name + our port means DNS rebinding or a
 * proxy in between (AC-API-02, AC-MCP-04).
 */
export function guardRequest(headers: { origin?: string | undefined; host?: string | undefined }, port: number): GuardResult | null {
  if (headers.origin !== undefined) {
    return { status: 403, code: "origin_forbidden", title: "Không nhận yêu cầu từ trang web", detail: "API chỉ dành cho ứng dụng trên máy này; yêu cầu có header Origin bị từ chối." };
  }
  const host = (headers.host ?? "").trim().toLowerCase();
  if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) {
    return { status: 421, code: "host_mismatch", title: "Sai địa chỉ máy chủ", detail: `Gọi qua http://127.0.0.1:${port} hoặc http://localhost:${port}.` };
  }
  return null;
}

/** Visible start of a key (what the store and the Settings list keep). */
export const keyVisiblePrefix = (key: string) => key.slice(0, API_KEY_VISIBLE);
export const maskedKey = (prefix: string) => `${prefix}…`;

export interface ApiKeyDraft {
  name: string;
  scopes: ApiScope[];
  /** Credits per local day; 0 = no cap. */
  dailyCap: number;
  /** Also accepted over the remote address (AC-RMT-07); new keys are local-only unless chosen. */
  remote?: boolean | undefined;
}

export type KeyDraftCheck = { ok: true; value: ApiKeyDraft } | { ok: false; errors: Partial<Record<keyof ApiKeyDraft, string>> };

export function validateKeyDraft(raw: { name: unknown; scopes: unknown; dailyCap: unknown; remote?: unknown }, existingNames: readonly string[] = []): KeyDraftCheck {
  const errors: Partial<Record<keyof ApiKeyDraft, string>> = {};
  const name = typeof raw.name === "string" ? raw.name.replace(/\s+/g, " ").trim() : "";
  if (!name) errors.name = "Đặt tên để biết khoá dùng cho đâu";
  else if (name.length > API_KEY_NAME_MAX) errors.name = `Tên tối đa ${API_KEY_NAME_MAX} ký tự`;
  else if (existingNames.some((n) => n.toLowerCase() === name.toLowerCase())) errors.name = "Đã có khoá cùng tên";
  const scopes = Array.isArray(raw.scopes) ? [...new Set(raw.scopes)] : [];
  if (!scopes.length) errors.scopes = "Chọn ít nhất một quyền";
  else if (!scopes.every((s) => (API_SCOPES as readonly unknown[]).includes(s))) errors.scopes = "Quyền không hợp lệ";
  const cap = raw.dailyCap;
  if (typeof cap !== "number" || !Number.isInteger(cap) || cap < 0 || cap > API_DAILY_CAP_MAX) errors.dailyCap = `Trần từ 0 đến ${API_DAILY_CAP_MAX.toLocaleString("vi-VN")} credit/ngày`;
  if (Object.keys(errors).length) return { ok: false, errors };
  const ordered = API_SCOPES.filter((s) => scopes.includes(s));
  return { ok: true, value: { name, scopes: ordered, dailyCap: cap as number, remote: raw.remote === true } };
}

/**
 * A key's daily credit cap at the door (AC-API-09): `committed` = credits its jobs already took today plus the
 * estimates of its jobs still waiting or running. Null = allowed.
 */
export function capAdmission(cap: number, committed: number, estimate: number): { spent: number; cap: number; need: number } | null {
  if (cap <= 0) return null;
  return committed + estimate > cap ? { spent: committed, cap, need: estimate } : null;
}

/** Sliding one-minute window per key (AC-API-10). */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  constructor(
    private readonly limit = API_RATE_PER_MIN,
    private readonly windowMs = 60_000,
  ) {}

  take(key: string, now: number): { ok: true; remaining: number } | { ok: false; retryAfterSec: number } {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((list[0]! + this.windowMs - now) / 1000)) };
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 1000) for (const [k, v] of this.hits) if (!v.some((t) => t > from)) this.hits.delete(k);
    return { ok: true, remaining: this.limit - list.length };
  }

  forget(key: string) {
    this.hits.delete(key);
  }
}

/** JSON with object keys sorted, so the same request body always hashes the same (idempotency). */
export function canonicalJson(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "null";
  if (Array.isArray(v)) return `[${v.map((x) => canonicalJson(x === undefined ? null : x)).join(",")}]`;
  const entries = Object.entries(v as Record<string, unknown>)
    .filter(([, x]) => x !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, x]) => `${JSON.stringify(k)}:${canonicalJson(x)}`).join(",")}}`;
}

/** Idempotency keys / MCP request_id: 1–200 visible ASCII characters. */
export const IDEMPOTENCY_RE = /^[\x21-\x7e]{1,200}$/;

/** Opaque list cursor: the (createdAt, id) of the last row returned. */
export function encodeCursor(createdAt: number, id: string): string {
  return `${createdAt.toString(36)}.${id}`;
}

export function decodeCursor(cursor: string): { createdAt: number; id: string } | null {
  const m = /^([0-9a-z]{1,12})\.([0-9a-f-]{36})$/.exec(cursor);
  if (!m) return null;
  const createdAt = parseInt(m[1]!, 36);
  return Number.isFinite(createdAt) ? { createdAt, id: m[2]! } : null;
}

/** Clamp of `?timeout=` for long-polls (AC-API-08, AC-MCP-03). */
export function waitSeconds(raw: unknown): number {
  const n = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : typeof raw === "number" ? raw : NaN;
  if (!Number.isFinite(n)) return API_WAIT_DEFAULT_SEC;
  return Math.max(0, Math.min(API_WAIT_MAX_SEC, n));
}

/** Route templates recorded in the call log (never the concrete ids, bodies or prompts — AC-API-15). */
export function routeTemplate(pathname: string): string {
  const p = pathname.replace(/\/+$/, "") || "/";
  const tpl = p
    .replace(/^\/v1\/jobs\/[^/]+/, "/v1/jobs/{id}")
    .replace(/^\/v1\/outputs\/[^/]+/, "/v1/outputs/{id}")
    .replace(/^\/v1\/characters\/[^/]+/, "/v1/characters/{id}");
  const known = /^\/v1\/(health|openapi\.json|status|models|references|jobs|jobs\/\{id\}(\/(wait|cancel))?|outputs\/\{id\}\/(extend|edit|upscale|content)|characters|characters\/\{id\}|voices)$|^\/mcp$|^\/oauth\/(register|authorize|token|revoke)$|^\/\.well-known\/(oauth-protected-resource(\/mcp)?|oauth-authorization-server|openid-configuration)$/;
  return known.test(tpl) ? tpl : "(khác)";
}

/** What Settings → "Kết nối MCP" shows (the key only when it was just created; otherwise a placeholder). */
export function mcpClientConfig(port: number, key?: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        "flow-studio": {
          type: "http",
          url: `${apiBaseUrl(port)}/mcp`,
          headers: { Authorization: `Bearer ${key ?? "fsk_…"}` },
        },
      },
    },
    null,
    2,
  );
}
