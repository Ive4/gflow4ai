/**
 * Downloads a Flow result from its signed URL (valid ~6 h, no cookie sent) through the profile's own forwarder,
 * so the file comes from the same exit IP as the browser. Only Google's media hosts are allowed; the bytes are
 * hashed while streaming and the format is checked from the first bytes (no HTML/error pages saved as video).
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import http2 from "node:http2";
import https from "node:https";
import { PassThrough } from "node:stream";
import tls from "node:tls";
import path from "node:path";
import type { IncomingMessage } from "node:http";
import type { Readable } from "node:stream";
import { sniffMedia, type SniffedMedia } from "../../../../src/studio/domain/flow";
import { openTunnel } from "../proxy/check";

const ALLOWED = [/^flow-content\.google$/, /\.googleusercontent\.com$/, /^storage\.googleapis\.com$/];

export function isAllowedMediaUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && ALLOWED.some((r) => r.test(u.hostname)) && !u.username && !u.password && (u.port === "" || u.port === "443");
  } catch {
    return false;
  }
}

export interface DownloadResult extends SniffedMedia {
  file: string;
  bytes: number;
  sha256: string;
  /** Which cookie-less protocol fetched it (absent when saved from Chrome or a local file). */
  via?: "h1" | "h2";
}

export interface DownloadOptions {
  /** Forwarder port of the profile, or null for a profile without proxy. */
  proxyPort: number | null;
  maxBytes: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export class DownloadError extends Error {}

/** One GET through the profile's forwarder (or direct); the caller checks the host, status and body. */
export async function request(url: URL, opts: Pick<DownloadOptions, "proxyPort" | "timeoutMs" | "signal">): Promise<IncomingMessage> {
  const timeout = opts.timeoutMs ?? 30_000;
  const headers = { "User-Agent": "FlowStudio", Accept: "*/*", Connection: "close" };
  let createConnection: (() => tls.TLSSocket) | undefined;
  if (opts.proxyPort !== null) {
    const { socket } = await openTunnel(opts.proxyPort, url.hostname, timeout);
    const secure = tls.connect({ socket, servername: url.hostname, ALPNProtocols: ["http/1.1"] });
    createConnection = () => secure;
  }
  return new Promise((resolve, reject) => {
    const req = https.request({ host: url.hostname, path: `${url.pathname}${url.search}`, method: "GET", headers, timeout, ...(createConnection ? { createConnection } : {}) }, resolve);
    req.once("timeout", () => req.destroy(new DownloadError("Tải kết quả quá chậm (hết thời gian chờ)")));
    req.once("error", reject);
    opts.signal?.addEventListener("abort", () => req.destroy(new DownloadError("Đã huỷ")), { once: true });
    req.end();
  });
}

/** A GET answer of either protocol: status, the headers the downloader reads, and the body stream. */
export interface MediaAnswer {
  status: number;
  location: string | null;
  length: number;
  body: Readable;
}

/**
 * The same cookie-less GET over HTTP/2 (verified TLS, same tunnel). Live 04/11/2026: an Omni video's signed link
 * answered 403 to HTTP/1.1 and 200 (the same 2,011,487-byte MP4 the browser got) to HTTP/2 through the same proxy
 * (docs/build-2.1/p0a-live.md), so a refused HTTP/1.1 download is tried once this way before the browser.
 */
export async function requestH2(url: URL, opts: Pick<DownloadOptions, "proxyPort" | "timeoutMs" | "signal"> & { ca?: string; connectHost?: string; connectPort?: number }): Promise<MediaAnswer> {
  const timeout = opts.timeoutMs ?? 30_000;
  let socket: tls.TLSSocket;
  if (opts.proxyPort !== null) {
    const t = await openTunnel(opts.proxyPort, url.hostname, timeout);
    socket = tls.connect({ socket: t.socket, servername: url.hostname, ALPNProtocols: ["h2"], ...(opts.ca ? { ca: opts.ca } : {}) });
  } else socket = tls.connect({ host: opts.connectHost ?? url.hostname, port: opts.connectPort ?? 443, servername: url.hostname, ALPNProtocols: ["h2"], ...(opts.ca ? { ca: opts.ca } : {}) });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new DownloadError("Tải kết quả quá chậm (hết thời gian chờ)")), timeout);
    socket.once("secureConnect", () => (clearTimeout(timer), resolve()));
    socket.once("error", (e) => (clearTimeout(timer), reject(e)));
  }).catch((e: unknown) => {
    socket.destroy();
    throw e instanceof DownloadError ? e : new DownloadError(`Không kết nối được máy chủ kết quả (${e instanceof Error ? e.message : String(e)})`);
  });
  if (socket.alpnProtocol !== "h2") {
    socket.destroy();
    throw new DownloadError("Máy chủ kết quả không nhận HTTP/2");
  }
  const session = http2.connect(`https://${url.host}`, { createConnection: () => socket });
  session.on("error", () => {});
  const done = () => {
    session.close();
    socket.destroy();
  };
  return new Promise<MediaAnswer>((resolve, reject) => {
    const stream = session.request({ ":method": "GET", ":path": `${url.pathname}${url.search}`, ":authority": url.host, ":scheme": "https", "user-agent": "FlowStudio", accept: "*/*" });
    const body = new PassThrough();
    // A reset after the answer arrived fails the body; whoever reads it gets the error through its own listener,
    // and an answer nobody reads (a refusal) must not turn it into an uncaught error (live 04/11/2026).
    body.on("error", () => {});
    let idle = setTimeout(() => stream.close(http2.constants.NGHTTP2_CANCEL), timeout);
    const touch = () => {
      clearTimeout(idle);
      idle = setTimeout(() => stream.close(http2.constants.NGHTTP2_CANCEL), timeout);
    };
    const onAbort = () => stream.close(http2.constants.NGHTTP2_CANCEL);
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    let answered = false;
    stream.on("response", (h) => {
      answered = true;
      touch();
      const loc = h["location"];
      resolve({ status: Number(h[":status"] ?? 0), location: typeof loc === "string" ? loc : null, length: Number(h["content-length"] ?? 0), body });
    });
    stream.on("data", (c: Buffer) => {
      touch();
      body.write(c);
    });
    stream.on("end", () => body.end());
    stream.on("close", () => {
      clearTimeout(idle);
      opts.signal?.removeEventListener("abort", onAbort);
      const ok = stream.rstCode === undefined || stream.rstCode === http2.constants.NGHTTP2_NO_ERROR;
      if (!ok) body.destroy(new DownloadError(opts.signal?.aborted ? "Đã huỷ" : "Kết nối bị ngắt giữa chừng"));
      else body.end();
      done();
      if (!answered) reject(new DownloadError(opts.signal?.aborted ? "Đã huỷ" : "Máy chủ kết quả không trả lời"));
    });
    stream.on("error", () => {});
    stream.end();
  });
}

