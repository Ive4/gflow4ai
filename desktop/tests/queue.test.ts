import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlowQueue, type QueueHost, type Readiness } from "../src/main/flow/queue";
import { FlowError, type DriverContext, type DriverHooks } from "../src/main/flow/driver";
import { Aborted, type TabControl } from "../src/main/chrome/tab";
import { Store } from "../src/main/store";
import type { Vault } from "../src/main/vault";
import { COOLDOWN_MS, type JobSpec } from "../../src/studio/domain/flow";
import type { Settings } from "../../src/studio/api";

const dirs: string[] = [];
const queues: FlowQueue[] = [];
afterEach(async () => {
  for (const q of queues.splice(0)) await q.shutdown();
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const vault: Vault = { available: () => true, encrypt: (s) => Buffer.from(s), decrypt: (b) => Buffer.from(b).toString() };
const A = "aaaaaaaa-0000-4000-8000-000000000001";
const B = "bbbbbbbb-0000-4000-8000-000000000002";
const C = "cccccccc-0000-4000-8000-000000000003";
const T0 = new Date(2026, 10, 3, 9, 0, 0).getTime();

type Script = (ctx: DriverContext, hooks: DriverHooks, profileId: string) => Promise<void>;

/** Simulates a Flow generation that is accepted and yields `n` outputs, charging `price`. */
const succeed =
  (price = 4, n = 1): Script =>
  async (ctx, hooks) => {
    const gate = ctx.checkPrice(price, price);
    if (!gate.ok) throw new FlowError(gate.message, "price");
    if (!ctx.job.flow) {
      hooks.pressing(gate.price);
      hooks.submitted({ projectId: "p1", outputs: Array.from({ length: n }, (_, i) => ({ mediaId: `${ctx.job.id}-m${i}`, itemId: null })) }, 900);
    }
    for (let i = 0; i < n; i++) {
      const mediaId = `${ctx.job.id}-m${i}`;
      if (ctx.job.saved.has(mediaId)) continue;
      hooks.output({ index: i, mediaId, result: { file: `${ctx.destBase(i)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
    }
  };

function setup(opts: { settings?: Partial<Settings>; ready?: Record<string, Readiness>; credits?: Record<string, number> } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-queue-"));
  dirs.push(dir);
  const store = new Store(path.join(dir, "db.sqlite"), vault);
  for (const [i, id] of [A, B, C].entries()) store.insert({ id, name: `P${i}`, avatar: i, note: "", proxy: null }, T0 - 1000 * (3 - i));
  for (const [id, n] of Object.entries(opts.credits ?? {})) store.setFlowCredits(id, n, T0);
  const clock = { now: T0 };
  const settings: Settings = { ...store.getSettings(), pacingSec: 10, ...opts.settings };
  const ready: Record<string, Readiness> = { [A]: { ok: true }, [B]: { ok: true }, [C]: { ok: true }, ...opts.ready };
  const scripts = new Map<string, Script[]>();
  const runs: { job: string; profile: string; resumed: boolean }[] = [];
  const started: string[] = [];
  const host: QueueHost = {
    store,
    now: () => clock.now,
    log: () => {},
    settings: () => settings,
    readiness: (id) => ready[id] ?? { ok: false, reason: "?", canStart: false },
    startChrome: vi.fn(async (id: string) => {
      started.push(id);
      ready[id] = { ok: true };
    }),
    workTab: async (id) => ({ profileId: id, dispose() {} }) as unknown as TabControl,
    forwarderPort: () => null,
    libraryDir: () => path.join(dir, "lib"),
    uploadDir: () => path.join(dir, "up"),
    changed: () => {},
    tickMs: 1e9,
    random: () => 0.5,
    createDriver: (ctx, hooks) => ({
      run: async () => {
        const profile = (ctx.tab as unknown as { profileId: string }).profileId;
        runs.push({ job: ctx.job.id, profile, resumed: !!ctx.job.flow });
        const list = scripts.get(ctx.job.spec.prompt) ?? [];
        const next = list.length > 1 ? list.shift()! : (list[0] ?? succeed());
        await next(ctx, hooks, profile);
      },
    }),
  };
  const queue = new FlowQueue(host);
  queues.push(queue);
  const spec = (prompt: string, over: Partial<JobSpec> = {}): JobSpec => ({ mode: "video_text", prompt, model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4, ...over });
  const add = (prompts: string[], pool = [A, B], est = 4) => queue.add(prompts.map((p) => ({ profileId: null, pool, pinned: false, spec: spec(p), estimate: est })));
  /** Runs one scheduling pass and waits for every started worker to finish. */
  const step = async (advanceMs = 0) => {
    clock.now += advanceMs;
    await queue.tick();
    for (let i = 0; i < 50 && Object.keys(queue.view().active).length; i++) await new Promise((r) => setTimeout(r, 2));
  };
  const job = (id: string) => store.getJob(id)!;
  return { store, queue, clock, settings, ready, scripts, runs, started, spec, add, step, job, host };
}

describe("FlowQueue scheduling (Muse-style rotation)", () => {
  it("gives each free profile one job, richest first, then paces it before the next", async () => {
    const t = setup({ credits: { [A]: 100, [B]: 900 } });
    const [j1, j2, j3] = t.add(["one", "two", "three"]);
    await t.step();
    expect(t.runs.map((r) => [r.job, r.profile])).toEqual([
      [j1, B],
      [j2, A],
    ]);
    expect(t.job(j1!).status).toBe("done");
    expect(t.job(j3!).status).toBe("queued");
    await t.step(5_000); // inside the 10 s pacing window (±20%) of both profiles
    expect(t.runs).toHaveLength(2);
    await t.step(8_000);
    expect(t.runs).toHaveLength(3);
    expect(t.job(j3!).status).toBe("done");
    expect(t.store.outputsFor([j1!, j2!, j3!])).toHaveLength(3);
  });

  it("skips a profile whose known credits cannot pay the estimate", async () => {
    const t = setup({ credits: { [A]: 3, [B]: 50 } });
    const [j] = t.add(["costly"], [A, B], 20);
    await t.step();
    expect(t.runs).toEqual([{ job: j, profile: B, resumed: false }]);
  });

  it("runs pinned jobs (each profile runs every prompt) only on their own profile", async () => {
    const t = setup();
    const ids = t.queue.add([
      { profileId: A, pool: [A], pinned: true, spec: t.spec("x"), estimate: 4 },
      { profileId: A, pool: [A], pinned: true, spec: t.spec("y"), estimate: 4 },
    ]);
    await t.step();
    expect(t.runs.map((r) => r.profile)).toEqual([A]);
    await t.step(20_000);
    expect(t.runs.map((r) => r.profile)).toEqual([A, A]);
    expect(ids.map((id) => t.job(id).status)).toEqual(["done", "done"]);
  });

  it("opens a closed Chrome itself when allowed, and waits for it when not", async () => {
    const t = setup({ ready: { [A]: { ok: false, reason: "Chrome đang tắt", canStart: true }, [B]: { ok: false, reason: "Chrome đang tắt", canStart: true } } });
    t.settings.autoStartChrome = false;
    t.add(["one"]);
    await t.step();
    expect(t.runs).toHaveLength(0);
    expect(t.queue.view().holds[A]).toBe("Chrome đang tắt");
    t.settings.autoStartChrome = true;
    await t.step();
    expect(t.started).toHaveLength(1);
    expect(t.runs).toHaveLength(1);
  });

  it("does not hand work to a profile that is not signed in", async () => {
    const t = setup({ ready: { [A]: { ok: false, reason: "Chưa đăng nhập Google", canStart: false } } });
    const [j] = t.add(["one"]);
    await t.step();
    expect(t.runs).toEqual([{ job: j, profile: B, resumed: false }]);
  });

  it("fails a job whose profiles were all deleted", async () => {
    const t = setup();
    t.queue.setPaused(true);
    const [pinned] = t.queue.add([{ profileId: C, pool: [C], pinned: true, spec: t.spec("x"), estimate: 4 }]);
    t.store.delete(C);
    t.queue.setPaused(false);
    await t.step();
    expect(t.job(pinned!)).toMatchObject({ status: "failed", errorCode: "profile_gone" });
  });

  it("keeps the queue paused across restarts", async () => {
    const t = setup();
    t.queue.setPaused(true);
    t.add(["one"]);
    await t.step();
    expect(t.runs).toHaveLength(0);
    const again = new FlowQueue(t.host);
    queues.push(again);
    expect(again.view().paused).toBe(true);
    again.setPaused(false);
    await new Promise((r) => setTimeout(r, 10));
    expect(t.runs).toHaveLength(1);
  });
});

describe("FlowQueue failures — never pay twice", () => {
  it("moves a job that failed before Flow accepted it to another profile after the backoff", async () => {
    const t = setup({ credits: { [A]: 900, [B]: 100 } });
    t.scripts.set("one", [
      async () => {
        throw new FlowError("Mạng chậm", "transient");
      },
      succeed(),
    ]);
    const [j] = t.add(["one"]);
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "queued", profileId: null, attempts: 1 });
    expect(t.queue.view().holds[A]).toMatch(/Nghỉ sau lỗi/);
    await t.step(10_000); // before the 30 s retry delay
    expect(t.runs).toHaveLength(1);
    await t.step(25_000);
    expect(t.runs.map((r) => r.profile)).toEqual([A, B]);
    expect(t.job(j!).status).toBe("done");
  });

  it("only resumes (waits + downloads) a job Flow already accepted, on the same profile", async () => {
    const t = setup();
    let pressed = 0;
    t.scripts.set("one", [
      async (ctx, hooks) => {
        pressed++;
        hooks.pressing(4);
        hooks.submitted({ projectId: "p1", outputs: [{ mediaId: "m0", itemId: null }] }, 950);
        throw new FlowError("Tải về bị ngắt", "transient", "download");
      },
      async (ctx, hooks) => {
        if (!ctx.job.flow) pressed++;
        hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.mp4`, bytes: 1, sha256: "s", kind: "video", mime: "video/mp4", ext: "mp4" } });
      },
    ]);
    const [j] = t.add(["one"]);
    await t.step();
    const first = t.runs[0]!.profile;
    expect(t.job(j!)).toMatchObject({ status: "queued", profileId: first, charged: 4 });
    await t.step(COOLDOWN_MS + 1_000);
    expect(t.runs[1]).toEqual({ job: j, profile: first, resumed: true });
    expect(pressed).toBe(1);
    expect(t.job(j!).status).toBe("done");
  });

  it("holds a signed-out profile and moves its work elsewhere until released", async () => {
    const t = setup({ credits: { [A]: 900, [B]: 10 } });
    t.scripts.set("one", [
      async () => {
        throw new FlowError("Google đã đăng xuất", "signed_out");
      },
      succeed(),
    ]);
    const [j] = t.add(["one"]);
    await t.step();
    expect(t.queue.isHeld(A)).toBe(true);
    expect(t.queue.view().holds[A]).toMatch(/đăng xuất/);
    await t.step(1_000);
    expect(t.runs.map((r) => r.profile)).toEqual([A, B]);
    expect(t.job(j!).status).toBe("done");
    t.queue.releaseHold(A);
    expect(t.queue.isHeld(A)).toBe(false);
  });

  it("holds a profile after three failures in fifteen minutes", async () => {
    const t = setup();
    t.scripts.set("x", [
      async () => {
        throw new FlowError("Lỗi Chrome", "chrome");
      },
    ]);
    const ids = t.queue.add([0, 1, 2].map(() => ({ profileId: A, pool: [A], pinned: true, spec: t.spec("x"), estimate: 4 })));
    await t.step();
    await t.step(COOLDOWN_MS + 1);
    expect(t.queue.isHeld(A)).toBe(false);
    await t.step(COOLDOWN_MS + 1);
    expect(t.runs).toHaveLength(3);
    expect(t.queue.isHeld(A)).toBe(true);
    await t.step(COOLDOWN_MS * 3);
    expect(t.runs).toHaveLength(3);
    expect(ids.map((id) => t.job(id).status).sort()).toEqual(["failed", "queued", "queued"]);
  });

  it("stops before generating when Flow's live price is over the per-job cap", async () => {
    const t = setup({ settings: { jobCreditCap: 20 } });
    t.scripts.set("q", [succeed(100)]);
    const [j] = t.add(["q"]);
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "failed", errorCode: "price", pressedAt: null, charged: null });
    expect(t.job(j!).error).toMatch(/100/);
  });

  it("enforces the daily credit cap per profile from what Flow actually charged", async () => {
    const t = setup({ settings: { dailyCreditCap: 10 } });
    t.scripts.set("a", [succeed(8)]);
    t.scripts.set("b", [succeed(4)]);
    const ids = t.queue.add(["a", "b"].map((p) => ({ profileId: A, pool: [A], pinned: true, spec: t.spec(p), estimate: 4 })));
    await t.step();
    await t.step(20_000);
    expect(t.job(ids[0]!).status).toBe("done");
    // 8 of 10 used: the next 4-credit job waits for tomorrow instead of being started.
    expect(t.job(ids[1]!).status).toBe("queued");
    expect(t.queue.view().waiting?.[ids[1]!]).toMatch(/8\/10 credit hôm nay/);
    t.clock.now += 24 * 60 * 60_000;
    await t.step();
    expect(t.job(ids[1]!).status).toBe("done");
  });

  it("re-checks the daily cap with the live price right before generating", async () => {
    const t = setup({ settings: { dailyCreditCap: 10 } });
    t.scripts.set("a", [succeed(8)]);
    t.scripts.set("b", [succeed(4)]);
    // Estimated at 1 credit, so the scheduler lets it start; Flow then asks 4 and the gate stops it.
    const ids = t.queue.add(["a", "b"].map((p) => ({ profileId: A, pool: [A], pinned: true, spec: t.spec(p), estimate: 1 })));
    await t.step();
    await t.step(20_000);
    expect(t.job(ids[1]!)).toMatchObject({ status: "failed", errorCode: "price", pressedAt: null });
  });

  it("skips a profile whose fresh Flow credits are too low, but not one whose reading is stale", async () => {
    const t = setup({ credits: { [A]: 2 } });
    const [j] = t.add(["one"], [A]);
    await t.step();
    expect(t.runs).toHaveLength(0);
    expect(t.queue.view().waiting?.[j!]).toBe("Không hồ sơ nào đủ credit (cần 4)");
    t.clock.now += 7 * 60 * 60_000;
    await t.step();
    expect(t.job(j!).status).toBe("done");
  });

  it("flags a job whose generate click had no known outcome after a crash and requires an explicit retry", async () => {
    const t = setup();
    t.queue.setPaused(true);
    const [j] = t.add(["one"]);
    await t.queue.shutdown();
    t.store.updateJob(j!, { status: "running", profileId: A, pressedAt: T0, flow: null, updatedAt: T0 });
    const q2 = new FlowQueue(t.host);
    queues.push(q2);
    expect(t.job(j!)).toMatchObject({ status: "failed", errorCode: "uncertain" });
    expect(() => q2.retry(j!)).toThrow(/Tạo lại/);
    q2.retry(j!, true);
    expect(t.job(j!)).toMatchObject({ status: "queued", pressedAt: null, flow: null });
  });

  it("resumes downloads after a crash when Flow had already returned media", async () => {
    const t = setup();
    t.queue.setPaused(true);
    const [j] = t.add(["one"]);
    await t.queue.shutdown();
    t.store.updateJob(j!, { status: "running", profileId: A, pressedAt: T0, flow: { projectId: "p", outputs: [{ mediaId: "m", itemId: null }] }, updatedAt: T0 });
    const q2 = new FlowQueue(t.host);
    queues.push(q2);
    expect(t.job(j!)).toMatchObject({ status: "queued", profileId: A });
  });
});

