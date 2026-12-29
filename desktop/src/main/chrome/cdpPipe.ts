/**
 * Minimal Chrome DevTools Protocol client over `--remote-debugging-pipe`
 * (fd 3 = Chrome reads our commands, fd 4 = Chrome writes replies/events; messages end with NUL).
 * No TCP port is ever opened, so no other process can attach to the profile.
 */
import { EventEmitter } from "node:events";
import type { Readable, Writable } from "node:stream";

export interface CdpEvent {
  method: string;
  params: Record<string, unknown>;
  sessionId?: string | undefined;
}

export class CdpError extends Error {
  constructor(
    message: string,
    readonly code?: number,
  ) {
    super(message);
    this.name = "CdpError";
  }
}

interface Pending {
  method: string;
  resolve(v: unknown): void;
  reject(e: Error): void;
  timer: ReturnType<typeof setTimeout>;
}

const MAX_MESSAGE_BYTES = 64 * 1024 * 1024;

export class CdpPipe extends EventEmitter {
  private seq = 0;
  private readonly pending = new Map<number, Pending>();
  private chunks: Buffer[] = [];
  private buffered = 0;
  private closedWith: Error | null = null;

  constructor(
    private readonly out: Writable,
    input: Readable,
    private readonly defaultTimeoutMs = 15_000,
  ) {
    super();
    input.on("data", (chunk: Buffer) => this.onData(chunk));
    input.on("close", () => this.dispose(new CdpError("Chrome đã đóng kết nối điều khiển")));
    input.on("error", (e: Error) => this.dispose(new CdpError(`Lỗi kết nối Chrome: ${e.message}`)));
    out.on("error", (e: Error) => this.dispose(new CdpError(`Lỗi kết nối Chrome: ${e.message}`)));
  }

  get closed(): boolean {
    return this.closedWith !== null;
  }

  send<T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}, sessionId?: string, timeoutMs?: number): Promise<T> {
    if (this.closedWith) return Promise.reject(this.closedWith);
    const id = ++this.seq;
    const msg = JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params });
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new CdpError(`Chrome không trả lời ${method} kịp`));
      }, timeoutMs ?? this.defaultTimeoutMs);
      this.pending.set(id, { method, resolve: resolve as (v: unknown) => void, reject, timer });
      this.out.write(`${msg}\0`, (err) => {
        if (err) this.fail(id, new CdpError(`Không gửi được lệnh tới Chrome: ${err.message}`));
      });
    });
  }

  dispose(reason: Error = new CdpError("Đã đóng kết nối Chrome")): void {
    if (this.closedWith) return;
    this.closedWith = reason;
    for (const [id, p] of this.pending) {
      clearTimeout(p.timer);
      p.reject(reason);
      this.pending.delete(id);
    }
    this.chunks = [];
    this.emit("close", reason);
  }

  private fail(id: number, e: Error) {
    const p = this.pending.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    this.pending.delete(id);
    p.reject(e);
  }

  private onData(chunk: Buffer) {
    let start = 0;
    let end = chunk.indexOf(0, start);
    while (end !== -1) {
      const part = chunk.subarray(start, end);
      const raw = this.chunks.length ? Buffer.concat([...this.chunks, part]).toString("utf8") : part.toString("utf8");
      this.chunks = [];
      this.buffered = 0;
      this.dispatch(raw);
      start = end + 1;
      end = chunk.indexOf(0, start);
    }
    if (start < chunk.length) {
      const rest = chunk.subarray(start);
      this.buffered += rest.length;
      if (this.buffered > MAX_MESSAGE_BYTES) {
        this.dispose(new CdpError("Tin nhắn từ Chrome quá lớn"));
        return;
      }
      this.chunks.push(Buffer.from(rest));
    }
  }

  private dispatch(raw: string) {
    let m: { id?: number; result?: unknown; error?: { message?: string; code?: number }; method?: string; params?: Record<string, unknown>; sessionId?: string };
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (typeof m.id === "number") {
      const p = this.pending.get(m.id);
      if (!p) return;
      clearTimeout(p.timer);
      this.pending.delete(m.id);
      if (m.error) p.reject(new CdpError(m.error.message ?? `${p.method} thất bại`, m.error.code));
      else p.resolve(m.result ?? {});
      return;
    }
    if (typeof m.method === "string") {
      const ev: CdpEvent = { method: m.method, params: m.params ?? {}, sessionId: m.sessionId };
      this.emit("event", ev);
    }
  }
}
