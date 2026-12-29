/**
 * Proxy string parsing — pure, shared by the UI (instant validation), the demo API and the
 * desktop main process (the only place that stores and uses credentials).
 *
 * Accepted forms (AC-PRF-03):
 *   host:port
 *   host:port:user:pass            (password may contain ":")
 *   user:pass@host:port
 *   scheme://host:port
 *   scheme://user:pass@host:port
 *   [IPv6]:port in any of the forms above
 * Credentials are URL-decoded. Unknown schemes are rejected.
 */

export type ProxyScheme = "http" | "https" | "socks5";

export interface ParsedProxy {
  scheme: ProxyScheme;
  host: string;
  port: number;
  username?: string | undefined;
  password?: string | undefined;
}

export type ProxyParseResult = { ok: true; value: ParsedProxy } | { ok: false; error: string };

const SCHEMES: Record<string, ProxyScheme> = {
  http: "http",
  https: "https",
  socks: "socks5",
  socks5: "socks5",
  socks5h: "socks5",
};

const HOSTNAME = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6 = /^[0-9a-f:.]+$/i;

function decode(part: string): string | null {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

function parsePort(raw: string): number | null {
  if (!/^\d{1,5}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 65535 ? n : null;
}

/** Splits "host:port" or "[v6]:port"; returns the remainder after the port (for host:port:user:pass). */
function splitHostPort(s: string): { host: string; port: string; rest: string | null; v6: boolean } | null {
  if (s.startsWith("[")) {
    const end = s.indexOf("]");
    if (end < 0 || s[end + 1] !== ":") return null;
    const host = s.slice(1, end);
    const after = s.slice(end + 2);
    const i = after.indexOf(":");
    return { host, port: i < 0 ? after : after.slice(0, i), rest: i < 0 ? null : after.slice(i + 1), v6: true };
  }
  const parts = s.split(":");
  if (parts.length < 2) return null;
  return { host: parts[0] ?? "", port: parts[1] ?? "", rest: parts.length > 2 ? parts.slice(2).join(":") : null, v6: false };
}

function validHost(host: string, v6: boolean): boolean {
  if (v6) return host.includes(":") && IPV6.test(host);
  return IPV4.test(host) || HOSTNAME.test(host);
}

export function parseProxy(input: string): ProxyParseResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Chưa nhập proxy" };
  if (/\s/.test(raw)) return { ok: false, error: "Proxy không được có khoảng trắng" };

  let scheme: ProxyScheme = "http";
  let rest = raw;
  const sm = /^([a-z][a-z0-9+.-]*):\/\//i.exec(raw);
  if (sm) {
    const s = SCHEMES[(sm[1] ?? "").toLowerCase()];
    if (!s) return { ok: false, error: `Không hỗ trợ kiểu proxy "${sm[1]}" — dùng http, https hoặc socks5` };
    scheme = s;
    rest = raw.slice(sm[0].length).replace(/\/+$/, "");
  }
  if (!rest) return { ok: false, error: "Thiếu địa chỉ proxy" };

  let username: string | undefined;
  let password: string | undefined;
  let hostPart = rest;

  const at = rest.lastIndexOf("@");
  if (at >= 0) {
    const cred = rest.slice(0, at);
    hostPart = rest.slice(at + 1);
    const c = cred.indexOf(":");
    const u = decode(c < 0 ? cred : cred.slice(0, c));
    const p = c < 0 ? "" : decode(cred.slice(c + 1));
    if (u === null || p === null) return { ok: false, error: "Tên đăng nhập hoặc mật khẩu proxy bị mã hoá sai" };
    if (!u) return { ok: false, error: "Thiếu tên đăng nhập proxy trước dấu @" };
    username = u;
    password = p || undefined;
  }

  const hp = splitHostPort(hostPart);
  if (!hp) return { ok: false, error: "Cần dạng host:port, ví dụ 1.2.3.4:8080" };
  if (!validHost(hp.host, hp.v6)) return { ok: false, error: `Địa chỉ "${hp.host}" không hợp lệ` };
  const port = parsePort(hp.port);
  if (port === null) return { ok: false, error: "Cổng phải là số từ 1 đến 65535" };

  if (hp.rest !== null) {
    if (username !== undefined) return { ok: false, error: "Proxy có cả user@ và :user:pass — chỉ dùng một kiểu" };
    const c = hp.rest.indexOf(":");
    if (c <= 0) return { ok: false, error: "Cần dạng host:port:user:pass" };
    const u = decode(hp.rest.slice(0, c));
    const p = decode(hp.rest.slice(c + 1));
    if (u === null || p === null) return { ok: false, error: "Tên đăng nhập hoặc mật khẩu proxy bị mã hoá sai" };
    username = u;
    password = p || undefined;
  }

  return { ok: true, value: { scheme, host: hp.host.toLowerCase(), port, ...(username ? { username } : {}), ...(password ? { password } : {}) } };
}

export function hostPort(p: Pick<ParsedProxy, "host" | "port">): string {
  return p.host.includes(":") ? `[${p.host}]:${p.port}` : `${p.host}:${p.port}`;
}

/** Display form that never contains the password. */
export function maskProxy(p: Pick<ParsedProxy, "scheme" | "host" | "port" | "username"> & { password?: string | undefined; hasPassword?: boolean | undefined }): string {
  const secret = p.password || p.hasPassword ? ":••••" : "";
  const cred = p.username ? `${p.username}${secret}@` : "";
  return `${p.scheme}://${cred}${hostPort(p)}`;
}

/** Splits a pasted list (one proxy per line, # comments allowed) for bulk import. */
export function parseProxyList(text: string): { line: number; raw: string; result: ProxyParseResult }[] {
  return text
    .split(/\r?\n/)
    .map((raw, i) => ({ line: i + 1, raw: raw.trim() }))
    .filter((l) => l.raw && !l.raw.startsWith("#"))
    .map((l) => ({ ...l, result: parseProxy(l.raw) }));
}