/** Drops an answer the download will not save; a later stream error then has nowhere to escape to. */
function discard(body: Readable) {
  body.on("error", () => {});
  body.resume();
}

const fromH1 = (res: IncomingMessage): MediaAnswer => ({ status: res.statusCode ?? 0, location: res.headers.location ?? null, length: Number(res.headers["content-length"] ?? 0), body: res });

/** Streams `url` to `<destBase>.<ext>` (ext from the bytes). Never overwrites: adds " (2)", " (3)"… */
export type MediaGet = (url: URL) => Promise<MediaAnswer>;

export async function downloadSigned(rawUrl: string, destBase: string, opts: DownloadOptions & { transports?: { h1: MediaGet; h2: MediaGet } }): Promise<DownloadResult> {
  if (!isAllowedMediaUrl(rawUrl)) throw new DownloadError("Địa chỉ kết quả không thuộc máy chủ của Google");
  const get = opts.transports ?? { h1: async (u: URL) => fromH1(await request(u, opts)), h2: (u: URL) => requestH2(u, opts) };
  const fetchOne = async (start: URL, via: "h1" | "h2"): Promise<MediaAnswer> => {
    let url = start;
    for (let hop = 0; hop < 4; hop++) {
      const res = await get[via](url);
      if (res.status >= 300 && res.status < 400 && res.location) {
        discard(res.body);
        const next = new URL(res.location, url);
        if (!isAllowedMediaUrl(next.href)) throw new DownloadError("Kết quả chuyển hướng tới máy chủ lạ — em không tải");
        url = next;
        continue;
      }
      return res;
    }
    throw new DownloadError("Chuyển hướng quá nhiều lần");
  };
  let res = await fetchOne(new URL(rawUrl), "h1");
  let via: "h1" | "h2" = "h1";
  if (res.status === 401 || res.status === 403) {
    discard(res.body);
    const refused = res;
    res = await fetchOne(new URL(rawUrl), "h2").then((r) => ((via = "h2"), r)).catch(() => refused);
  }
  if (res.status !== 200) {
    discard(res.body);
    throw new DownloadError(res.status === 401 || res.status === 403 ? `Đường dẫn kết quả bị từ chối (${res.status})` : `Máy chủ trả mã ${res.status}`);
  }
  if (res.length > opts.maxBytes) {
    discard(res.body);
    throw new DownloadError("Tệp kết quả lớn bất thường — em không tải");
  }
  return { ...(await saveMedia(res.body, destBase, { maxBytes: opts.maxBytes, declared: res.length })), via };
}

