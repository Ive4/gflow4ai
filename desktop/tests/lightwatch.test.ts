import { describe, expect, it } from "vitest";
import { Aborted, type SentRequest } from "../src/main/chrome/tab";
import { FlowError } from "../src/main/flow/driver";
import { isReadOnlyRequest, type ReadAnswer, type ReadRequest, type ReadRoute } from "../src/main/flow/flowread";
import { LIGHT_URL, LightWatch, type LightDeps, type NetworkLease, type WatchTab } from "../src/main/flow/lightwatch";
import type { MediaState } from "../src/main/flow/protocol";
import { be, mediaEntry } from "./fakeFlow";

const M1 = "aaaaaaaa-0000-4000-8000-000000000001";
const M2 = "aaaaaaaa-0000-4000-8000-000000000002";
const I1 = "cccccccc-0000-4000-8000-000000000001";
const I2 = "cccccccc-0000-4000-8000-000000000002";
const P = "bbbbbbbb-0000-4000-8000-000000000001";
const BE = (rpc: string) => `https://flow.google.com/_/AiSandboxAngularFrontend/data/batchexecute?rpcids=${rpc}&source-path=%2Fproject`;
const statusReq = (ids: string[]): SentRequest => ({
  url: BE("jwpduf"),
  body: new URLSearchParams({ "f.req": JSON.stringify([[["jwpduf", JSON.stringify([ids]), null, "generic"]]]), at: "tok" }).toString(),
  headers: { cookie: "SID=x", "user-agent": "Chrome" },
});
const running = (ids = [M1]): ReadAnswer => ({ code: 200, body: be("jwpduf", [null, 900, ids.map((id) => mediaEntry(id, P, I1, 2))]), retryAfter: null, via: "browser" });
/** Done, but like live Flow without the URL in the status answer (the lookup gives it). */
const doneNoUrl = (ids = [M1]): ReadAnswer => ({ code: 200, body: be("jwpduf", [null, 900, ids.map((id) => [id, P, I1, null, null, [[1, 0], "p", null, null, null, null, null, null, [3]], null])]), retryAfter: null, via: "browser" });
const lookup = (id: string): ReadAnswer => ({ code: 200, body: be("as29s", [mediaEntry(id, P, I1, 3)]), retryAfter: null, via: "browser" });
const code = (c: number, retryAfter: string | null = null): ReadAnswer => ({ code: c, body: c === 200 ? ")]}'\n\n[]" : "", retryAfter, via: c ? "browser" : "none" });

class FakeTab implements WatchTab {
  closed = false;
  navs: string[] = [];
  reads: string[] = [];
  private cbs = new Set<{ filter: (u: string) => boolean; cb: (r: SentRequest) => void }>();
  constructor(private answer: (rpc: string, n: number) => ReadAnswer) {}
  onRequestSent(filter: (u: string) => boolean, cb: (r: SentRequest) => void) {
    const w = { filter, cb };
    this.cbs.add(w);
    return () => void this.cbs.delete(w);
  }
  pageSends(r: SentRequest) {
    for (const w of this.cbs) if (w.filter(r.url)) w.cb(r);
  }
  async evaluate<T>(expr: string): Promise<T> {
    const rpc = /rpcids=([A-Za-z0-9]+)/.exec(expr)?.[1] ?? "?";
    this.reads.push(rpc);
    return this.answer(rpc, this.reads.length) as T;
  }
  async navigate(url: string) {
    this.navs.push(url);
  }
}

