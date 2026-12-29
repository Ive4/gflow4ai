/**
 * Tunnel child supervision (docs/build-2.3 AC-RMT-02…05, 12, 14) with a fake cloudflared and fake network:
 * pinned-hash download, argv/env (token never in argv), health-verified "online", back-off and give-up,
 * health-loss restart, stop and crash leftovers.
 */
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { TUNNEL_MSG } from "../../src/studio/domain/remote";
import { childEnv, classifyTunnelLine, TunnelManager, type TunnelBinary, type TunnelDeps, type TunnelStatus } from "../src/main/api/tunnel";

const BIN = Buffer.from("#!/bin/sh\n# fake cloudflared for tests\n" + "x".repeat(300));
const binary = (bytes = BIN): TunnelBinary => ({ url: "https://github.example/cloudflared", sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length, file: "cloudflared-test" });

class FakeChild extends EventEmitter {
  stdout = new PassThrough();
  stderr = new PassThrough();
  exitCode: number | null = null;
  signalCode: string | null = null;
  constructor(
    public pid: number,
    public args: string[],
    public env: NodeJS.ProcessEnv,
  ) {
    super();
  }
  kill() {
    if (this.exitCode === null) setTimeout(() => this.crash(0), 5);
    return true;
  }
  crash(code = 1) {
    if (this.exitCode !== null) return;
    this.exitCode = code;
    this.emit("exit", code, null);
  }
  say(line: string) {
    this.stderr.write(line + "\n");
  }
}

interface World {
  dir: string;
  children: FakeChild[];
  states: TunnelStatus[];
  logs: string[];
  /** Health answers: instance id to echo, or "down". */
  health: string | "down";
  quickHost: string | null;
  downloads: number;
  binBody: Buffer;
  /** cloudflared's /ready: false answers 503 (no connection yet). */
  ready?: boolean;
  /** Public health probes seen. */
  probes?: number;
  t: TunnelManager;
}

const worlds: World[] = [];
afterEach(async () => {
  for (const w of worlds.splice(0)) {
    await w.t.stop();
    fs.rmSync(w.dir, { recursive: true, force: true });
  }
});

function world(over: Partial<TunnelDeps> = {}, b: TunnelBinary = binary()): World {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-tunnel-"));
  const w = { dir, children: [], states: [], logs: [], health: "inst-1", quickHost: "brave-otter-unit.trycloudflare.com", downloads: 0, binBody: BIN } as unknown as World;
  const fakeFetch = (async (input: string | URL | Request) => {
    const u = String(input);
    if (u === b.url) {
      w.downloads++;
      return new Response(new Blob([new Uint8Array(w.binBody)]).stream(), { status: 200 });
    }
    if (u.endsWith("/quicktunnel")) return Response.json({ hostname: w.quickHost ?? "" });
    if (u.endsWith("/ready")) return w.ready === false ? new Response('{"status":503,"readyConnections":0}', { status: 503 }) : Response.json({ status: 200, readyConnections: 1 });
    if (u.endsWith("/v1/health")) {
      w.probes = (w.probes ?? 0) + 1;
      if (w.health === "down") throw new Error("ECONNREFUSED");
      return Response.json({ ok: true, instance: w.health });
    }
    return new Response("no", { status: 404 });
  }) as typeof fetch;
  let pid = 4000;
  w.t = new TunnelManager({
    binDir: dir,
    binary: b,
    instanceId: "inst-1",
    selfCheckToken: "sc",
    log: (_l, msg, data) => w.logs.push(msg + " " + JSON.stringify(data ?? {})),
    onChange: (s) => w.states.push(s),
    fetch: fakeFetch,
    spawn: ((_exe: string, args: string[], o: { env: NodeJS.ProcessEnv }) => {
      const c = new FakeChild(++pid, args, o.env);
      w.children.push(c);
      return c;
    }) as unknown as TunnelDeps["spawn"],
    delaysSec: [0.02, 0.02],
    onlineTimeoutMs: 250,
    probeEveryMs: 10,
    healthEveryMs: 30,
    failsBeforeRestart: 3,
    ...over,
  });
  worlds.push(w);
  return w;
}

const until = async (f: () => boolean, ms = 3000) => {
  const end = Date.now() + ms;
  while (!f()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 5));
  }
};