/**
 * Writes a media stream to `<destBase>.<ext>` via a `.part` file: hashed while streaming, size-limited, format
 * taken from the first bytes (an HTML/error page is rejected) and never overwriting an existing file.
 */
export async function saveMedia(src: Readable, destBase: string, opts: { maxBytes: number; declared: number }): Promise<DownloadResult> {
  fs.mkdirSync(path.dirname(destBase), { recursive: true });
  const part = `${destBase}.part`;
  const hash = createHash("sha256");
  let bytes = 0;
  let head = Buffer.alloc(0);
  const out = fs.createWriteStream(part);
  try {
    await new Promise<void>((resolve, reject) => {
      src.on("data", (c: Buffer) => {
        bytes += c.length;
        if (bytes > opts.maxBytes) {
          src.destroy(new DownloadError("Tệp kết quả lớn bất thường — em dừng tải"));
          return;
        }
        if (head.length < 32) head = Buffer.concat([head, c.subarray(0, 32 - head.length)]);
        hash.update(c);
        if (!out.write(c)) {
          src.pause();
          out.once("drain", () => src.resume());
        }
      });
      src.once("end", () => out.end(() => resolve()));
      src.once("error", reject);
      src.once("aborted", () => reject(new DownloadError("Kết nối bị ngắt giữa chừng")));
      out.once("error", reject);
    });
    if (opts.declared && bytes !== opts.declared) throw new DownloadError(`Tải thiếu (${bytes}/${opts.declared} byte)`);
    const kind = sniffMedia(new Uint8Array(head));
    if (!kind) throw new DownloadError("Tệp tải về không phải ảnh/video");
    let file = `${destBase}.${kind.ext}`;
    for (let i = 2; fs.existsSync(file); i++) file = `${destBase} (${i}).${kind.ext}`;
    fs.renameSync(part, file);
    return { ...kind, file, bytes, sha256: hash.digest("hex") };
  } catch (e) {
    // Windows cannot delete a file that is still open: wait for the handle to close first.
    out.destroy();
    await new Promise<void>((r) => (out.closed ? r() : out.once("close", () => r())));
    fs.rmSync(part, { force: true });
    throw e instanceof DownloadError ? e : new DownloadError(`Không tải được kết quả (${e instanceof Error ? e.message : String(e)})`);
  }
}
