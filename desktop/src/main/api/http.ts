/** Loopback HTTP plumbing for the local API: bind 127.0.0.1 only, bounded bodies, JSON/problem replies. */
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { API_BODY_IDLE_MS, API_MAX_CONNECTIONS, API_REQUEST_TIMEOUT_MS } from "../../../../src/studio/domain/apiRules";
import { ApiProblem, type ProblemBody } from "./problem";

export type Handler = (req: http.IncomingMessage, res: http.ServerResponse) => Promise<void>;

/** Headers on every reply; never any Access-Control-* (no CORS, AC-API-02). */
const BASE_HEADERS = { "x-content-type-options": "nosniff", "cache-control": "no-store", "referrer-policy": "no-referrer" } as const;

export class LoopbackServer {
  private server: http.Server | null = null;
  private readonly sockets = new Set<Socket>();

  constructor(private readonly handler: Handler) {}

  get port(): number | null {
    const a = this.server?.address() as AddressInfo | null | undefined;
    return a?.port ?? null;
  }

  get listening(): boolean {
    return !!this.server?.listening;
  }

  /** Listens on 127.0.0.1:port (never 0.0.0.0); rejects with the Node error (EADDRINUSE…) when it cannot. */
  listen(port: number): Promise<void> {
    if (this.server) return Promise.reject(new Error("already listening"));
    // Finite request deadline + socket cap (TECH-03): a caller that opens many sockets or never finishes a body
    // cannot hold the app's resources. Replies (long-polls) are bounded separately (≤ 50 s).
    const server = http.createServer({ requestTimeout: API_REQUEST_TIMEOUT_MS, headersTimeout: 15_000, keepAliveTimeout: 5_000 }, (req, res) => {
      this.handler(req, res).catch(() => {
        if (!res.headersSent) sendProblem(res, new ApiProblem(500, "internal", "Lỗi trong Flow Studio"));
        else res.destroy();
      });
    });
    server.maxConnections = API_MAX_CONNECTIONS;
    server.on("connection", (s) => {
      this.sockets.add(s);
      s.on("close", () => this.sockets.delete(s));
    });
    server.on("clientError", (_e, socket) => {
      if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
    });
    return new Promise((resolve, reject) => {
      const fail = (e: Error) => {
        server.removeListener("listening", ok);
        reject(e);
      };
      const ok = () => {
        server.removeListener("error", fail);
        this.server = server;
        resolve();
      };
      server.once("error", fail);
      server.once("listening", ok);
      server.listen({ host: "127.0.0.1", port, exclusive: true });
    });
  }

  /** Stops accepting and drops open connections (long-polls end at once). */
  async close(): Promise<void> {
    const s = this.server;
    this.server = null;
    if (!s) return;
    const done = new Promise<void>((r) => s.close(() => r()));
    for (const sock of this.sockets) sock.destroy();
    this.sockets.clear();
    await done;
  }
}

export function sendJson(res: http.ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { ...BASE_HEADERS, "content-type": "application/json; charset=utf-8", "content-length": String(data.length), ...headers });
  res.end(data);
}

export function sendText(res: http.ServerResponse, status: number, text: string, type: string, headers: Record<string, string> = {}) {
  const data = Buffer.from(text, "utf8");
  res.writeHead(status, { ...BASE_HEADERS, "content-type": type, "content-length": String(data.length), ...headers });
  res.end(data);
}

export function sendProblem(res: http.ServerResponse, p: ApiProblem, instance?: string) {
  const body: ProblemBody = p.body(instance);
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(p.status, { ...BASE_HEADERS, "content-type": "application/problem+json; charset=utf-8", "content-length": String(data.length), ...p.headers });
  res.end(data);
}

export function sendEmpty(res: http.ServerResponse, status: number, headers: Record<string, string> = {}) {
  res.writeHead(status, { ...BASE_HEADERS, ...headers });
  res.end();
}