describe("pinned cloudflared (AC-RMT-02)", () => {
  it("downloads once, checks the hash, and reuses the verified file", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    expect(w.states.some((s) => s.state === "downloading")).toBe(true);
    expect(fs.readFileSync(path.join(w.dir, "cloudflared-test"))).toEqual(BIN);
    await w.t.stop();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    expect(w.downloads).toBe(1);
  });

  it("refuses a download whose hash differs and leaves nothing behind", async () => {
    const w = world();
    w.binBody = Buffer.from(BIN).fill(0x41, 40, 41);
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "error");
    expect(w.t.view().error).toBe(TUNNEL_MSG.hashMismatch);
    expect(fs.readdirSync(w.dir).filter((f) => f.startsWith("cloudflared-test"))).toEqual([]);
    expect(w.children).toHaveLength(0);
  });

  it("deletes a tampered local copy instead of running it", async () => {
    const w = world();
    fs.writeFileSync(path.join(w.dir, "cloudflared-test"), Buffer.from(BIN).fill(0x42, 50, 51));
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "error");
    expect(w.t.view().error).toBe(TUNNEL_MSG.hashMismatch);
    expect(fs.existsSync(path.join(w.dir, "cloudflared-test"))).toBe(false);
    expect(w.children).toHaveLength(0);
  });

  it("an unsupported machine says so", async () => {
    const w = world({ binary: null });
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "error");
    expect(w.t.view().error).toBe(TUNNEL_MSG.unsupported);
  });
});

describe("running the child (AC-RMT-03/04)", () => {
  it("quick: no autoupdate, app-owned config, forwards to the ingress port, online only after the instance echo", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    const c = w.children[0]!;
    expect(c.args).toEqual(expect.arrayContaining(["tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:47832"]));
    expect(c.args[c.args.indexOf("--config") + 1]).toBe(path.join(w.dir, "cloudflared-gflow.yml"));
    expect(fs.readFileSync(path.join(w.dir, "cloudflared-gflow.yml"), "utf8")).toContain("no-autoupdate: true");
    expect(c.env.TUNNEL_TOKEN).toBeUndefined();
    expect(w.t.view()).toMatchObject({ state: "online", url: "https://brave-otter-unit.trycloudflare.com", error: null });
    expect(w.states.map((s) => s.state)).toEqual(expect.arrayContaining(["starting", "verifying", "online"]));
    expect(JSON.parse(fs.readFileSync(path.join(w.dir, "tunnel.pid"), "utf8")).pid).toBe(c.pid);
  });

  it("named: the token goes only through the environment", async () => {
    const w = world();
    const token = Buffer.from(JSON.stringify({ a: "acc", t: "6ff42ae2-765d-4adf-8112-31c55c1551ef", s: "c2VjcmV0" })).toString("base64");
    await w.t.start({ mode: "named", originPort: 47832, hostname: "flow.example.com", token });
    await until(() => w.t.view().state === "online");
    const c = w.children[0]!;
    expect(c.args).toContain("run");
    expect(c.args.join(" ")).not.toContain(token);
    expect(c.env.TUNNEL_TOKEN).toBe(token);
    expect(w.t.hostname()).toBe("flow.example.com");
    expect(w.t.view().url).toBe("https://flow.example.com");
    expect(w.logs.join("\n")).not.toContain(token);
  });

  it("the child environment is an allowlist", () => {
    const env = childEnv(undefined, { PATH: "/bin", TUNNEL_TOKEN: "leak", HTTPS_PROXY: "http://x", TUNNEL_ORIGIN_CERT: "c" });
    expect(env).toEqual({ PATH: "/bin" });
  });

  it("another server answering the address never counts as online; retries then gives up (AC-RMT-14)", async () => {
    const w = world();
    w.health = "someone-else";
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "error", 5000);
    expect(w.states.some((s) => s.state === "online")).toBe(false);
    expect(w.states.filter((s) => s.state === "retrying").map((s) => s.attempt)).toEqual([1, 2]);
    expect(w.t.view().error).toBe(`${TUNNEL_MSG.gaveUp} (${TUNNEL_MSG.verify})`);
    expect(w.children).toHaveLength(3);
    await until(() => w.children.every((c) => c.exitCode !== null));
  });

  it("explains what cloudflared said: quick refused, bad token", async () => {
    expect(classifyTunnelLine("ERR failed to request quick Tunnel: 429 Too Many Requests")).toBe(TUNNEL_MSG.quickRefused);
    expect(classifyTunnelLine("ERR Provided Tunnel token is not valid.")).toBe(TUNNEL_MSG.badToken);
    expect(classifyTunnelLine("ERR failed to dial to edge with quic: dial tcp 198.41.192.7:7844: i/o timeout")).toBe(TUNNEL_MSG.noEdge);
    expect(classifyTunnelLine("INF Registered tunnel connection")).toBeNull();
    const w = world();
    w.quickHost = null;
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.children.length === 1);
    w.children[0]!.say("2026-11-12T02:00:00Z ERR failed to request quick Tunnel: 429 Too Many Requests");
    await new Promise((r) => setTimeout(r, 10));
    w.children[0]!.crash(1);
    await until(() => w.t.view().state === "retrying");
    expect(w.t.view().error).toBe(TUNNEL_MSG.quickRefused);
  });

  it("a crash while online restarts with back-off and comes back", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    w.children[0]!.crash(1);
    await until(() => w.t.view().state === "retrying");
    expect(w.t.view().url).toBeNull();
    await until(() => w.t.view().state === "online");
    expect(w.children).toHaveLength(2);
    expect(w.t.view().attempt).toBe(1);
  });

  it("three missed health checks restart the child (AC-RMT-05)", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    w.health = "down";
    await until(() => w.t.view().state === "retrying", 2000);
    expect(w.t.view().error).toBe(TUNNEL_MSG.lost);
    expect(w.logs.filter((l) => l.startsWith("tunnel health check failed"))).toHaveLength(3);
    w.health = "inst-1";
    await until(() => w.t.view().state === "online");
    expect(w.children[0]!.exitCode).not.toBeNull();
  });

  it("same settings while healthy do nothing; new settings replace the child", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    await w.t.start({ mode: "quick", originPort: 47832 });
    expect(w.children).toHaveLength(1);
    await w.t.start({ mode: "quick", originPort: 47840 });
    await until(() => w.children.length === 2 && w.t.view().state === "online");
    expect(w.children[0]!.exitCode).not.toBeNull();
    expect(w.children[1]!.args).toContain("http://127.0.0.1:47840");
  });
});

