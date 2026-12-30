/**
 * MCP stdio transport tests: covers CLI arg parsing, URL normalization, in-process `serveStdio`,
 * and loopback HTTP forwarding `bridgeStdio` (including concurrency, cancellation, error mapping,
 * ECONNREFUSED recovery, oversized lines, batches, and zero stdout contamination).
 */
import net from "node:net";
import path from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { MCP_TOOLS } from "../../src/studio/domain/agentGuide";
import { MCP_BATCH_MAX } from "../src/main/api/mcp";
import { bridgeStdio, normalizeMcpUrl, parseStdioArgs, serveStdio, STDIO_DEFAULT_URL } from "../src/main/api/stdio";
import { apiHarness, type Harness } from "./apiHarness";

const hs: Harness[] = [];
async function setup() {
  const h = await apiHarness();
  hs.push(h);
  await h.profile();
  return h;
}
afterEach(async () => {
  for (const h of hs.splice(0)) await h.close();
});

/** Helper wrapping PassThrough streams to send newline-delimited JSON-RPC messages and read parsed replies. */
function stdioPair() {
  const input = new PassThrough();
  const output = new PassThrough();
  const stderr = new PassThrough();
  const lines: string[] = [];
  let buf = "";
  const waiters: ((line: string) => void)[] = [];

  output.on("data", (chunk: Buffer) => {
    buf += chunk.toString("utf8");
    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      const w = waiters.shift();
      if (w) w(line);
      else lines.push(line);
    }
  });

  const stderrChunks: string[] = [];
  stderr.on("data", (c: Buffer) => stderrChunks.push(c.toString("utf8")));

  const send = (obj: unknown) => {
    input.write(JSON.stringify(obj) + "\n");
  };
  const sendRaw = (raw: string) => {
    input.write(raw);
  };
  const nextLine = (timeoutMs = 5000): Promise<string> => {
    if (lines.length) return Promise.resolve(lines.shift()!);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        const idx = waiters.indexOf(onLine);
        if (idx >= 0) waiters.splice(idx, 1);
        reject(new Error("timed out waiting for stdout line"));
      }, timeoutMs);
      const onLine = (line: string) => {
        clearTimeout(t);
        resolve(line);
      };
      waiters.push(onLine);
    });
  };
  const nextJson = async (timeoutMs = 5000): Promise<any> => JSON.parse(await nextLine(timeoutMs));
  const pendingCount = () => lines.length;
  const stderrText = () => stderrChunks.join("");

  return { input, output, stderr, send, sendRaw, nextLine, nextJson, pendingCount, stderrText };
}

describe("parseStdioArgs & normalizeMcpUrl", () => {
  it("normalizes base URLs and /mcp paths, and rejects non-HTTP schemes", () => {
    expect(normalizeMcpUrl("http://127.0.0.1:47831")).toBe("http://127.0.0.1:47831/mcp");
    expect(normalizeMcpUrl("http://127.0.0.1:47831/")).toBe("http://127.0.0.1:47831/mcp");
    expect(normalizeMcpUrl("http://127.0.0.1:47831/mcp")).toBe("http://127.0.0.1:47831/mcp");
    expect(normalizeMcpUrl("https://flow.example.com/mcp/")).toBe("https://flow.example.com/mcp");
    expect(() => normalizeMcpUrl("ftp://example.com")).toThrow();
    expect(() => normalizeMcpUrl("not-a-url")).toThrow();
  });

  it("enforces CLI > env > default precedence and requires an API key", () => {
    expect(parseStdioArgs(["--help"], {})).toMatchObject({ ok: false, help: true });
    expect(parseStdioArgs(["-v"], {})).toMatchObject({ ok: false, version: true });
    expect(parseStdioArgs([], {})).toMatchObject({ ok: false });
    expect(parseStdioArgs([], { GFLOW_API_KEY: "fsk_envkey" })).toEqual({
      ok: true,
      url: `${STDIO_DEFAULT_URL}/mcp`,
      apiKey: "fsk_envkey",
    });
    expect(parseStdioArgs([], { GFLOW_API_URL: "http://127.0.0.1:50000", GFLOW_API_KEY: "fsk_envkey" })).toEqual({
      ok: true,
      url: "http://127.0.0.1:50000/mcp",
      apiKey: "fsk_envkey",
    });
    expect(
      parseStdioArgs(["--url", "https://flow.example.com", "--key=fsk_clikey"], {
        GFLOW_API_URL: "http://127.0.0.1:50000",
        GFLOW_API_KEY: "fsk_envkey",
      }),
    ).toEqual({
      ok: true,
      url: "https://flow.example.com/mcp",
      apiKey: "fsk_clikey",
    });
    expect(parseStdioArgs(["--url=http://127.0.0.1:47831", "--bogus"], { GFLOW_API_KEY: "fsk_a" })).toMatchObject({ ok: false });
  });
});