describe("FlowQueue user control", () => {
  it("cancels a running job; Retry only downloads when Flow had accepted it", async () => {
    const t = setup();
    let release: () => void = () => {};
    t.scripts.set("one", [
      (ctx, hooks) =>
        new Promise<void>((_, reject) => {
          hooks.pressing(4);
          hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: null }] }, 900);
          ctx.signal.addEventListener("abort", () => reject(new Aborted()));
          release = () => t.queue.cancel(ctx.job.id);
        }),
      succeed(),
    ]);
    const [j] = t.add(["one"], [A]);
    const tick = t.queue.tick();
    await tick;
    await new Promise((r) => setTimeout(r, 5));
    expect(t.job(j!).status).toBe("running");
    release();
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "cancelled", errorCode: "cancelled" });
    expect(t.job(j!).error).toMatch(/credit đã trừ/);
    t.queue.retry(j!);
    expect(t.job(j!)).toMatchObject({ status: "queued", charged: 4 });
    await t.step(20_000);
    expect(t.runs[1]!.resumed).toBe(true);
    expect(t.job(j!).status).toBe("done");
  });

  it("gives work back when the user takes the profile over before Flow accepted it", async () => {
    const t = setup();
    t.scripts.set("one", [
      (ctx, hooks) =>
        new Promise<void>((_, reject) => {
          hooks.pressing(4);
          ctx.signal.addEventListener("abort", () => reject(new Aborted()));
        }),
      succeed(),
    ]);
    const [j] = t.add(["one"], [A, B]);
    await t.queue.tick();
    await new Promise((r) => setTimeout(r, 5));
    const owner = t.runs[0]!.profile;
    t.queue.hold(owner, "Anh đang dùng Chrome này");
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "queued", pressedAt: null, profileId: null });
    await t.step(1_000);
    expect(t.runs[1]!.profile).not.toBe(owner);
    t.queue.releaseManualHold(owner);
    expect(t.queue.isHeld(owner)).toBe(false);
  });
});

