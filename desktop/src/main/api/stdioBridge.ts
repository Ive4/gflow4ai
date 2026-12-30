/**
 * Pure Node 22+ MCP stdio bridge and newline-delimited JSON-RPC framing helpers.
 * Intentionally imports ZERO electron, zod, mcp.ts, or service.ts modules so the standalone
 * `mcp-stdio.mjs` CLI bundle stays tiny (~8 KB) with near-instant startup.
 */
import type { Readable, Writable } from "node:stream";

export const STDIO_DEFAULT_URL = "http://127.0.0.1:47831";
/** Matches MCP_BODY_MAX (28 MiB) so 20 MB base64 image uploads fit over stdio. */
export const STDIO_MAX_LINE_BYTES = 28 * 1024 * 1024;
/** Longer than API_WAIT_MAX_SEC (50 s) so flow_wait_job never times out in the bridge. */
export const STDIO_REQUEST_TIMEOUT_MS = 90_000;
/** Bounded drain timeout on stdin EOF before aborting straggling in-flight requests. */
export const STDIO_DRAIN_TIMEOUT_MS = 5_000;
const STDIO_BATCH_MAX = 10;

export type ParsedStdioArgs =
  | { ok: true; url: string; apiKey: string }
  | { ok: false; help?: boolean | undefined; version?: boolean | undefined; error: string };

/** Normalizes a Flow Studio base or `/mcp` URL; accepts only http: and https:. */
export function normalizeMcpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("服务器地址为空");
  const u = new URL(trimmed);
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error(`不支持的协议：${u.protocol}`);
  }
  const cleanPath = u.pathname.replace(/\/+$/, "");
  u.pathname = cleanPath || "/mcp";
  return u.toString();
}

/**
 * Parses CLI flags and environment variables for `gflow-mcp`.
 * Precedence: `--url` > `GFLOW_API_URL` > `http://127.0.0.1:47831`; `--key` > `GFLOW_API_KEY`.
 */
export function parseStdioArgs(argv: readonly string[], env: NodeJS.ProcessEnv = process.env): ParsedStdioArgs {
  let cliUrl: string | undefined;
  let cliKey: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "-h" || a === "--help") return { ok: false, help: true, error: "" };
    if (a === "-v" || a === "--version") return { ok: false, version: true, error: "" };
    if (a === "--url") {
      const next = argv[++i];
      if (!next) return { ok: false, error: "--url 缺少地址参数" };
      cliUrl = next;
      continue;
    }
    if (a.startsWith("--url=")) {
      const v = a.slice(6);
      if (!v) return { ok: false, error: "--url 缺少地址参数" };
      cliUrl = v;
      continue;
    }
    if (a === "--key") {
      const next = argv[++i];
      if (!next) return { ok: false, error: "--key 缺少密钥参数" };
      cliKey = next;
      continue;
    }
    if (a.startsWith("--key=")) {
      const v = a.slice(6);
      if (!v) return { ok: false, error: "--key 缺少密钥参数" };
      cliKey = v;
      continue;
    }
    return { ok: false, error: `未知参数：${a}` };
  }

  const rawUrl = cliUrl ?? (env.GFLOW_API_URL?.trim() || undefined) ?? STDIO_DEFAULT_URL;
  let url: string;
  try {
    url = normalizeMcpUrl(rawUrl);
  } catch {
    return { ok: false, error: `无效的服务器地址：${rawUrl}` };
  }

  const apiKey = (cliKey ?? (env.GFLOW_API_KEY?.trim() || undefined) ?? "").trim();
  if (!apiKey) {
    return { ok: false, error: "缺少 API 密钥：请设置环境变量 GFLOW_API_KEY 或传入 --key <fsk_...>" };
  }

  return { ok: true, url, apiKey };
}

/**
 * Byte-bounded newline-delimited UTF-8 reader.
 * Splits on raw 0x0a bytes before decoding UTF-8 so multibyte characters across chunks never split,
 * strips trailing `\r`, ignores blank lines, and discards oversized lines until the next `\n` without OOM.
 */