function setup(o: { mode?: "light" | "closed"; browser?: (rpc: string, n: number) => ReadAnswer; node?: (rpc: string, n: number) => ReadAnswer; lease?: boolean; closeOk?: boolean; jobMode?: LightDeps["jobMode"]; timing?: LightDeps["timing"]; abortAfterSleeps?: number; enabled?: () => boolean; cookie?: string } = {}) {
  let t = 1_000_000;
  const accepted = t;
  const sleeps: number[] = [];
  const notes: string[] = [];
  const nodeReads: { rpc: string; route: ReadRoute }[] = [];
  const events: string[] = [];
  const logs: string[] = [];
  const takeovers = new Set<() => void>();
  const abort = new AbortController();
  const tab = new FakeTab(o.browser ?? ((rpc, n) => (rpc === "as29s" ? lookup(M1) : n < 3 ? running() : doneNoUrl())));
  const lease: NetworkLease = {
    route: { kind: "proxied", port: 4242 },
    port: 4242,
    release: () => events.push("release"),
    onTakeover: (cb) => {
      takeovers.add(cb);
      return () => void takeovers.delete(cb);
    },
  };
  const w = new LightWatch({
    mode: o.mode ?? "light",
    jobMode: o.jobMode ?? "video_text",
    tab,
    lease: () => {
      events.push("lease");
      return o.lease === false ? null : lease;
    },
    closeChrome: async () => {
      events.push("close");
      if (o.closeOk !== false) tab.closed = true;
      return o.closeOk !== false;
    },
    acceptedAt: () => accepted,
    note: (n) => notes.push(n),
    log: (level, msg, meta) => logs.push(JSON.stringify({ level, msg, meta })),
    ...(o.enabled ? { enabled: o.enabled } : {}),
    now: () => t,
    random: () => 0.5,
    sleep: async (ms, signal) => {
      if (signal.aborted) throw new Aborted();
      sleeps.push(ms);
      t += ms;
      if (o.abortAfterSleeps !== undefined && sleeps.length >= o.abortAfterSleeps) abort.abort();
    },
    nodeRead: async (req: ReadRequest, route) => {
      expect(isReadOnlyRequest(req)).toBe(true);
      const rpc = new URL(req.url).searchParams.get("rpcids")!;
      nodeReads.push({ rpc, route });
      const a = (o.node ?? ((r, n) => (r === "as29s" ? lookup(M1) : n < 3 ? running() : doneNoUrl())))(rpc, nodeReads.length);
      return { ...a, via: a.code ? "h2" : "none" };
    },
    ...(o.timing ? { timing: o.timing } : {}),
  });
  const known = new Map<string, MediaState>();
  const run = (ids = [M1], arm = true) => {
    if (arm) {
      w.arm();
      const r = statusReq(ids);
      if (o.cookie) r.headers.cookie = o.cookie;
      tab.pageSends(r);
    }
    return w.watch({ ids, kind: "video", known, saved: new Set(), projectId: P, signal: abort.signal });
  };
  return { w, tab, run, known, sleeps, notes, nodeReads, events, logs, takeovers, abort, now: () => t };
}

const recovery = async (p: Promise<unknown>) => {
  const e = await p.then(
    () => null,
    (x: unknown) => x,
  );
  expect(e).toBeInstanceOf(FlowError);
  expect((e as FlowError).code).toBe("light_recover");
  return e as FlowError;
};