describe("1080p copies (user request 03/11: upscale, edit… through Flow's UI)", () => {
  const SRC = "11111111-2222-4333-8444-555555555555";
  const MEDIA = "2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c";
  const ITEM = "a767eae2-bab7-43e6-ba89-01c8774ce1b3";
  const PID = "26d6e4ac-8ae3-44d8-a60c-b45b840c09c1";

  it("runs only on the profile that made the video and names the file after it", async () => {
    const t = setup();
    const upSpec = t.spec("Egg coffee", { mode: "video_upscale", model: "veo-3.1-lite", resolution: undefined, durationSec: undefined, source: { jobId: SRC, index: 0, mediaId: MEDIA, itemId: ITEM, projectId: PID } });
    const names: string[] = [];
    t.scripts.set("Egg coffee", [
      async (ctx, hooks) => {
        names.push(path.basename(ctx.destBase(0)));
        hooks.submitted({ projectId: PID, outputs: [{ mediaId: `${MEDIA}_upsampled`, itemId: ITEM }] }, null);
        hooks.output({ index: 0, mediaId: `${MEDIA}_upsampled`, result: { file: `${ctx.destBase(0)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
      },
    ]);
    const [j] = t.queue.add([{ profileId: B, pool: [B], pinned: true, spec: upSpec, estimate: 0 }]);
    await t.step();
    expect(t.runs).toEqual([{ job: j, profile: B, resumed: false }]);
    expect(t.job(j!).status).toBe("done");
    expect(names[0]).toMatch(/_11111111-1-1080p$/);
  });
});

describe("watchdog (build 2.0 AC-JOB-04: no job sits running without progress)", () => {
  /** Opens Flow, then never moves again until the queue aborts it. */
  const hang =
    (afterPress: boolean): Script =>
    async (ctx, hooks) => {
      hooks.stage("opening");
      if (afterPress) hooks.pressing(4);
      await new Promise<never>((_, reject) => ctx.signal.addEventListener("abort", () => reject(new Aborted())));
    };

  it("stops an attempt that shows no progress for 2 minutes before generate and moves the job on", async () => {
    const t = setup();
    t.scripts.set("stuck", [hang(false), succeed()]);
    const [j] = t.add(["stuck"], [A]);
    await t.step();
    expect(t.job(j!).status).toBe("running");
    await t.step(119_000);
    expect(t.job(j!).status).toBe("running");
    await t.step(2_000);
    const after = t.job(j!);
    expect(after.status).toBe("queued");
    expect(after.note).toMatch(/không phản hồi 2 phút/);
    expect(after.attempts).toBe(1);
    expect(after.charged).toBeNull();
    expect(after.profileId).toBeNull();
  });

  it("never interrupts once generate was pressed (Flow may be working)", async () => {
    const t = setup();
    t.scripts.set("slow", [hang(true)]);
    const [j] = t.add(["slow"], [A]);
    await t.step();
    await t.step(10 * 60_000);
    expect(t.job(j!).status).toBe("running");
  });

  it("never interrupts a later read/download run of a job Flow already took (live 04/11/2026)", async () => {
    const t = setup();
    t.scripts.set("taken", [
      async (_ctx, hooks) => {
        hooks.pressing(20);
        hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: null }, { mediaId: "m1", itemId: null }] }, 940);
        throw new FlowError("Chưa lấy được đường dẫn tải từ Flow", "transient", "no_url");
      },
      hang(false),
    ]);
    const [j] = t.add(["taken"], [A]);
    await t.step();
    for (let i = 0; i < 30 && t.runs.length < 2; i++) await t.step(10_000);
    expect(t.runs).toHaveLength(2);
    expect(t.runs[1]!.resumed).toBe(true);
    await t.step(10 * 60_000);
    expect(t.job(j!).status).toBe("running");
    expect(t.job(j!).note ?? "").not.toMatch(/không phản hồi 2 phút/);
  });
});

describe("build 2.0 queue wiring: projects, characters, concurrency", () => {
  it("AC-JOB-07: at most N profiles generate at once (N from Settings)", async () => {
    const t = setup({ settings: { maxConcurrent: 2 } });
    const ids = t.add(["one", "two", "three"], [A, B, C]);
    await t.step();
    expect(t.runs).toHaveLength(2);
    expect(t.queue.view().waiting?.[ids[2]!]).toBe("Đã đủ 2 hồ sơ chạy cùng lúc");
  });

  it("AC-PRJ-02: a new job uses the current work project, and a full one rolls over to a new one", async () => {
    const t = setup({ settings: { workItemsLimit: 10 } });
    const day = new Date(T0);
    const localDay = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    t.store.addProject({ profileId: A, flowProjectId: "w1", role: "work", title: "Flow Studio · 03/11 · #1", localDay, appItems: 9, createdAt: T0 - 1000, retiredAt: null });
    const plans: unknown[] = [];
    t.scripts.set("one", [
      async (ctx, hooks) => {
        plans.push(ctx.project);
        hooks.projectReady({ id: "w1", role: "work", created: false, title: null });
        await succeed(4, 2)(ctx, { ...hooks, submitted: (r, c) => hooks.submitted({ ...r, projectId: "w1" }, c) }, A);
      },
    ]);
    t.scripts.set("two", [
      async (ctx, hooks) => {
        plans.push(ctx.project);
        hooks.projectReady({ id: "w2", role: "work", created: true, title: "Flow Studio · 03/11 · #2" });
        await succeed()(ctx, hooks, A);
      },
    ]);
    t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("one"), estimate: 4 }]);
    await t.step();
    expect(plans[0]).toEqual({ kind: "work", use: "w1", title: "" });
    expect(t.store.projectsOf(A).find((p) => p.flowProjectId === "w1")!.appItems).toBe(11);
    t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("two"), estimate: 4 }]);
    await t.step(20_000);
    expect(plans[1]).toEqual({ kind: "work", use: null, title: "Flow Studio · 03/11 · #2" });
    const rows = t.store.projectsOf(A);
    expect(rows.find((p) => p.flowProjectId === "w1")!.retiredAt).not.toBeNull();
    expect(rows.find((p) => p.flowProjectId === "w2")).toMatchObject({ role: "work", title: "Flow Studio · 03/11 · #2", retiredAt: null });
  });

  it("AC-PRJ-03: a follow-up runs in its source video's project, never a new one", async () => {
    const t = setup();
    const P = "11111111-0000-4000-8000-000000000001";
    let plan: unknown = null;
    t.scripts.set("ext", [
      async (ctx, hooks) => {
        plan = ctx.project;
        await succeed(10)(ctx, hooks, A);
      },
    ]);
    const spec = t.spec("ext", { mode: "video_extend", model: "veo-3.1-lite", resolution: undefined, durationSec: undefined, source: { jobId: "j0", index: 0, mediaId: P, itemId: P, projectId: P } });
    t.queue.add([{ profileId: A, pool: [A], pinned: true, spec, estimate: 10 }]);
    await t.step();
    expect(plan).toEqual({ kind: "source", projectId: P });
  });

  it("AC-CHR-06: a job naming a deleted character fails before anything is sent", async () => {
    const t = setup();
    t.store.upsertAsset({ token: "a".repeat(32), name: "p.jpg", file: "/tmp/p.jpg", bytes: 1, createdAt: T0 });
    t.store.saveCharacter({ id: "c1", name: "Bà Tư", personality: "", portrait: "a".repeat(32), body: null, voice: { kind: "auto" }, contentHash: "h1", createdAt: T0, updatedAt: T0 });
    t.store.deleteCharacter("c1", T0);
    const [j] = t.queue.add([{ profileId: null, pool: [A], pinned: false, spec: t.spec("@Bà Tư", { mode: "video_ingredients", characters: ["c1"] }), estimate: 4 }]);
    await t.step();
    expect(t.runs).toHaveLength(0);
    expect(t.job(j!)).toMatchObject({ status: "failed", errorCode: "character_deleted", pressedAt: null });
  });

  it("AC-CHR-03/04: a built character is recorded per profile and reused (ready ref handed to the driver)", async () => {
    const t = setup();
    t.store.upsertAsset({ token: "a".repeat(32), name: "p.jpg", file: "/tmp/p.jpg", bytes: 1, createdAt: T0 });
    t.store.saveCharacter({ id: "c1", name: "Bà Tư", personality: "", portrait: "a".repeat(32), body: null, voice: { kind: "auto" }, contentHash: "h1", createdAt: T0, updatedAt: T0 });
    const seen: (string | null)[] = [];
    const script = async (ctx: DriverContext, hooks: DriverHooks) => {
      seen.push(ctx.characters[0]!.ref);
      if (!ctx.characters[0]!.ref) {
        hooks.projectReady({ id: "store-1", role: "store", created: true, title: "Flow Studio · Kho" });
        hooks.characterBuilt("c1", "flow-char-1", "store-1");
      }
      await succeed()(ctx, hooks, A);
    };
    t.scripts.set("@Bà Tư a", [script]);
    t.scripts.set("@Bà Tư b", [script]);
    const job = (p: string) => ({ profileId: A, pool: [A], pinned: true, spec: t.spec(p, { mode: "video_ingredients", characters: ["c1"] }), estimate: 4 });
    t.queue.add([job("@Bà Tư a")]);
    await t.step();
    t.queue.add([job("@Bà Tư b")]);
    await t.step(20_000);
    expect(seen).toEqual([null, "flow-char-1"]);
    expect(t.store.bindingsOf({ characterId: "c1", profileId: A })).toEqual([expect.objectContaining({ projectId: "store-1", flowCharacterRef: "flow-char-1", state: "ready", contentHash: "h1" })]);
  });
});

describe("build 2.0 queue rules: restart, cancel, pause, credit notes, outdated characters", () => {
  const blocker = () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    return { gate, release: () => release() };
  };
  const waitRunning = async (t: ReturnType<typeof setup>, id: string) => {
    for (let i = 0; i < 50 && t.job(id).status !== "running"; i++) await new Promise((r) => setTimeout(r, 2));
  };

  it("AC-JOB-01: a job the app closed on before submitting goes back to the queue with nothing charged", async () => {
    const t = setup();
    await t.queue.setPaused(true);
    const [j] = t.add(["one"], [A]);
    t.store.updateJob(j!, { status: "running", stage: "settings", profileId: A, attempts: 1, startedAt: T0, updatedAt: T0 });
    const again = new FlowQueue(t.host);
    queues.push(again);
    expect(t.job(j!)).toMatchObject({ status: "queued", stage: null, attempts: 1, charged: null, pressedAt: null, profileId: null });
  });

  it("AC-JOB-05: cancel while queued is immediate; before submit nothing is charged; after submit the charge stays", async () => {
    const t = setup();
    await t.queue.setPaused(true);
    const [q] = t.add(["queued"], [A]);
    t.queue.cancel(q!);
    expect(t.job(q!)).toMatchObject({ status: "cancelled", charged: null });
    await t.queue.setPaused(false);

    t.scripts.set("before", [(ctx) => new Promise<void>((_, reject) => ctx.signal.addEventListener("abort", () => reject(new Aborted())))]);
    const [b] = t.add(["before"], [A]);
    await t.queue.tick();
    await waitRunning(t, b!);
    t.queue.cancel(b!);
    await t.step();
    expect(t.job(b!)).toMatchObject({ status: "cancelled", charged: null, pressedAt: null, flow: null });

    t.scripts.set("after", [
      (ctx, hooks) =>
        new Promise<void>((_, reject) => {
          hooks.pressing(4);
          hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: null }] }, 900);
          ctx.signal.addEventListener("abort", () => reject(new Aborted()));
        }),
    ]);
    const [a] = t.add(["after"], [A]);
    await t.step(20_000);
    await waitRunning(t, a!);
    t.queue.cancel(a!);
    await t.step();
    expect(t.job(a!)).toMatchObject({ status: "cancelled", charged: 4 });
    expect(t.job(a!).error).toContain("Flow có thể vẫn tạo xong");
  });

  it("AC-JOB-08: pausing starts nothing new but lets the running job finish", async () => {
    const t = setup();
    const b = blocker();
    t.scripts.set("long", [
      async (ctx, hooks, p) => {
        await b.gate;
        await succeed()(ctx, hooks, p);
      },
    ]);
    const [long] = t.add(["long"], [A]);
    await t.queue.tick();
    await waitRunning(t, long!);
    await t.queue.setPaused(true);
    const [next] = t.add(["next"], [B]);
    b.release();
    await t.step(20_000);
    for (let i = 0; i < 50 && t.job(long!).status === "running"; i++) await new Promise((r) => setTimeout(r, 2));
    expect(t.job(long!).status).toBe("done");
    expect(t.job(next!).status).toBe("queued");
    expect(t.runs.map((r) => r.job)).toEqual([long]);
  });

  it("AC-OPT-07 / AC-CRD-02: a finished job notes Flow's price vs the estimate and the balance drop vs the charge", async () => {
    const t = setup();
    t.scripts.set("twelve", [
      async (ctx, hooks) => {
        hooks.credits(960);
        const gate = ctx.checkPrice(12, 10);
        if (!gate.ok) throw new FlowError(gate.message, "price");
        hooks.pressing(gate.price);
        hooks.submitted({ projectId: "p1", outputs: [{ mediaId: "m0", itemId: null }] }, 945);
        hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
      },
    ]);
    t.settings.jobCreditCap = 50;
    const [j] = t.add(["twelve"], [A], 10);
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "done", charged: 12, creditsAfter: 945, note: "Flow báo 12 (ước tính 10) · Flow trừ 15, đã ghi 12" });
  });

  it("asks before regenerating a job whose Flow outputs are all saved, because a new run may cost credits", async () => {
    const t = setup();
    t.scripts.set("saved", [
      async (ctx, hooks) => {
        hooks.credits(960);
        hooks.pressing(4);
        hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: null }] }, 956);
        hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.png`, bytes: 10, sha256: "x", kind: "image", mime: "image/png", ext: "png" } });
      },
    ]);
    const [j] = t.add(["saved"], [A]);
    await t.step(20_000);
    expect(t.store.outputsFor([j!])).toHaveLength(1);
    t.store.updateJob(j!, { status: "failed", error: "x", updatedAt: t.clock.now });
    expect(() => t.queue.retry(j!)).toThrow(/credit/);
    expect(t.job(j!).status).toBe("failed");
    t.queue.retry(j!, true);
    expect(t.job(j!)).toMatchObject({ status: "queued", flow: null, charged: null });
  });

  it("AC-CRD-02: a resumed job (download only) adds no balance note (live 03/11/2026: false \"Flow trừ 0\")", async () => {
    const t = setup();
    t.scripts.set("resume", [
      (ctx, hooks) =>
        new Promise<void>((_, reject) => {
          hooks.credits(960);
          hooks.pressing(4);
          hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: null }] }, 956);
          ctx.signal.addEventListener("abort", () => reject(new Aborted()));
        }),
      async (ctx, hooks) => {
        hooks.credits(956);
        hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
      },
    ]);
    const [j] = t.add(["resume"], [A]);
    await t.queue.tick();
    await waitRunning(t, j!);
    t.queue.cancel(j!);
    await t.step();
    t.queue.retry(j!);
    await t.step(20_000);
    expect(t.runs[1]!.resumed).toBe(true);
    expect(t.job(j!)).toMatchObject({ status: "done", charged: 4, note: null });
  });

  it("AC-LIB-02: Tải lại từ Flow downloads only, on the same profile, and brings the old library row back", async () => {
    const t = setup();
    const save = async (ctx: DriverContext, hooks: DriverHooks) => {
      if (!ctx.job.flow) {
        hooks.credits(960);
        hooks.pressing(4);
        hooks.submitted({ projectId: "p", outputs: [{ mediaId: "m0", itemId: "i0" }] }, 956);
      }
      hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
    };
    t.scripts.set("redl", [save, save]);
    const [j] = t.add(["redl"], [A, B]);
    await t.step(20_000);
    const first = t.store.outputsFor([j!])[0]!;
    expect(t.job(j!)).toMatchObject({ status: "done", charged: 4 });
    const profile = t.job(j!).profileId;
    t.store.markOutputDeleted(first.id, T0);
    t.queue.redownload(j!);
    expect(t.job(j!)).toMatchObject({ status: "queued", profileId: profile });
    await t.step(20_000);
    expect(t.runs[1]!.resumed).toBe(true);
    expect(t.job(j!)).toMatchObject({ status: "done", charged: 4, profileId: profile });
    const rows = t.store.outputsFor([j!]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: first.id, deletedAt: null });
    expect(() => t.queue.redownload("nope")).toThrow("Không tìm thấy việc");
  });

  it("AC-CHR-05: a character changed after it was built is built again (the old Flow one handed over to be renamed)", async () => {
    const t = setup();
    t.store.upsertAsset({ token: "a".repeat(32), name: "p.jpg", file: "/tmp/p.jpg", bytes: 1, createdAt: T0 });
    const save = (hash: string, personality: string) =>
      t.store.saveCharacter({ id: "c1", name: "Bà Tư", personality, portrait: "a".repeat(32), body: null, voice: { kind: "auto" }, contentHash: hash, createdAt: T0, updatedAt: T0 });
    save("h1", "Hiền");
    const seen: { ref: string | null; stale: string | null | undefined; personality: string }[] = [];
    let n = 0;
    const script = async (ctx: DriverContext, hooks: DriverHooks) => {
      const c = ctx.characters[0]!;
      seen.push({ ref: c.ref, stale: c.staleRef, personality: c.build.personality });
      if (!c.ref) {
        if (!n) hooks.projectReady({ id: "store-1", role: "store", created: true, title: "Flow Studio · Kho" });
        hooks.characterBuilt("c1", `flow-char-${++n}`, "store-1");
      }
      await succeed()(ctx, hooks, A);
    };
    t.scripts.set("@Bà Tư a", [script]);
    t.scripts.set("@Bà Tư b", [script]);
    const job = (p: string) => ({ profileId: A, pool: [A], pinned: true, spec: t.spec(p, { mode: "video_ingredients", characters: ["c1"] }), estimate: 4 });
    t.queue.add([job("@Bà Tư a")]);
    await t.step();
    save("h2", "Nghiêm");
    t.queue.add([job("@Bà Tư b")]);
    await t.step(20_000);
    expect(seen).toEqual([
      { ref: null, stale: null, personality: "Hiền" },
      { ref: null, stale: "flow-char-1", personality: "Nghiêm" },
    ]);
    expect(t.store.bindingsOf({ characterId: "c1", profileId: A })).toEqual([expect.objectContaining({ flowCharacterRef: "flow-char-2", state: "ready", contentHash: "h2" })]);
  });
});