export function createLineReader(
  input: Readable,
  maxLineBytes: number,
  onLine: (line: string) => void,
  onTooLarge: () => void,
): { stop(): void; done: Promise<void> } {
  let chunks: Buffer[] = [];
  let buffered = 0;
  let discarding = false;
  let stopped = false;
  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  const emitBuffer = () => {
    if (!buffered) return;
    let buf = chunks.length === 1 ? chunks[0]! : Buffer.concat(chunks, buffered);
    chunks = [];
    buffered = 0;
    if (buf.length > 0 && buf[buf.length - 1] === 0x0d) {
      buf = buf.subarray(0, buf.length - 1);
    }
    const line = buf.toString("utf8");
    if (line.trim().length > 0) onLine(line);
  };

  const onData = (raw: Buffer | string) => {
    if (stopped) return;
    const buf = typeof raw === "string" ? Buffer.from(raw, "utf8") : raw;
    let offset = 0;
    while (offset < buf.length && !stopped) {
      const nl = buf.indexOf(0x0a, offset);
      const end = nl === -1 ? buf.length : nl;
      const slice = buf.subarray(offset, end);

      if (discarding) {
        if (nl !== -1) {
          discarding = false;
          chunks = [];
          buffered = 0;
        }
      } else if (buffered + slice.length > maxLineBytes) {
        chunks = [];
        buffered = 0;
        onTooLarge();
        if (nl === -1) discarding = true;
      } else {
        if (slice.length > 0) {
          chunks.push(slice);
          buffered += slice.length;
        }
        if (nl !== -1) emitBuffer();
      }

      if (nl === -1) break;
      offset = nl + 1;
    }
  };

  const finish = () => {
    if (stopped) return;
    if (!discarding && buffered > 0) emitBuffer();
    cleanup();
    resolveDone();
  };

  const onError = () => {
    cleanup();
    resolveDone();
  };

  const cleanup = () => {
    stopped = true;
    input.off("data", onData);
    input.off("end", finish);
    input.off("close", onError);
    input.off("error", onError);
  };

  input.on("data", onData);
  input.on("end", finish);
  input.on("close", onError);
  input.on("error", onError);

  return {
    stop() {
      cleanup();
      resolveDone();
    },
    done,
  };
}

/** Serialized, backpressure-aware JSON line writer that traps EPIPE cleanly. */
export function createLineWriter(output: Writable): {
  write(msg: unknown): Promise<void>;
  flush(): Promise<void>;
  isBroken(): boolean;
} {
  let broken = false;
  let chain: Promise<void> = Promise.resolve();

  const onErr = (err: NodeJS.ErrnoException) => {
    if (err.code === "EPIPE" || err.code === "ERR_STREAM_DESTROYED") {
      broken = true;
      return;
    }
    broken = true;
  };
  output.on("error", onErr);
  output.on("close", () => {
    broken = true;
  });

  const writeOne = (payload: string): Promise<void> => {
    if (broken || output.destroyed || output.writableEnded) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let ok = false;
      try {
        ok = output.write(payload, "utf8");
      } catch {
        broken = true;
        resolve();
        return;
      }
      if (ok) {
        resolve();
        return;
      }
      const done = () => {
        output.off("drain", done);
        output.off("close", done);
        output.off("error", done);
        resolve();
      };
      output.once("drain", done);
      output.once("close", done);
      output.once("error", done);
    });
  };

  return {
    write(msg: unknown): Promise<void> {
      const payload = JSON.stringify(msg) + "\n";
      chain = chain.then(() => writeOne(payload));
      return chain;
    },
    flush(): Promise<void> {
      return chain;
    },
    isBroken(): boolean {
      return broken;
    },
  };
}

export type JsonRpcId = string | number;

export interface ParsedLineMeta {
  isBatch: boolean;
  requestIds: JsonRpcId[];
  cancelIds: JsonRpcId[];
  onlyCancelNotifications: boolean;
  initIds: JsonRpcId[];
  ignore: boolean;
  immediateError?: { code: number; message: string } | undefined;
}