describe("serveStdio (in-process MCP over stdio)", () => {
  it("handles initialize, 26 tools, tool calls, scope/owner errors, batches, blank lines, parse/oversized errors, and EOF drain", async () => {
    const h = await setup();
    const k = h.key(["read", "generate"]);
    const other = h.key(["read", "generate"]);
    const io = stdioPair();
    const audits: string[] = [];

    const done = serveStdio(
      {
        ctx: {
          caller: { keyId: k.id, owner: k.owner, name: "stdio-test", scopes: ["read", "generate"], dailyCap: 0, transport: "mcp" },
          ops: h.svc.api.ops,
          version: "9.9.9-test",
          guide: () => h.svc.api.guide(),
          privateDirs: () => [h.dataDir, h.svc.libraryDir()],
          uploadDir: path.join(h.dataDir, "api-uploads"),
          decorate: (v) => v,
        },
        maxLineBytes: 4096,
        onAudit: (label) => audits.push(label),
      },
      io.input,
      io.output,
    );

    // Blank lines and notifications emit nothing.
    io.sendRaw("\n   \r\n");
    io.send({ jsonrpc: "2.0", method: "notifications/initialized" });

    // Initialize + tools/list.
    io.send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-11-25" } });
    const init = await io.nextJson();
    expect(init).toMatchObject({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-11-25", serverInfo: { name: "flow-studio" } } });

    io.send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const list = await io.nextJson();
    expect(list.result.tools).toHaveLength(26);
    expect(list.result.tools.map((t: { name: string }) => t.name)).toEqual(MCP_TOOLS.map(([n]) => n));

    // Tool call (flow_status + scope error + owner isolation error).
    io.send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "flow_status", arguments: {} } });
    expect((await io.nextJson()).result.structuredContent.profiles.total).toBe(1);

    io.send({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "flow_delete_character", arguments: { character_id: "c-1" } } });
    expect((await io.nextJson()).result).toMatchObject({ isError: true, structuredContent: { code: "forbidden" } });

    const theirs = h.doneJob(other.owner, {});
    io.send({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "flow_get_job", arguments: { job_id: theirs.job.id } } });
    expect((await io.nextJson()).result).toMatchObject({ isError: true, structuredContent: { code: "not_found" } });

    // Batch (valid + >10 refused).
    io.send([
      { jsonrpc: "2.0", id: "b1", method: "ping" },
      { jsonrpc: "2.0", id: "b2", method: "ping" },
    ]);
    const batchOk = await io.nextJson();
    expect(batchOk).toEqual([
      { jsonrpc: "2.0", id: "b1", result: {} },
      { jsonrpc: "2.0", id: "b2", result: {} },
    ]);

    io.send(Array.from({ length: MCP_BATCH_MAX + 1 }, (_, i) => ({ jsonrpc: "2.0", id: i + 1, method: "ping" })));
    expect((await io.nextJson()).error.code).toBe(-32600);

    // Malformed JSON -> -32700.
    io.sendRaw("{not valid json\n");
    expect((await io.nextJson()).error.code).toBe(-32700);

    // Oversized line -> -32600 and stream stays healthy for next message!
    io.sendRaw("x".repeat(5000) + "\n");
    expect((await io.nextJson()).error).toMatchObject({ code: -32600, message: "Message too large" });

    io.send({ jsonrpc: "2.0", id: 0, method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: 0, result: {} });

    // EOF drains cleanly.
    io.input.end();
    await done;
    expect(audits).toContain("tools/call flow_delete_character · 错误");
    expect(io.pendingCount()).toBe(0);
  });

  it("handles concurrent requests non-blockingly and aborts flow_wait_job via notifications/cancelled", async () => {
    const h = await setup();
    const k = h.key(["read", "generate"]);
    const io = stdioPair();
    const done = serveStdio(
      {
        ctx: {
          caller: { keyId: k.id, owner: k.owner, name: "stdio-cancel", scopes: ["read", "generate"], dailyCap: 0, transport: "mcp" },
          ops: h.svc.api.ops,
          version: "9.9.9-test",
          guide: () => h.svc.api.guide(),
          privateDirs: () => [h.dataDir, h.svc.libraryDir()],
          uploadDir: path.join(h.dataDir, "api-uploads"),
          decorate: (v) => v,
        },
      },
      io.input,
      io.output,
    );

    io.send({
      jsonrpc: "2.0",
      id: "gen",
      method: "tools/call",
      params: { name: "flow_generate", arguments: { mode: "image", model: "nano-banana-2.1", prompt: "星空", aspect: "1:1", count: 1, request_id: "stdio-1" } },
    });
    const jobId = (await io.nextJson()).result.structuredContent.id as string;

    // Start a long wait, then immediately send ping -> ping replies while wait is still running!
    io.send({ jsonrpc: "2.0", id: "wait-1", method: "tools/call", params: { name: "flow_wait_job", arguments: { job_id: jobId, timeout_sec: 30 } } });
    io.send({ jsonrpc: "2.0", id: "ping-1", method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: "ping-1", result: {} });

    // Cancel wait-1 -> should NOT emit any reply for wait-1, and EOF exits promptly!
    io.send({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: "wait-1", reason: "user_cancelled" } });
    await new Promise((r) => setTimeout(r, 80));
    io.send({ jsonrpc: "2.0", id: "ping-2", method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: "ping-2", result: {} });

    const t0 = Date.now();
    io.input.end();
    await done;
    expect(Date.now() - t0).toBeLessThan(1500);
    expect(io.pendingCount()).toBe(0);
  });
});

