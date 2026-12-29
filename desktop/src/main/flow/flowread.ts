/**
 * Read-only Flow requests for "chờ nhẹ" (docs/build-2.1/spec.md). The app never builds a generation request:
 * it only replays a status read the Flow page itself sent (same URL, body and Chrome's own wire headers) or the
 * page's own media lookup shape, and nothing else is let through. Reads go either through the profile's Chrome
 * (fetch in a tiny same-origin tab) or — with Chrome closed — over HTTP/2 through the profile's own route.
 *
 * Live 04/11/2026 (docs/build-2.1/p0a-live.md): on the proxied profiles Node's HTTP/1.1 replay got 401 while the
 * same request over HTTP/2 (same tunnel, headers, cookies) and the browser got 200, so the Node path is HTTP/2 only
 * and an HTTP/1.1 answer never counts. Credentials (cookies, `at` token) live only in memory, never on disk.
 */
import http2 from "node:http2";
import tls from "node:tls";
import { openTunnel } from "../proxy/check";
import { MEDIA_RPC, isStatusRpc, extractMedia, isFailedStatus, isMediaReady, mergeMedia, parseBatchExecute, publicError, signedUrls, type MediaState } from "./protocol";
import type { ReadFacts } from "../../../../src/studio/domain/lightwait";

export interface ReadRequest {
  url: string;
  body: string;
  /** Headers Chrome put on the page's request (request + ExtraInfo, i.e. what went on the wire, cookie included). */
  headers: Record<string, string>;
}

export type ReadRoute = { kind: "direct" } | { kind: "proxied"; port: number };

export interface ReadAnswer {
  /** 0 = no answer (network, timeout, refused protocol). */
  code: number;
  body: string;
  retryAfter: string | null;
  /** What carried it: "browser", or the negotiated ALPN of the Node read. */
  via: "browser" | "h2" | "none";
}

/** Read-only RPCs: credits, media lookup, status. Nothing else is ever replayed or built. */
export const READ_RPCS = new Set(["nzlxg", "as29s", "jwpduf", "iFxMud"]);
const FLOW_ORIGIN = "https://flow.google.com";
const FLOW_RPC_PATH = /^\/_\/[A-Za-z]+\/data\/batchexecute$/;
const MAX_BODY = 1_000_000;

/** Flow's endpoint, exactly one read RPC, and every row of the body that same RPC. */
export function isReadOnlyRequest(req: Pick<ReadRequest, "url" | "body">): boolean {
  try {
    const u = new URL(req.url);
    const rpcs = (u.searchParams.get("rpcids") ?? "").split(",").filter(Boolean);
    if (u.origin !== FLOW_ORIGIN || !FLOW_RPC_PATH.test(u.pathname) || rpcs.length !== 1 || !READ_RPCS.has(rpcs[0]!)) return false;
    const groups: unknown = JSON.parse(new URLSearchParams(req.body).get("f.req") ?? "null");
    if (!Array.isArray(groups) || !groups.length) return false;
    let rows = 0;
    for (const g of groups) {
      if (!Array.isArray(g)) return false;
      for (const row of g) {
        if (!Array.isArray(row) || row[0] !== rpcs[0] || typeof row[1] !== "string") return false;
        rows++;
      }
    }
    return rows > 0;
  } catch {
    return false;
  }
}

/** The RPC of a read request ("" when it is not one). */
export function readRpc(req: Pick<ReadRequest, "url" | "body">): string {
  if (!isReadOnlyRequest(req)) return "";
  return new URL(req.url).searchParams.get("rpcids") ?? "";
}

/** Does this page status read ask about every one of `mediaIds`? (The template must cover the whole job.) */
export function coversMedia(req: Pick<ReadRequest, "url" | "body">, mediaIds: readonly string[]): boolean {
  if (!isStatusRpc(readRpc(req)) || !mediaIds.length) return false;
  try {
    const groups = JSON.parse(new URLSearchParams(req.body).get("f.req") ?? "null") as unknown[][];
    const asked = new Set<string>();
    const walk = (n: unknown) => {
      if (typeof n === "string") asked.add(n);
      else if (Array.isArray(n)) n.forEach(walk);
    };
    for (const g of groups) for (const row of g as unknown[][]) walk(JSON.parse(String(row[1])));
    return mediaIds.every((id) => asked.has(id));
  } catch {
    return false;
  }
}