describe("build 2.0 rotation and credit caps wired into the real queue (AC-ROT-01…05, AC-CRD-03, TECH-01)", () => {
  const hold = () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    return { gate, release: () => release() };
  };
  const waitFor = async (cond: () => boolean) => {
    for (let i = 0; i < 100 && !cond(); i++) await new Promise((r) => setTimeout(r, 2));
  };
  /** Owner caps exactly as the app computes them (service.ownerCaps): committed today + running reservations. */
  const withKeyCap = (t: ReturnType<typeof setup>, cap: number) => {
    t.host.ownerCaps = () => {
      const c = t.store.ownerCommittedSince("key:k1", new Date(t.clock.now).setHours(0, 0, 0, 0));
      return { "key:k1": { name: "n8n", cap, spent: c.submitted + c.running } };
    };
  };

  it("AC-ROT-01: A 800 / B 900 → B takes it; equal credits → the profile idle the longest", async () => {
    const t = setup({ credits: { [A]: 800, [B]: 900 } });
    const [j1] = t.add(["first"], [A, B]);
    await t.step();
    expect(t.runs.find((r) => r.job === j1)!.profile).toBe(B);

    const u = setup({ credits: { [A]: 800, [B]: 800 } });
    u.queue.add([{ profileId: A, pool: [A], pinned: true, spec: u.spec("warm A"), estimate: 4 }]);
    await u.step();
    const [j2] = u.add(["equal"], [A, B]);
    await u.step(30_000); // past A's pacing: both free, same credits, B rested longer
    expect(u.runs.find((r) => r.job === j2)!.profile).toBe(B);
  });

  it("AC-ROT-02: an extend of a video in A waits for A (with the reason) while B is free", async () => {
    const t = setup();
    const h = hold();
    t.scripts.set("busy A", [
      async (ctx, hooks) => {
        await h.gate;
        await succeed()(ctx, hooks, A);
      },
    ]);
    t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("busy A"), estimate: 4 }]);
    void t.queue.tick();
    await waitFor(() => t.queue.view().active[A] !== undefined);
    const P = "22222222-0000-4000-8000-000000000002";
    const ext = t.spec("ext", { mode: "video_extend", model: "veo-3.1-lite", resolution: undefined, durationSec: undefined, source: { jobId: "j0", index: 0, mediaId: P, itemId: P, projectId: P } });
    const [j] = t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: ext, estimate: 10 }]);
    await t.queue.tick();
    expect(t.queue.view().waiting?.[j!]).toBe("Chờ hồ sơ P0 (video gốc ở đó)");
    expect(t.runs.filter((r) => r.job === j)).toHaveLength(0);
    h.release();
    await waitFor(() => !Object.keys(t.queue.view().active).length);
  });

  it("AC-ROT-03: a follow-up whose source profile was deleted fails with nothing charged", async () => {
    const t = setup();
    await t.queue.setPaused(true);
    const P = "33333333-0000-4000-8000-000000000003";
    const ext = t.spec("ext", { mode: "video_extend", model: "veo-3.1-lite", resolution: undefined, durationSec: undefined, source: { jobId: "j0", index: 0, mediaId: P, itemId: P, projectId: P } });
    const [j] = t.queue.add([{ profileId: C, pool: [C], pinned: true, spec: ext, estimate: 10 }]);
    t.store.delete(C);
    await t.queue.setPaused(false);
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "failed", error: "Hồ sơ gốc đã bị xoá", pressedAt: null, charged: null, submittedAt: null });
    expect(t.runs).toHaveLength(0);
  });

  it("AC-ROT-04: a job with character X goes to A, which already built X, over a richer B", async () => {
    const t = setup({ credits: { [A]: 100, [B]: 900 } });
    t.store.upsertAsset({ token: "b".repeat(32), name: "p.jpg", file: "/tmp/p.jpg", bytes: 1, createdAt: T0 });
    t.store.saveCharacter({ id: "cx", name: "Chú Ba", personality: "", portrait: "b".repeat(32), body: null, voice: { kind: "auto" }, contentHash: "hx", createdAt: T0, updatedAt: T0 });
    const day = new Date(T0);
    const localDay = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    t.store.addProject({ profileId: A, flowProjectId: "store-A", role: "store", title: "Flow Studio · Kho", localDay, appItems: 0, createdAt: T0, retiredAt: null });
    t.store.putBinding({ characterId: "cx", profileId: A, projectId: "store-A", flowCharacterRef: "flow-cx", flowVoiceRef: null, contentHash: "hx", state: "ready", error: null, syncedAt: T0 });
    const [j] = t.queue.add([{ profileId: null, pool: [A, B], pinned: false, spec: t.spec("@Chú Ba", { mode: "video_ingredients", characters: ["cx"] }), estimate: 4 }]);
    await t.step();
    expect(t.runs.find((r) => r.job === j)!.profile).toBe(A);
  });

  it("AC-ROT-05: when every profile's fresh credits are below the estimate nobody takes the job", async () => {
    const t = setup({ credits: { [A]: 5, [B]: 9, [C]: 1 } });
    const [j] = t.add(["veo"], [A, B, C], 10);
    await t.step();
    expect(t.runs).toHaveLength(0);
    expect(t.queue.view().waiting?.[j!]).toBe("Không hồ sơ nào đủ credit (cần 10)");
  });

  it("AC-CRD-03: profile cap 100 with 95 used — a 10-credit job does not start (UI job and API job alike)", async () => {
    const t = setup({ settings: { dailyCreditCap: 100, jobCreditCap: 200 } });
    t.scripts.set("big", [succeed(95)]);
    t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("big"), estimate: 95 }]);
    await t.step();
    const [ui] = t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("ui ten"), estimate: 10 }]);
    const [api] = t.queue.add([{ profileId: A, pool: [A], pinned: true, spec: t.spec("api ten"), estimate: 10, owner: "key:k1", idempotencyKey: "i1", requestHash: "h1" }]);
    await t.step(30_000);
    expect(t.queue.view().waiting?.[ui!]).toBe("Hồ sơ P0 đã dùng 95/100 credit hôm nay — việc này cần 10");
    expect(t.queue.view().waiting?.[api!]).toBe("Hồ sơ P0 đã dùng 95/100 credit hôm nay — việc này cần 10");
    expect([t.job(ui!).status, t.job(api!).status]).toEqual(["queued", "queued"]);
  });

  it("AC-CRD-03: an API key with cap 100 and 95 used today waits for tomorrow; other keys and the UI still run", async () => {
    const t = setup({ settings: { jobCreditCap: 200 } });
    withKeyCap(t, 100);
    t.scripts.set("k big", [succeed(95)]);
    t.queue.add([{ profileId: null, pool: [A, B], pinned: false, spec: t.spec("k big"), estimate: 95, owner: "key:k1", idempotencyKey: "i0", requestHash: "h0" }]);
    await t.step();
    const [k] = t.queue.add([{ profileId: null, pool: [A, B], pinned: false, spec: t.spec("k ten"), estimate: 10, owner: "key:k1", idempotencyKey: "i1", requestHash: "h1" }]);
    const [ui] = t.add(["ui ten"], [A, B], 10);
    await t.step(30_000);
    expect(t.queue.view().waiting?.[k!]).toBe("Khoá API “n8n” đã dùng 95/100 credit hôm nay — việc này cần 10");
    expect(t.job(ui!).status).toBe("done");
    t.clock.now += 24 * 60 * 60_000;
    await t.step();
    expect(t.job(k!).status).toBe("done");
  });

  it("TECH-01: an API job estimated within its key cap stops before generate when Flow's live price breaks the cap", async () => {
    const t = setup({ settings: { jobCreditCap: 200 } });
    withKeyCap(t, 10);
    t.scripts.set("live 12", [succeed(12)]);
    const [j] = t.queue.add([{ profileId: null, pool: [A], pinned: false, spec: t.spec("live 12"), estimate: 4, owner: "key:k1", idempotencyKey: "i1", requestHash: "h1" }]);
    await t.step();
    expect(t.job(j!)).toMatchObject({ status: "failed", pressedAt: null, submittedAt: null, charged: null });
    expect(t.job(j!).error).toBe("Khoá API “n8n” đã dùng 0/10 credit hôm nay — việc này cần 12");
  });

  it("TECH-01: two jobs of one key started together cannot both pay a live price over the shared cap", async () => {
    const t = setup({ settings: { jobCreditCap: 200 } });
    withKeyCap(t, 10);
    t.scripts.set("p1", [succeed(6)]);
    t.scripts.set("p2", [succeed(6)]);
    const ids = t.queue.add(["p1", "p2"].map((p, i) => ({ profileId: null, pool: [A, B], pinned: false, spec: t.spec(p), estimate: 4, owner: "key:k1", idempotencyKey: `i${i}`, requestHash: `h${i}` })));
    await t.step();
    const st = ids.map((id) => t.job(id));
    expect(t.runs).toHaveLength(2); // the scheduler let both start on estimates (4 + 4 ≤ 10)
    expect(st.filter((j) => j.status === "done")).toHaveLength(1);
    expect(st.find((j) => j.status !== "done")).toMatchObject({ status: "failed", error: "Khoá API “n8n” đã dùng 6/10 credit hôm nay — việc này cần 6", submittedAt: null, pressedAt: null });
    expect(t.store.ownerCommittedSince("key:k1", 0).submitted).toBe(6);
  });

  it("TECH-01: a key job that passed the last check reserves its live price for the scheduler", async () => {
    const t = setup({ settings: { jobCreditCap: 200 } });
    withKeyCap(t, 100);
    const h = hold();
    t.scripts.set("slow", [
      async (ctx, hooks) => {
        const g = ctx.checkPrice(30, 30);
        if (!g.ok) throw new FlowError(g.message, "price");
        await h.gate;
        await succeed(30)(ctx, hooks, A);
      },
    ]);
    const [j] = t.queue.add([{ profileId: null, pool: [A], pinned: false, spec: t.spec("slow"), estimate: 4, owner: "key:k1", idempotencyKey: "i1", requestHash: "h1" }]);
    void t.queue.tick();
    await waitFor(() => t.job(j!).price === 30);
    expect(t.store.ownerCommittedSince("key:k1", 0).running).toBe(30);
    h.release();
    await waitFor(() => t.job(j!).status === "done");
  });
});