/** Inspects a parsed JSON-RPC line for request IDs, cancellations, initialize calls, and local validation errors. */
export function inspectRpcLine(raw: string): { parsed?: unknown; meta: ParsedLineMeta } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      meta: { isBatch: false, requestIds: [], cancelIds: [], onlyCancelNotifications: false, initIds: [], ignore: false, immediateError: { code: -32700, message: "Parse error" } },
    };
  }
  const isBatch = Array.isArray(parsed);
  const items = (isBatch ? parsed : [parsed]) as unknown[];
  if (!items.length) {
    return {
      parsed,
      meta: { isBatch, requestIds: [], cancelIds: [], onlyCancelNotifications: false, initIds: [], ignore: false, immediateError: { code: -32600, message: "Invalid Request" } },
    };
  }
  if (items.length > STDIO_BATCH_MAX) {
    return {
      parsed,
      meta: {
        isBatch,
        requestIds: [],
        cancelIds: [],
        onlyCancelNotifications: false,
        initIds: [],
        ignore: false,
        immediateError: { code: -32600, message: `Batch too large: at most ${STDIO_BATCH_MAX} messages per request` },
      },
    };
  }
  if (!isBatch) {
    const m = items[0] as Record<string, unknown> | null;
    if (!m || typeof m !== "object" || m.jsonrpc !== "2.0") {
      return {
        parsed,
        meta: { isBatch: false, requestIds: [], cancelIds: [], onlyCancelNotifications: false, initIds: [], ignore: false, immediateError: { code: -32600, message: "Invalid Request" } },
      };
    }
    if (typeof m.method !== "string") {
      return {
        parsed,
        meta: { isBatch: false, requestIds: [], cancelIds: [], onlyCancelNotifications: false, initIds: [], ignore: true },
      };
    }
  }

  const requestIds: JsonRpcId[] = [];
  const cancelIds: JsonRpcId[] = [];
  const initIds: JsonRpcId[] = [];
  let nonCancelCount = 0;

  for (const item of items) {
    if (!item || typeof item !== "object") {
      nonCancelCount++;
      continue;
    }
    const m = item as Record<string, unknown>;
    if (m.jsonrpc !== "2.0") {
      nonCancelCount++;
      continue;
    }
    if (typeof m.method !== "string") continue;
    const isReq = typeof m.id === "string" || typeof m.id === "number";
    if (!isReq && m.method === "notifications/cancelled") {
      const reqId = (m.params as { requestId?: unknown } | undefined)?.requestId;
      if (typeof reqId === "string" || typeof reqId === "number") cancelIds.push(reqId);
      continue;
    }
    nonCancelCount++;
    if (isReq) {
      const id = m.id as JsonRpcId;
      requestIds.push(id);
      if (m.method === "initialize") initIds.push(id);
    }
  }

  return {
    parsed,
    meta: {
      isBatch,
      requestIds,
      cancelIds,
      onlyCancelNotifications: cancelIds.length > 0 && nonCancelCount === 0,
      initIds,
      ignore: false,
    },
  };
}

export function makeRpcError(id: JsonRpcId | null, code: number, message: string, data?: unknown) {
  return { jsonrpc: "2.0", id, error: { code, message, ...(data !== undefined ? { data } : {}) } };
}

export function filterCancelledResponse(response: unknown, isBatch: boolean, cancelled: Set<JsonRpcId>): unknown | null {
  if (!isBatch) {
    const id = (response as { id?: unknown } | null)?.id;
    if ((typeof id === "string" || typeof id === "number") && cancelled.has(id)) return null;
    return response;
  }
  if (!Array.isArray(response)) return response;
  const kept = response.filter((item) => {
    const id = (item as { id?: unknown } | null)?.id;
    return !((typeof id === "string" || typeof id === "number") && cancelled.has(id));
  });
  return kept.length ? kept : null;
}

