/**
 * MCP stdio transport: supports both in-process execution (`serveStdio`, sharing `handleMcpText` directly
 * with zero HTTP overhead) and standalone CLI bridge mode (`bridgeStdio`, re-exported from `./stdioBridge`).
 */
import type { Readable, Writable } from "node:stream";
import { handleMcpText, type McpCoreCtx } from "./mcp";
import {
  bridgeStdio,
  createLineReader,
  createLineWriter,
  filterCancelledResponse,
  inspectRpcLine,
  makeRpcError,
  normalizeMcpUrl,
  parseStdioArgs,
  STDIO_DEFAULT_URL,
  STDIO_DRAIN_TIMEOUT_MS,
  STDIO_MAX_LINE_BYTES,
  STDIO_REQUEST_TIMEOUT_MS,
  type JsonRpcId,
  type ParsedStdioArgs,
  type StdioBridgeOptions,
} from "./stdioBridge";

export {
  bridgeStdio,
  normalizeMcpUrl,
  parseStdioArgs,
  STDIO_DEFAULT_URL,
  STDIO_DRAIN_TIMEOUT_MS,
  STDIO_MAX_LINE_BYTES,
  STDIO_REQUEST_TIMEOUT_MS,
  type ParsedStdioArgs,
  type StdioBridgeOptions,
};

export interface StdioServerOptions {
  /** Transport-agnostic MCP context (a per-request AbortSignal is injected automatically). */
  ctx: Omit<McpCoreCtx, "signal">;
  signal?: AbortSignal | undefined;
  maxLineBytes?: number | undefined;
  drainTimeoutMs?: number | undefined;
  onAudit?: ((label: string) => void) | undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
  });
}

/**
 * Serves MCP directly over newline-delimited JSON-RPC 2.0 streams using the shared `handleMcpText` dispatcher.
 * Supports non-blocking concurrent requests, `notifications/cancelled`, batches, and clean EOF draining.
 */
export async function serveStdio(
  opts: StdioServerOptions,
  input: Readable = process.stdin,
  output: Writable = process.stdout,
): Promise<void> {
  const maxLineBytes = opts.maxLineBytes ?? STDIO_MAX_LINE_BYTES;
  const drainTimeoutMs = opts.drainTimeoutMs ?? STDIO_DRAIN_TIMEOUT_MS;
  const writer = createLineWriter(output);
  const inflight = new Map<JsonRpcId, AbortController>();
  const cancelled = new Set<JsonRpcId>();
  const active = new Set<Promise<void>>();

  const handleLine = (line: string) => {
    const { meta } = inspectRpcLine(line);
    for (const cid of meta.cancelIds) {
      const target = inflight.get(cid);
      if (target) {
        cancelled.add(cid);
        target.abort();
      }
    }
    if (meta.onlyCancelNotifications) {
      opts.onAudit?.("notifications/cancelled");
      return;
    }
    if (meta.ignore) return;

    const lineController = new AbortController();
    const idControllers = new Map<JsonRpcId, AbortController>();
    const onOuterAbort = () => {
      lineController.abort();
      for (const c of idControllers.values()) c.abort();
    };
    if (opts.signal) {
      if (opts.signal.aborted) {
        onOuterAbort();
        return;
      }
      opts.signal.addEventListener("abort", onOuterAbort, { once: true });
    }
    for (const id of meta.requestIds) {
      const ac = new AbortController();
      idControllers.set(id, ac);
      inflight.set(id, ac);
    }

    const task = (async () => {
      try {
        const res = await handleMcpText(
          { ...opts.ctx, signal: lineController.signal },
          line,
          { signalFor: (id) => idControllers.get(id)?.signal ?? lineController.signal },
        );
        opts.onAudit?.(res.auditLabel);
        if (res.response !== null && !opts.signal?.aborted) {
          const filtered = filterCancelledResponse(res.response, meta.isBatch, cancelled);
          if (filtered !== null) await writer.write(filtered);
        }
      } finally {
        opts.signal?.removeEventListener("abort", onOuterAbort);
        for (const [id, ac] of idControllers) {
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