/** The page's media lookup (`as29s [mediaId]`) on a captured read's URL and `at` token. */
export function mediaLookup(template: ReadRequest, mediaId: string): ReadRequest {
  const u = new URL(template.url);
  u.searchParams.set("rpcids", MEDIA_RPC);
  const form = new URLSearchParams(template.body);
  // `[mediaId]` is the page's lookup that answers with cookie-less signed links (read live 29/12/2026); its other
  // shape, `[mediaId, null, [1]]`, answers only with browser-session links.
  form.set("f.req", JSON.stringify([[[MEDIA_RPC, JSON.stringify([mediaId]), null, "generic"]]]));
  return { url: u.href, body: form.toString(), headers: template.headers };
}

/** Framing, hop-by-hop and proxy headers: never replayed (the HTTP/2 client sets its own). */
const NOT_REPLAYED = new Set(["content-length", "connection", "host", "accept-encoding", "keep-alive", "transfer-encoding", "te", "upgrade", "proxy-authorization", "proxy-connection"]);

/** Chrome's own wire headers of the captured request, minus framing ones. No invented values. */
export function wireHeaders(req: ReadRequest): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    const name = k.toLowerCase();
    if (!name.startsWith(":") && !NOT_REPLAYED.has(name)) out[name] = v;
  }
  return out;
}

/** Same read from inside the profile's Chrome (its own cookies, network and proxy). For TabControl.evaluate. */
export function browserReadExpression(req: Pick<ReadRequest, "url" | "body">): string {
  if (!isReadOnlyRequest(req)) throw new Error("refused: not a read-only Flow request");
  return `(async () => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(${JSON.stringify(req.url)}, { method: "POST", credentials: "include", headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8", "x-same-domain": "1" }, body: ${JSON.stringify(req.body)}, signal: c.signal }); const b = await r.text(); return { code: r.status, body: b.slice(0, ${MAX_BODY}), retryAfter: r.headers.get("retry-after") }; } catch (e) { return { code: 0, body: "", retryAfter: null }; } finally { clearTimeout(t); } })()`;
}

export interface H2Options {
  timeoutMs?: number;
  /** Local tests only: a test CA and host for the verified-TLS CONNECT check. TLS is always verified. */
  test?: { host: string; port?: number; ca: string };
}

/**
 * The read over HTTP/2 through the profile's own route — the forwarder of its proxy, or direct for a profile
 * without one. A proxied profile never falls back to direct; a server that does not offer h2 is no answer.
 */