describe("AC-DHT-01/04 light: tiny tab, the browser's own reads", () => {
  it("captures the page's status read, proves it, leaves Flow's page and polls until done", async () => {
    const s = setup();
    expect(await s.run()).toBe("done");
    expect(s.tab.navs).toEqual([LIGHT_URL]);
    expect(s.w.tracking).toBe("light");
    // control + running + done, then the lookup for the link
    expect(s.tab.reads).toEqual(["jwpduf", "jwpduf", "jwpduf", "as29s"]);
    expect(s.known.get(M1)?.urls.video).toMatch(/flow-content\.google\/video\//);
    expect(s.sleeps).toEqual([10_000, 20_000]);
    expect(s.notes[0]).toMatch(/^Chrome nghỉ nhẹ · kiểm lại lúc /);
    expect(s.nodeReads).toEqual([]);
    expect(s.events).toEqual([]);
  });
  it("stays in Flow's page when the page never asked about this job's media", async () => {
    const s = setup({ timing: { captureMs: 2_000 } });
    s.w.arm();
    s.tab.pageSends(statusReq([M2]));
    expect(await s.run([M1], false)).toBe("browser");
    expect(s.tab.navs).toEqual([]);
    expect(s.tab.reads).toEqual([]);
  });
  it("stays in Flow's page when the control read is not accepted", async () => {
    for (const c of [401, 403, 0]) {
      const s = setup({ browser: () => code(c) });
      expect(await s.run()).toBe("browser");
      expect(s.tab.navs).toEqual([]);
    }
  });
  it("only video kinds whose result is Flow's media (an upscale stays in Flow's page)", async () => {
    const s = setup({ jobMode: "video_upscale" });
    expect(await s.run()).toBe("browser");
    expect(s.tab.reads).toEqual([]);
  });
  it("multi-output jobs need every output done", async () => {
    const s = setup({ browser: (rpc, n) => (rpc === "as29s" ? { code: 200, body: be("as29s", [mediaEntry(M1, P, I1, 3), mediaEntry(M2, P, I2, 3)]), retryAfter: null, via: "browser" as const } : n === 1 ? running([M1, M2]) : n === 2 ? { ...doneNoUrl([M1]), body: be("jwpduf", [null, 9, [[M1, P, I1, null, null, [[1, 0], "p", null, null, null, null, null, null, [3]], null], mediaEntry(M2, P, I2, 2)]]) } : doneNoUrl([M1, M2])) });
    expect(await s.run([M1, M2])).toBe("done");
    expect(s.tab.reads).toEqual(["jwpduf", "jwpduf", "jwpduf", "as29s", "as29s"]);
  });
});

describe("AC-DHT-05/06 closed: Chrome off, HTTP/2 through the kept route", () => {
  it("closes Chrome only after the HTTP/2 control read answers, then reads through the lease", async () => {
    const s = setup({ mode: "closed" });
    expect(await s.run()).toBe("done");
    expect(s.events).toEqual(["lease", "close"]);
    expect(s.w.tracking).toBe("closed");
    expect(s.nodeReads.map((r) => r.rpc)).toEqual(["jwpduf", "jwpduf", "jwpduf", "as29s"]);
    expect(s.nodeReads.every((r) => r.route.kind === "proxied" && r.route.port === 4242)).toBe(true);
    // the browser only did the first control read
    expect(s.tab.reads).toEqual(["jwpduf"]);
    expect(s.w.downloadPort()).toBe(4242);
    s.w.dispose();
    expect(s.events).toEqual(["lease", "close", "release"]);
  });
  it("HTTP/2 refused at the control read: Chrome stays (light) and the lease is let go", async () => {
    const s = setup({ mode: "closed", node: () => code(401) });
    expect(await s.run()).toBe("done");
    expect(s.events).toEqual(["lease", "release"]);
    expect(s.w.tracking).toBe("light");
    expect(s.w.downloadPort()).toBeUndefined();
  });
  it("no safe route (proxied profile without its forwarder) or Chrome may not close: light instead", async () => {
    const a = setup({ mode: "closed", lease: false });
    expect(await a.run()).toBe("done");
    expect(a.w.tracking).toBe("light");
    expect(a.nodeReads).toEqual([]);
    const b = setup({ mode: "closed", closeOk: false });
    expect(await b.run()).toBe("done");
    expect(b.w.tracking).toBe("light");
    expect(b.events).toEqual(["lease", "close", "release"]);
  });
  it("after the window Chrome may stay closed, the job goes back to Flow's page", async () => {
    const s = setup({ mode: "closed", node: (rpc) => (rpc === "as29s" ? lookup(M1) : running()), timing: { detachedMaxMs: 60_000 } });
    const e = await recovery(s.run());
    expect(e.message).toMatch(/không tạo lại/);
  });
  it("closed without a link from the lookup: back to Flow's page to download", async () => {
    const s = setup({ mode: "closed", node: (rpc, n) => (rpc === "as29s" ? code(200) : n < 2 ? running() : doneNoUrl()) });
    await recovery(s.run());
  });
  it("the person opening this Chrome hands the job back at the next read", async () => {
    let fire = () => {};
    const s = setup({
      mode: "closed",
      node: (_rpc, n) => {
        if (n === 2) fire();
        return running();
      },
    });
    fire = () => {
      for (const cb of s.takeovers) cb();
    };
    const e = await recovery(s.run());
    expect(e.message).toMatch(/Anh mở Chrome/);
    expect(s.nodeReads).toHaveLength(2);
  });
});

describe("AC-DHT-03/07/08/10 after leaving Flow's page every doubt resumes the same job", () => {
  it("401/403/sign-in page → back to Flow at once", async () => {
    for (const bad of [code(401), code(403), { code: 200, body: "<!doctype html><html>", retryAfter: null, via: "browser" as const }]) {
      const s = setup({ browser: (rpc, n) => (n === 1 ? running() : bad) });
      await recovery(s.run());
      expect(s.tab.reads.length).toBe(2);
    }
  });
  it("200 that is not about our media → back to Flow (never guessed)", async () => {
    const s = setup({ browser: (rpc, n) => (n === 1 ? running() : code(200)) });
    await recovery(s.run());
  });
  it("Flow's own failure is a generation failure, not a recovery", async () => {
    const s = setup({ browser: (rpc, n) => (n === 1 ? running() : { ...running(), body: be("jwpduf", [null, 1, [mediaEntry(M1, P, I1, 7)]]) }) });
    const e = await s.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(FlowError);
    expect((e as FlowError).kind).toBe("generation");
  });
  it("network errors: two retries 5 s then 15 s, the third goes back to Flow", async () => {
    const ok = setup({ browser: (rpc, n) => (rpc === "as29s" ? lookup(M1) : n === 1 ? running() : n <= 3 ? code(0) : doneNoUrl()) });
    expect(await ok.run()).toBe("done");
    expect(ok.sleeps).toEqual([10_000, 5_000, 15_000]);
    const bad = setup({ browser: (rpc, n) => (n === 1 ? running() : code(503)) });
    await recovery(bad.run());
    expect(bad.sleeps).toEqual([10_000, 5_000, 15_000]);
  });
  it("429 waits what Retry-After says (default 60 s)", async () => {
    const s = setup({ browser: (rpc, n) => (rpc === "as29s" ? lookup(M1) : n === 1 ? running() : n === 2 ? code(429, "30") : n === 3 ? code(429) : doneNoUrl()) });
    expect(await s.run()).toBe("done");
    expect(s.sleeps).toEqual([10_000, 30_000, 60_000]);
  });
  it("poll pacing 10, 20, 30, 60 s and a deadline counted from Flow's acceptance", async () => {
    const s = setup({ browser: () => running(), timing: { deadlineMs: 3 * 60_000 } });
    await recovery(s.run());
    expect(s.sleeps.slice(0, 5)).toEqual([10_000, 20_000, 30_000, 60_000, 60_000]);
  });
  it("cancel stops the watch (no recovery) and dispose lets the route go", async () => {
    const s = setup({ mode: "closed", node: () => running(), abortAfterSleeps: 2 });
    const e = await s.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(Aborted);
    s.w.dispose();
    expect(s.events.filter((x) => x === "release")).toEqual(["release"]);
  });
});

describe("AC-DHT-15/16 secrets stay in memory; switching the mode off hands the job back", () => {
  it("cookie and token never reach logs or the job's note", async () => {
    const canary = "SID=CANARY-7f3a";
    for (const mode of ["light", "closed"] as const) {
      const s = setup({ mode, cookie: canary, browser: (rpc, n) => (n === 1 ? running() : code(401)), node: (rpc, n) => (n === 1 ? running() : code(401)) });
      await recovery(s.run());
      const out = [...s.logs, ...s.notes].join("\n");
      expect(out).not.toContain("CANARY");
      expect(out).not.toContain("tok");
    }
  });
  it("choosing “Giữ Flow mở” while a job waits sends it back to Flow's page (no new generation)", async () => {
    let on = true;
    const s = setup({ browser: (rpc, n) => (n === 2 ? ((on = false), running()) : running()), enabled: () => on });
    const e = await recovery(s.run());
    expect(e.message).toMatch(/Đã tắt chế độ chờ nhẹ/);
  });
});
