/**
 * Proxy check through the profile's own forwarder (AC-PRF-03): CONNECT via 127.0.0.1:<port>,
 * TLS to an IP-info service, read exit IP / country / timezone, measure tunnel latency.
 * Messages are Vietnamese and never contain credentials.
 */
import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import type { Socket } from "node:net";
import type { ProxyCheck } from "../../../../src/studio/api";

export interface IpEndpoint {
  host: string;
  path: string;
  parse(json: unknown): { ip: string; countryCode?: string; city?: string; timezone?: string } | null;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export const IP_ENDPOINTS: IpEndpoint[] = [
  {
    host: "ipwho.is",
    path: "/?fields=success,ip,country_code,city,timezone",
    parse(j) {
      const o = j as { success?: boolean; ip?: unknown; country_code?: unknown; city?: unknown; timezone?: { id?: unknown } };
      const ip = str(o?.ip);
      if (!o || o.success === false || !ip) return null;
      return { ip, countryCode: str(o.country_code), city: str(o.city), timezone: str(o.timezone?.id) };
    },
  },
  {
    host: "ipinfo.io",
    path: "/json",
    parse(j) {
      const o = j as { ip?: unknown; country?: unknown; city?: unknown; timezone?: unknown };
      const ip = str(o?.ip);
      if (!ip) return null;
      return { ip, countryCode: str(o.country), city: str(o.city), timezone: str(o.timezone) };
    },
  },
];

export class TunnelError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

/** Maps forwarder (proxy-chain) statuses to plain Vietnamese. */
export function describeTunnelStatus(status: number | null): string {
  switch (status) {
    case 407:
    case 597:
      return "Proxy từ chối user/pass (407) — kiểm lại tài khoản proxy";
    case 594:
      return "Proxy từ chối kết nối — kiểm lại địa chỉ và cổng";
    case 593:
      return "Không tìm thấy máy chủ proxy (lỗi DNS)";
    case 504:
    case 596:
      return "Proxy không phản hồi kịp";
    case 595:
      return "Proxy ngắt kết nối giữa chừng";
    case 590:
    case 592:
      return "Proxy trả lỗi khi mở kết nối";
    case 599:
      return "Proxy gặp lỗi khi chuyển tiếp";
    case null:
      return "Không nối được tới proxy";
    default:
      return `Proxy trả mã lỗi ${status}`;
  }
}

export function openTunnel(port: number, host: string, timeoutMs: number): Promise<{ socket: Socket; ms: number }> {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const req = http.request({ host: "127.0.0.1", port, method: "CONNECT", path: `${host}:443`, headers: { Host: `${host}:443` }, timeout: timeoutMs });
    req.once("connect", (res, socket) => {
      if (res.statusCode === 200) resolve({ socket, ms: Math.round(performance.now() - t0) });
      else {
        socket.destroy();
        // proxy-chain reports the real upstream status as "UPSTREAM<code>" in the status text.
        const up = /UPSTREAM(\d{3})/.exec(res.statusMessage ?? "");
        const code = up ? Number(up[1]) : (res.statusCode ?? null);
        reject(new TunnelError(describeTunnelStatus(code === 401 ? 407 : code), code));
      }
    });
    req.once("timeout", () => {
      req.destroy();
      reject(new TunnelError(`Hết thời gian chờ (${Math.round(timeoutMs / 1000)} giây) — proxy chậm hoặc không hoạt động`, 504));
    });
    req.once("error", (e) => reject(new TunnelError(`Không nối được tới proxy (${(e as NodeJS.ErrnoException).code ?? e.message})`, null)));
    req.end();
  });
}

/**
 * GET over the already-open CONNECT tunnel. No `agent` on purpose: Node only uses `createConnection` when
 * there is no agent — with `agent: false` it builds a fresh agent that dials the host directly, which made
 * the check report this machine's own IP/country instead of the proxy's (fixed in 0.1.2).
 */
function getJson(socket: Socket, ep: IpEndpoint, timeoutMs: number, ca?: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const secure = tls.connect({ socket, servername: ep.host, ALPNProtocols: ["http/1.1"], ...(ca ? { ca } : {}) });
    const req = https.request(
      {
        host: ep.host,
        path: ep.path,
        method: "GET",
        createConnection: () => secure,
        headers: { Accept: "application/json", "User-Agent": "FlowStudio-ProxyCheck", Connection: "close" },
        timeout: timeoutMs,
      },
      (res) => {
        if ((res.statusCode ?? 0) >= 400) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > 64 * 1024) req.destroy(new Error("response too large"));
          else chunks.push(c);
        });
        res.on("end", () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
          } catch {
            reject(new Error("invalid json"));
          }
        });
      },
    );
    req.once("timeout", () => req.destroy(new Error("timeout")));
    req.once("error", reject);
    req.end();
  });
}

export function countryName(code: string | undefined): string | undefined {
  if (!code) return undefined;
  try {
    return new Intl.DisplayNames(["vi"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export async function checkThroughForwarder(port: number, opts: { timeoutMs?: number; endpoints?: IpEndpoint[]; now?: () => number; ca?: string } = {}): Promise<ProxyCheck> {
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const now = opts.now ?? Date.now;
  const endpoints = opts.endpoints ?? IP_ENDPOINTS;
  let lastError = "Không đọc được IP qua proxy";
  for (const ep of endpoints) {
    let tunnel: { socket: Socket; ms: number };
    try {
      tunnel = await openTunnel(port, ep.host, timeoutMs);
    } catch (e) {
      // A proxy-level failure will not get better with another endpoint.
      return { ok: false, checkedAt: now(), error: e instanceof Error ? e.message : String(e) };
    }
    try {
      const info = ep.parse(await getJson(tunnel.socket, ep, timeoutMs, opts.ca));
      if (!info) throw new Error("no ip");
      return {
        ok: true,
        checkedAt: now(),
        ip: info.ip,
        countryCode: info.countryCode?.toUpperCase(),
        country: countryName(info.countryCode),
        city: info.city,
        timezone: info.timezone,
        latencyMs: tunnel.ms,
      };
    } catch (e) {
      tunnel.socket.destroy();
      lastError = `Proxy mở được nhưng không đọc được IP (${ep.host}: ${e instanceof Error ? e.message : String(e)})`;
    }
  }
  return { ok: false, checkedAt: now(), error: lastError };
}