export interface StdioBridgeOptions {
  url: string;
  apiKey: string;
  fetch?: typeof fetch | undefined;
  signal?: AbortSignal | undefined;
  stderr?: Writable | undefined;
  maxLineBytes?: number | undefined;
  requestTimeoutMs?: number | undefined;
  drainTimeoutMs?: number | undefined;
}

function tryJson(text: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function isJsonRpcErrorPayload(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0 && v.every(isJsonRpcErrorPayload);
  return !!v && typeof v === "object" && (v as Record<string, unknown>).jsonrpc === "2.0" && "error" in (v as Record<string, unknown>);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
  });
}

/**
 * Bridges newline-delimited JSON-RPC 2.0 over stdio to a running Flow Studio Streamable HTTP `/mcp` server.
 * Never writes anything except JSON-RPC responses to `output` (all diagnostics go to `stderr`).
 */
export async function bridgeStdio(
  opts: StdioBridgeOptions,
  input: Readable = process.stdin,
  output: Writable = process.stdout,
): Promise<void> {
  const mcpUrl = normalizeMcpUrl(opts.url);
  const fetchFn = opts.fetch ?? globalThis.fetch;
  const stderr = opts.stderr ?? process.stderr;
  const maxLineBytes = opts.maxLineBytes ?? STDIO_MAX_LINE_BYTES;
  const requestTimeoutMs = opts.requestTimeoutMs ?? STDIO_REQUEST_TIMEOUT_MS;
  const drainTimeoutMs = opts.drainTimeoutMs ?? STDIO_DRAIN_TIMEOUT_MS;

  const writer = createLineWriter(output);
  const inflight = new Map<JsonRpcId, AbortController>();
  const cancelled = new Set<JsonRpcId>();
  const active = new Set<Promise<void>>();
  let protocolVersion: string | null = null;

  const logErr = (msg: string) => {
    try {
      if (!stderr.destroyed && !stderr.writableEnded) stderr.write(`[gflow-mcp] ${msg}\n`);
    } catch {
      /* ignore stderr errors */
    }
  };

  const emitFailure = (meta: ParsedLineMeta, code: number, message: string, data?: unknown) => {
    const remaining = meta.requestIds.filter((id) => !cancelled.has(id));
    if (!remaining.length) {
      logErr(`${message} (${code})`);
      return;
    }
    if (meta.isBatch) {
      void writer.write(remaining.map((id) => makeRpcError(id, code, message, data)));
    } else {
      void writer.write(makeRpcError(remaining[0]!, code, message, data));
    }
  };

  const captureProtocolVersion = (reply: unknown, initIds: JsonRpcId[], isBatch: boolean) => {
    if (!initIds.length) return;
    const list = isBatch && Array.isArray(reply) ? reply : [reply];
    for (const item of list) {
      const o = item as { id?: unknown; result?: { protocolVersion?: unknown } } | null;
      if (o && (typeof o.id === "string" || typeof o.id === "number") && initIds.includes(o.id)) {
        const pv = o.result?.protocolVersion;
        if (typeof pv === "string" && pv) protocolVersion = pv;
      }
    }
  };

  const handleLine = (line: string) => {
    const { meta } = inspectRpcLine(line);
    if (meta.immediateError) {
      void writer.write(makeRpcError(null, meta.immediateError.code, meta.immediateError.message));
      return;
    }
    for (const cid of meta.cancelIds) {
      const target = inflight.get(cid);
      if (target) {
        cancelled.add(cid);
        target.abort();
      }
    }
    if (meta.onlyCancelNotifications || meta.ignore) return;

    const ac = new AbortController();
    const onOuterAbort = () => ac.abort();
    if (opts.signal) {
      if (opts.signal.aborted) {
        ac.abort();
        return;
      }
      opts.signal.addEventListener("abort", onOuterAbort, { once: true });
    }
    for (const id of meta.requestIds) inflight.set(id, ac);

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      ac.abort();
    }, requestTimeoutMs);
    timer.unref?.();

    const task = (async () => {
      try {
        const headers: Record<string, string> = {
          "content-type": "application/json",
          accept: "application/json",
          authorization: `Bearer ${opts.apiKey}`,
        };
        if (protocolVersion) headers["mcp-protocol-version"] = protocolVersion;

        const res = await fetchFn(mcpUrl, {
          method: "POST",
          headers,
          body: line,
          signal: ac.signal,
        });

        if (meta.requestIds.length > 0 && meta.requestIds.every((id) => cancelled.has(id))) return;
        if (res.status === 202) return;

        const text = await res.text();
        if (res.status === 200) {
          let reply: unknown;
          try {
            reply = JSON.parse(text);
          } catch {
            emitFailure(meta, -32000, "Flow Studio 返回了无效 JSON", { status: 200 });
            return;
          }
          captureProtocolVersion(reply, meta.initIds, meta.isBatch);
          const filtered = filterCancelledResponse(reply, meta.isBatch, cancelled);
          if (filtered !== null) await writer.write(filtered);
          return;
        }

        const parsedBody = tryJson(text);
        if (res.status === 400 && isJsonRpcErrorPayload(parsedBody)) {
          await writer.write(parsedBody);
          return;
        }
        if (res.status === 401) {
          emitFailure(meta, -32001, "认证失败：API 密钥无效或已吊销", parsedBody ?? { status: 401 });
          return;
        }
        if (res.status === 403) {
          const title = typeof parsedBody?.title === "string" ? parsedBody.title : "无权限访问";
          emitFailure(meta, -32003, title, parsedBody ?? { status: 403 });
          return;
        }
        if (res.status === 429) {
          const title = typeof parsedBody?.title === "string" ? parsedBody.title : "请求过于频繁";
          const retryAfter = res.headers.get("retry-after");
          emitFailure(meta, -32029, title, { ...(parsedBody ?? { status: 429 }), ...(retryAfter ? { retryAfter } : {}) });
          return;
        }
        const title = typeof parsedBody?.title === "string" ? parsedBody.title : res.statusText || "Error";
        emitFailure(meta, -32000, `Flow Studio HTTP ${res.status}: ${title}`, parsedBody ?? { status: res.status });
      } catch {
        if (opts.signal?.aborted) return;
        if (meta.requestIds.length > 0 && meta.requestIds.every((id) => cancelled.has(id))) return;
        if (timedOut) {
          emitFailure(meta, -32000, "连接 Flow Studio 超时", { code: "timeout", url: mcpUrl });
        } else {
          emitFailure(meta, -32000, "无法连接到 Flow Studio，请确认桌面端已启动并开启本地 API 服务器", { code: "connection_refused", url: mcpUrl });
        }
      } finally {
        clearTimeout(timer);
        opts.signal?.removeEventListener("abort", onOuterAbort);
        for (const id of meta.requestIds) {
          if (inflight.get(id) === ac) inflight.delete(id);
          cancelled.delete(id);
        }
      }
    })();

    active.add(task);
    void task.finally(() => active.delete(task));
  };

  const reader = createLineReader(
    input,
    maxLineBytes,
    handleLine,
    () => {
      void writer.write(makeRpcError(null, -32600, "Message too large"));
    },
  );

  const onSignalAbort = () => {
    reader.stop();
    for (const ac of inflight.values()) ac.abort();
  };
  if (opts.signal) {
    if (opts.signal.aborted) {
      onSignalAbort();
      return;
    }
    opts.signal.addEventListener("abort", onSignalAbort, { once: true });
  }

  try {
    await reader.done;
    if (active.size > 0 && !opts.signal?.aborted) {
      await Promise.race([Promise.allSettled([...active]), sleep(drainTimeoutMs)]);
    }
    if (active.size > 0) {
      for (const ac of inflight.values()) ac.abort();
      await Promise.allSettled([...active]);
    }
    await writer.flush();
  } finally {
    opts.signal?.removeEventListener("abort", onSignalAbort);
  }
}