export async function readH2(req: ReadRequest, route: ReadRoute, signal: AbortSignal, opts: H2Options = {}): Promise<ReadAnswer> {
  if (!isReadOnlyRequest(req) && !opts.test) throw new Error("refused: not a read-only Flow request");
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const u = new URL(req.url);
  const host = opts.test?.host ?? u.hostname;
  if (signal.aborted) throw new Error("aborted");
  let socket: tls.TLSSocket;
  try {
    if (route.kind === "proxied") {
      if (!Number.isInteger(route.port) || route.port < 1) throw new Error("missing proxy route");
      const t = await openTunnel(route.port, host, timeoutMs);
      socket = tls.connect({ socket: t.socket, servername: host, ALPNProtocols: ["h2"], ...(opts.test ? { ca: opts.test.ca } : {}) });
    } else socket = tls.connect({ host, port: opts.test?.port ?? 443, servername: host, ALPNProtocols: ["h2"], ...(opts.test ? { ca: opts.test.ca } : {}) });
  } catch (e) {
    if (e instanceof Error && e.message === "missing proxy route") throw e;
    return { code: 0, body: "", retryAfter: null, via: "none" };
  }
  const onAbort = () => socket.destroy();
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    const ok = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      socket.once("secureConnect", () => {
        clearTimeout(timer);
        resolve(true);
      });
      socket.once("error", () => {
        clearTimeout(timer);
        resolve(false);
      });
      socket.once("close", () => {
        clearTimeout(timer);
        resolve(false);
      });
    });
    if (signal.aborted) throw new Error("aborted");
    if (!ok || socket.alpnProtocol !== "h2") return { code: 0, body: "", retryAfter: null, via: "none" };
    const session = http2.connect(`https://${host}`, { createConnection: () => socket });
    session.on("error", () => {});
    try {
      return await new Promise<ReadAnswer>((resolve) => {
        const headers = wireHeaders(req);
        const stream = session.request({ ":method": "POST", ":path": u.pathname + u.search, ":authority": u.host, ":scheme": "https", ...headers, "content-length": String(Buffer.byteLength(req.body)) });
        let code = 0;
        let retryAfter: string | null = null;
        const chunks: Buffer[] = [];
        let size = 0;
        const timer = setTimeout(() => stream.close(http2.constants.NGHTTP2_CANCEL), timeoutMs);
        stream.on("response", (h) => {
          code = Number(h[":status"] ?? 0);
          const ra = h["retry-after"];
          retryAfter = typeof ra === "string" ? ra : null;
        });
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BODY) stream.close(http2.constants.NGHTTP2_CANCEL);
          else chunks.push(c);
        });
        const finish = (complete: boolean) => {
          clearTimeout(timer);
          resolve(complete && size <= MAX_BODY ? { code, body: Buffer.concat(chunks).toString("utf8"), retryAfter, via: "h2" } : { code: code === 429 ? 429 : 0, body: "", retryAfter, via: "none" });
        };
        stream.on("end", () => finish(true));
        stream.on("error", () => finish(false));
        stream.on("close", () => finish(stream.rstCode === http2.constants.NGHTTP2_NO_ERROR || stream.rstCode === undefined));
        stream.end(req.body);
      });
    } finally {
      session.close();
    }
  } finally {
    signal.removeEventListener("abort", onAbort);
    socket.destroy();
  }
}

/** What a status answer says about the job's media (protocol parsing → domain facts). */
export function statusFacts(answer: Pick<ReadAnswer, "code" | "body">, mediaIds: readonly string[], kind: "image" | "video", known: Map<string, MediaState>): ReadFacts {
  const body = answer.body;
  const html = /^\s*<(!doctype|html)/i.test(body) || /accounts\.google\.com\/(ServiceLogin|v3\/signin)/.test(body.slice(0, 4000));
  const pe = answer.code === 200 ? publicError(body) : null;
  const frames = answer.code === 200 && !html ? parseBatchExecute(body) : [];
  const status = frames.filter((f) => isStatusRpc(f.rpc));
  const rpcError = answer.code === 200 && !html && (status.length === 0 || status.some((f) => f.error !== null));
  const seen = new Set<string>();
  for (const f of status) {
    for (const m of extractMedia(f.data)) {
      if (!mediaIds.includes(m.mediaId) || m.status === null) continue;
      seen.add(m.mediaId);
      known.set(m.mediaId, mergeMedia(known.get(m.mediaId), m));
    }
  }
  const media = mediaIds.map((id): ReadFacts["media"][number] => {
    const m = known.get(id);
    if (!seen.has(id) || !m) return "missing";
    if (isMediaReady(m, kind)) return "done";
    return isFailedStatus(m.status) ? "failed" : "running";
  });
  return { code: answer.code, html, publicError: pe, rpcError, media };
}

/** Signed URL of `mediaId` from a media lookup answer (null = none). */
export function lookupUrl(answer: Pick<ReadAnswer, "code" | "body">, mediaId: string, kind: "image" | "video"): string | null {
  if (answer.code !== 200) return null;
  for (const f of parseBatchExecute(answer.body)) {
    if (f.rpc !== MEDIA_RPC || f.error !== null) continue;
    const u = signedUrls(f.data).get(mediaId)?.[kind];
    if (u) return u;
  }
  return null;
}