describe("verifying the public address (AC-RMT-04)", () => {
  it("does not probe the public name until cloudflared reports a connection", async () => {
    const w = world({ onlineTimeoutMs: 3000, readyGraceMs: 10_000 });
    w.ready = false;
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "verifying");
    await new Promise((r) => setTimeout(r, 80));
    expect(w.probes ?? 0).toBe(0);
    w.ready = true;
    await until(() => w.t.view().state === "online");
    expect(w.logs.some((l) => l.startsWith("tunnel connected to Cloudflare"))).toBe(true);
  });

  it("probes anyway after the grace period when readiness never answers", async () => {
    const w = world({ onlineTimeoutMs: 3000, readyGraceMs: 60 });
    w.ready = false;
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    expect(w.probes).toBeGreaterThan(0);
  });

  it("connection events survive a long start-up banner in the log", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    const c = w.children[0]!;
    for (let i = 0; i < 60; i++) c.say("2026-11-12T02:56:59Z INF |  DNS Resolution    region1.v2.argotunnel.com  PASS    DNS Resolved successfully     |");
    c.say("2026-11-12T02:57:00Z INF Registered tunnel connection connIndex=0 location=sin01 protocol=quic");
    await until(() => w.logs.some((l) => l.includes("Registered tunnel connection")));
    expect(w.logs.filter((l) => l.includes("DNS Resolution")).length).toBe(0);
  });
});

describe("stopping (AC-RMT-12)", () => {
  it("stop ends the child, clears the address and the pid file", async () => {
    const w = world();
    await w.t.start({ mode: "quick", originPort: 47832 });
    await until(() => w.t.view().state === "online");
    await w.t.stop();
    expect(w.children[0]!.exitCode).not.toBeNull();
    expect(w.t.view()).toMatchObject({ state: "off", url: null, error: null });
    expect(w.t.hostname()).toBeNull();
    expect(fs.existsSync(path.join(w.dir, "tunnel.pid"))).toBe(false);
  });

  it("a leftover process is stopped only when its PID and executable are ours", async () => {
    const killed: number[] = [];
    const w = world({ processPath: async (pid) => (pid === 77 ? path.join(w.dir, "cloudflared-test") : pid === 78 ? "C:\\Windows\\notepad.exe" : null), kill: (p) => killed.push(p) });
    fs.writeFileSync(path.join(w.dir, "tunnel.pid"), JSON.stringify({ pid: 77, exe: path.join(w.dir, "cloudflared-test") }));
    expect(await w.t.cleanupOrphan()).toBe("killed");
    fs.writeFileSync(path.join(w.dir, "tunnel.pid"), JSON.stringify({ pid: 78, exe: path.join(w.dir, "cloudflared-test") }));
    expect(await w.t.cleanupOrphan()).toBe("kept");
    fs.writeFileSync(path.join(w.dir, "tunnel.pid"), JSON.stringify({ pid: 79, exe: path.join(w.dir, "cloudflared-test") }));
    expect(await w.t.cleanupOrphan()).toBe("none");
    expect(killed).toEqual([77]);
    expect(fs.existsSync(path.join(w.dir, "tunnel.pid"))).toBe(false);
  });
});