/** Streams a file the app saved, with single-range support so players can seek. */
export function sendFile(req: http.IncomingMessage, res: http.ServerResponse, file: { file: string; mime: string; bytes: number; name: string }) {
  const size = file.bytes;
  let start = 0;
  let end = size - 1;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
  const partial = !!(m && (m[1] || m[2]));
  if (partial) {
    if (m![1]) {
      start = Number(m![1]);
      if (m![2]) end = Math.min(Number(m![2]), size - 1);
    } else start = Math.max(0, size - Number(m![2]));
    if (start > end || start >= size) {
      res.writeHead(416, { ...BASE_HEADERS, "content-range": `bytes */${size}` });
      res.end();
      return;
    }
  }
  const safeName = file.name.replace(/[^\w.\- ]+/g, "_");
  res.writeHead(partial ? 206 : 200, {
    ...BASE_HEADERS,
    "content-type": file.mime,
    "content-length": String(end - start + 1),
    "accept-ranges": "bytes",
    "content-disposition": `attachment; filename="${safeName}"`,
    ...(partial ? { "content-range": `bytes ${start}-${end}/${size}` } : {}),
  });
  if (req.method === "HEAD" || size === 0) {
    res.end();
    return;
  }
  const stream = fs.createReadStream(file.file, { start, end });
  stream.on("error", () => res.destroy());
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}

/** Reads a request body into memory, refusing (413) past `max` bytes without buffering the rest. */
export function readBody(req: http.IncomingMessage, max: number, idleMs = API_BODY_IDLE_MS): Promise<Buffer> {
  const declared = Number(req.headers["content-length"] ?? NaN);
  if (Number.isFinite(declared) && declared > max) return Promise.reject(tooLarge(max));
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    const idle = idleTimer(req, idleMs, () => {
      req.removeAllListeners("data");
      reject(stalled(idleMs));
    });
    req.on("data", (c: Buffer) => {
      idle.touch();
      total += c.length;
      if (total > max) {
        idle.stop();
        req.removeAllListeners("data");
        req.resume();
        reject(tooLarge(max));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      idle.stop();
      resolve(Buffer.concat(chunks));
    });
    req.on("error", (e) => {
      idle.stop();
      reject(e);
    });
    req.on("aborted", () => {
      idle.stop();
      reject(new ApiProblem(400, "bad_request", "Kết nối bị ngắt giữa chừng"));
    });
  });
}

/** Drops a request whose body sends nothing for `ms` (API_BODY_IDLE_MS; the socket is destroyed — TECH-03). */
function idleTimer(req: http.IncomingMessage, ms: number, onIdle: () => void) {
  let t: NodeJS.Timeout | null = null;
  const arm = () => {
    if (t) clearTimeout(t);
    t = setTimeout(() => {
      t = null;
      onIdle();
      req.destroy();
    }, ms);
    t.unref?.();
  };
  arm();
  return {
    touch: arm,
    stop: () => {
      if (t) clearTimeout(t);
      t = null;
    },
  };
}

const stalled = (ms: number) => new ApiProblem(408, "request_timeout", "Nội dung gửi lên bị ngừng giữa chừng", `Không nhận được dữ liệu trong ${Math.round(ms / 1000)} giây.`);

/** Streams a request body to a file, refusing past `max` bytes (the partial file is removed). */
export function bodyToFile(req: http.IncomingMessage, file: string, max: number, idleMs = API_BODY_IDLE_MS): Promise<number> {
  const declared = Number(req.headers["content-length"] ?? NaN);
  if (Number.isFinite(declared) && declared > max) return Promise.reject(tooLarge(max));
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(file, { flags: "wx" });
    let total = 0;
    let failed = false;
    const idle = idleTimer(req, idleMs, () => fail(stalled(idleMs)));
    const fail = (e: unknown) => {
      if (failed) return;
      failed = true;
      idle.stop();
      req.unpipe(out);
      req.resume();
      // Windows refuses to delete a file that is still open: remove the partial upload once the writer closed.
      const rm = () => fs.rm(file, { force: true }, () => reject(e));
      if (out.closed) rm();
      else {
        out.once("close", rm);
        out.destroy();
      }
    };
    req.on("data", (c: Buffer) => {
      idle.touch();
      total += c.length;
      if (total > max) fail(tooLarge(max));
    });
    req.on("end", () => idle.stop());
    req.on("aborted", () => fail(new ApiProblem(400, "bad_request", "Kết nối bị ngắt giữa chừng")));
    req.on("error", fail);
    out.on("error", fail);
    out.on("finish", () => {
      idle.stop();
      if (!failed) resolve(total);
    });
    req.pipe(out);
  });
}

function tooLarge(max: number) {
  const mb = max >= 1024 * 1024 ? `${Math.round(max / (1024 * 1024))} MB` : `${Math.round(max / 1024)} KB`;
  return new ApiProblem(413, "too_large", "Nội dung quá lớn", `Tối đa ${mb}.`);
}