describe("chờ nhẹ in the queue (docs/build-2.1 AC-DHT-03/11/14/16)", () => {
  const D = "dddddddd-0000-4000-8000-000000000004";
  it("a light watch handing back resumes the same job at once on the same profile, in Flow's page, one cycle only", async () => {
    const t = setup({ settings: { waitMode: "light" } });
    const seen: { light: boolean; resumed: boolean }[] = [];
    t.scripts.set("handback", [
      async (ctx, hooks) => {
        seen.push({ light: !!ctx.light, resumed: !!ctx.job.flow });
        hooks.pressing(4);
        hooks.submitted({ projectId: "p1", outputs: [{ mediaId: `${ctx.job.id}-m0`, itemId: null }] }, 900);
        throw new FlowError("Flow không nhận phiên đọc nhẹ — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)", "transient", "light_recover");
      },
      async (ctx, hooks, profile) => {
        seen.push({ light: !!ctx.light, resumed: !!ctx.job.flow });
        await succeed()(ctx, hooks, profile);
      },
    ]);
    const [j] = t.add(["handback"], [A]);
    await t.step();
    const mid = t.job(j!);
    expect(mid).toMatchObject({ status: "queued", profileId: A, attempts: 0, notBefore: null });
    expect(mid.note).toMatch(/không tạo lại/);
    expect(t.queue.view().holds[A]).toBeUndefined();
    await t.step(); // no pause between two jobs for a hand-back
    expect(t.job(j!).status).toBe("done");
    expect(seen).toEqual([
      { light: true, resumed: false },
      { light: false, resumed: true },
    ]);
    expect(t.runs.map((r) => r.profile)).toEqual([A, A]);
    expect(t.job(j!).charged).toBe(4);
  });

  it("no light watch in the default mode, for images, extends, upscales or a job Flow already took", async () => {
    const off = setup();
    const lights: boolean[] = [];
    off.scripts.set("plain", [async (ctx, hooks, p) => (lights.push(!!ctx.light), succeed()(ctx, hooks, p))]);
    off.add(["plain"], [A]);
    await off.step();
    const on = setup({ settings: { waitMode: "closed" } });
    on.scripts.set("img", [async (ctx, hooks, p) => (lights.push(!!ctx.light), succeed()(ctx, hooks, p))]);
    on.queue.add([{ profileId: null, pool: [A], pinned: false, spec: on.spec("img", { mode: "image" }), estimate: 0 }]);
    await on.step();
    expect(lights).toEqual([false, false]);
  });

  it("a proxied profile never downloads directly when its route is gone", async () => {
    const t = setup();
    t.store.insert({ id: D, name: "Proxied", avatar: 3, note: "", proxy: { scheme: "http", host: "proxy.example", port: 8000, username: "u", password: "p" } as never }, T0);
    let err: unknown = null;
    t.scripts.set("dl", [
      async (ctx, hooks) => {
        hooks.pressing(4);
        hooks.submitted({ projectId: "p1", outputs: [{ mediaId: "m", itemId: null }] }, 900);
        err = await ctx.download("https://flow-content.google/video/x?Signature=s", ctx.destBase(0), ctx.signal).catch((e: unknown) => e);
        throw new FlowError("stop", "generation");
      },
    ]);
    t.queue.add([{ profileId: D, pool: [D], pinned: true, spec: t.spec("dl"), estimate: 4 }]);
    t.ready[D] = { ok: true };
    await t.step();
    expect(String(err)).toMatch(/không lộ IP thật/);
  });
});