describe("bridgeStdio (loopback HTTP bridge)", () => {
  it("forwards full MCP flow, attaches MCP-Protocol-Version, preserves signed downloadUrl, and aborts wait on notifications/cancelled", async () => {
    const h = await setup();
    const k = h.key(["read", "generate", "characters"]);
    const io = stdioPair();
    const seenVersions: (string | null)[] = [];
    const seenOrigins: (string | null)[] = [];

    const wrappedFetch: typeof fetch = (input, init) => {
      const hdrs = new Headers(init?.headers);
      seenVersions.push(hdrs.get("mcp-protocol-version"));
      seenOrigins.push(hdrs.get("origin"));
      return fetch(input, init);
    };

    const done = bridgeStdio(
      {
        url: `http://127.0.0.1:${h.port}`,
        apiKey: k.key,
        fetch: wrappedFetch,
        stderr: io.stderr,
      },
      io.input,
      io.output,
    );

    // Initialize captures negotiated protocolVersion.
    io.send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
    const init = await io.nextJson();
    expect(init.result.protocolVersion).toBe("2025-06-18");

    // Notification returns HTTP 202 -> nothing emitted to stdout.
    io.send({ jsonrpc: "2.0", method: "notifications/initialized" });

    // tools/list sends captured MCP-Protocol-Version and returns all 26 tools.
    io.send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const list = await io.nextJson();
    expect(list.result.tools).toHaveLength(26);
    expect(seenVersions[0]).toBeNull();
    expect(seenVersions[2]).toBe("2025-06-18");
    expect(seenOrigins.every((o) => o === null)).toBe(true);

    // Signed downloadUrl survives bridge round-trip.
    const { job } = h.doneJob(k.owner, {});
    io.send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "flow_get_job", arguments: { job_id: job.id } } });
    const got = await io.nextJson();
    expect(got.result.structuredContent.outputs[0].downloadUrl).toContain(`http://127.0.0.1:${h.port}/v1/outputs/`);

    // Create a queued job, long-poll wait, send ping concurrently, then cancel the long-poll.
    io.send({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "flow_generate", arguments: { mode: "image", model: "nano-banana-2.1", prompt: "灯塔", aspect: "1:1", count: 1, request_id: "bridge-1" } },
    });
    const qid = (await io.nextJson()).result.structuredContent.id as string;
    io.send({ jsonrpc: "2.0", id: "wait-b", method: "tools/call", params: { name: "flow_wait_job", arguments: { job_id: qid, timeout_sec: 30 } } });
    io.send({ jsonrpc: "2.0", id: "ping-b", method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: "ping-b", result: {} });

    io.send({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: "wait-b" } });
    await new Promise((r) => setTimeout(r, 80));
    io.send({ jsonrpc: "2.0", id: "ping-b2", method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: "ping-b2", result: {} });

    const t0 = Date.now();
    io.input.end();
    await done;
    expect(Date.now() - t0).toBeLessThan(1500);
    expect(io.pendingCount()).toBe(0);
  });

  it("maps HTTP 401/403/429 and ECONNREFUSED cleanly without crashing, and recovers when Flow Studio starts", async () => {
    // Pick a currently-unused port so the first call gets ECONNREFUSED.
    const freePort = await new Promise<number>((resolve) => {
      const s = net.createServer().listen(0, "127.0.0.1", () => {
        const p = (s.address() as net.AddressInfo).port;
        s.close(() => resolve(p));
      });
    });

    const h = await setup();
    await h.svc.api.stop();
    const k = h.key(["read"]);

    const io = stdioPair();
    const done = bridgeStdio(
      {
        url: `http://127.0.0.1:${freePort}`,
        apiKey: k.key,
        stderr: io.stderr,
      },
      io.input,
      io.output,
    );

    // 1. Server is down -> ECONNREFUSED mapped to clean JSON-RPC error; bridge stays alive!
    io.send({ jsonrpc: "2.0", id: "down-1", method: "ping" });
    const down = await io.nextJson();
    expect(down).toMatchObject({
      jsonrpc: "2.0",
      id: "down-1",
      error: { code: -32000, data: { code: "connection_refused" } },
    });

    // 2. Start Flow Studio on that port -> bridge recovers automatically!
    await h.svc.api.listenForTest(freePort);
    io.send({ jsonrpc: "2.0", id: "up-1", method: "ping" });
    expect(await io.nextJson()).toEqual({ jsonrpc: "2.0", id: "up-1", result: {} });

    // 3. Revoke key -> HTTP 401 mapped to -32001 (both single and batch).
    h.svc.api.revokeKey(k.id);
    io.send({ jsonrpc: "2.0", id: "auth-1", method: "ping" });
    expect((await io.nextJson()).error.code).toBe(-32001);

    io.send([
      { jsonrpc: "2.0", id: "ba-1", method: "ping" },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: "ba-2", method: "ping" },
    ]);
    const batchAuth = await io.nextJson();
    expect(batchAuth).toHaveLength(2);
    expect(batchAuth[0]).toMatchObject({ id: "ba-1", error: { code: -32001 } });
    expect(batchAuth[1]).toMatchObject({ id: "ba-2", error: { code: -32001 } });

    // Notification-only failure logs to stderr and writes nothing to stdout.
    io.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    await new Promise((r) => setTimeout(r, 80));
    expect(io.pendingCount()).toBe(0);
    expect(io.stderrText()).toContain("-32001");

    io.input.end();
    await done;
  });

  it("maps synthetic HTTP 403 and 429 (with Retry-After) cleanly", async () => {
    let mode: 403 | 429 = 403;
    const fakeFetch: typeof fetch = async () =>
      mode === 403
        ? new Response(JSON.stringify({ code: "remote_not_allowed", title: "此密钥仅限本机使用", status: 403 }), { status: 403, headers: { "content-type": "application/problem+json" } })
        : new Response(JSON.stringify({ code: "rate_limited", title: "请求过于频繁", status: 429 }), { status: 429, headers: { "content-type": "application/problem+json", "retry-after": "12" } });

    const io = stdioPair();
    const done = bridgeStdio({ url: "http://127.0.0.1:47831", apiKey: "fsk_dummy", fetch: fakeFetch, stderr: io.stderr }, io.input, io.output);

    io.send({ jsonrpc: "2.0", id: 1, method: "ping" });
    expect(await io.nextJson()).toMatchObject({ id: 1, error: { code: -32003, message: "此密钥仅限本机使用" } });

    mode = 429;
    io.send({ jsonrpc: "2.0", id: 2, method: "ping" });
    expect(await io.nextJson()).toMatchObject({ id: 2, error: { code: -32029, message: "请求过于频繁", data: { code: "rate_limited", retryAfter: "12" } } });

    io.input.end();
    await done;
  });
});