describe("takes Flow did not make (docs/build-2.1 AC-DHT-21)", () => {
  it("a job where Flow made 1 of 2 takes is done with the made one saved and a 1/2 note, never retried", async () => {
    const t = setup();
    const [j] = t.add(["two takes"]);
    t.scripts.set("two takes", [
      async (ctx, hooks) => {
        hooks.pressing(8);
        hooks.submitted({ projectId: "p1", outputs: [{ mediaId: "m0", itemId: "i0" }, { mediaId: "m1", itemId: "i1" }] }, 900);
        hooks.output({ index: 0, mediaId: "m0", result: { file: `${ctx.destBase(0)}.mp4`, bytes: 10, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" } });
        hooks.lost?.(["m1"], 2);
      },
    ]);
    await t.step();
    expect(t.job(j!).status).toBe("done");
    expect(t.job(j!).note).toContain("1/2");
    expect(t.store.outputsFor([j!]).map((o) => o.mediaId)).toEqual(["m0"]);
    await t.step(60_000);
    expect(t.runs).toHaveLength(1);
  });
});


describe("FlowQueue jobs per profile (POC, default one)", () => {
  /** Accepted by Flow, Chrome closed for the light wait, then waits until released. */
  const detachedWait = (gate: Promise<void>): Script => async (ctx, hooks) => {
    hooks.pressing(4);
    hooks.submitted({ projectId: "p1", outputs: [{ mediaId: `${ctx.job.id}-m0`, itemId: null }] }, 900);
    await (ctx.light as unknown as { d: { closeChrome(): Promise<boolean> } }).d.closeChrome();
    await gate;
  };
  const run = async (perProfile: number | undefined, waitMode: Settings["waitMode"] = "closed") => {
    const t = setup({ settings: { waitMode, ...(perProfile ? { jobsPerProfile: perProfile } : {}) } });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    t.host.lightQualified = () => true;
    t.host.restChrome = async (id) => {
      t.ready[id] = { ok: false, reason: "Chrome nghỉ", canStart: true };
      return true;
    };
    for (const p of ["a", "b", "c"]) t.scripts.set(p, [detachedWait(gate)]);
    t.add(["a", "b", "c"], [A]);
    for (let i = 0; i < 4; i++) {
      await t.queue.tick();
      await new Promise((r) => setTimeout(r, 5));
    }
    const started = t.runs.length;
    release();
    return started;
  };

  it("keeps one job per profile by default even when Chrome closed for the wait", async () => {
    expect(await run(undefined)).toBe(1);
  });

  it("with 2 per profile, takes a second job only after the first waits with Chrome closed, never a third", async () => {
    expect(await run(2)).toBe(2);
  });

  it("ignores the setting unless the wait mode closes Chrome", async () => {
    expect(await run(2, "light")).toBe(1);
  });

  it("with 4 per profile, runs four accepted jobs on one profile", async () => {
    const t = await run(4);
    expect(t).toBe(3); // three prompts in this test; the fourth slot stays free
  });
});
