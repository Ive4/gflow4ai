import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Store } from "../src/main/store";
import type { Vault } from "../src/main/vault";
import { LogoCleaner, type LogoEngine } from "../src/main/media/logo";
import { ORIGINALS_DIR } from "../../src/studio/domain/logo";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const vault: Vault = { available: () => true, encrypt: (s) => Buffer.from(s), decrypt: (b) => Buffer.from(b).toString() };
const PROFILE = "9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e";
const OUT = "1d7c1c63-4a0e-4d7e-9b77-0b2b5f1e6a10";
const spec = { mode: "video_text" as const, prompt: "Mira", model: "omni-1.1-flash" as const, aspect: "16:9" as const, count: 1 as const, resolution: "360p" as const, durationSec: 4 as const };

/** Fake media: "<label>|<ms>|padding"; the probe reads the length from it. */
const media = (label: string, ms: number, size = 200_000) => Buffer.concat([Buffer.from(`${label}|${ms}|`), Buffer.alloc(size)]);
const probe = async (f: string) => {
  const head = fs.readFileSync(f).subarray(0, 40).toString();
  const ms = Number(head.split("|")[1]);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
};

function setup(kind: "video" | "image" = "video") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-logo-"));
  dirs.push(dir);
  const store = new Store(path.join(dir, "flow-studio.db"), vault);
  store.insert({ id: PROFILE, name: "builera.app", avatar: 1, note: "", proxy: null }, 1);
  store.insertJobs([{ id: "j1", batchId: "b", profileId: PROFILE, pool: [PROFILE], pinned: true, spec, estimate: 4 }], 1);
  const lib = path.join(dir, "lib");
  fs.mkdirSync(lib);
  const file = path.join(lib, kind === "video" ? "Mira.mp4" : "Mira.jpg");
  const original = media("ORIGINAL", 4032);
  fs.writeFileSync(file, original);
  store.insertOutput({ id: OUT, jobId: "j1", index: 0, kind, file, bytes: original.length, sha256: "orig", mime: kind === "video" ? "video/mp4" : "image/jpeg", mediaId: "m1", createdAt: 5, durationMs: kind === "video" ? 4032 : null });
  return { store, file, lib, original };
}

function cleaner(store: Store, engine: LogoEngine | null) {
  return new LogoCleaner({ store, engine, probe, probeImage: async () => ({ width: 1024, height: 768 }), log: () => {}, changed: () => {} });
}

describe("Xoá logo Gemini (desktop)", () => {
  it("replaces the library video with the cleaned copy and keeps the original next to it", async () => {
    const { store, file, lib, original } = setup();
    const seen: number[] = [];
    const engine: LogoEngine = { clean: async ({ bitrateMbps }) => (seen.push(bitrateMbps), media("CLEAN", 4032)) };
    const c = cleaner(store, engine);
    expect(c.enqueue(OUT, { enabled: true })).toBe(true);
    await c.idle();
    const o = store.getOutput(OUT)!;
    expect(o.logoState).toBe("removed");
    expect(o.file).toBe(file);
    expect(fs.readFileSync(file).subarray(0, 5).toString()).toBe("CLEAN");
    expect(o.originalFile).toBe(path.join(lib, ORIGINALS_DIR, "Mira.mp4"));
    expect(fs.readFileSync(o.originalFile!)).toEqual(original);
    expect(o.sha256).not.toBe("orig");
    expect(seen[0]).toBeGreaterThanOrEqual(8);
    expect(fs.readdirSync(lib).filter((f) => f.endsWith(".part"))).toEqual([]);
  });

  it("does nothing while the setting is off", async () => {
    const off = setup();
    const engine: LogoEngine = { clean: async () => media("CLEAN", 4032) };
    expect(cleaner(off.store, engine).enqueue(OUT, { enabled: false })).toBe(false);
    expect(off.store.getOutput(OUT)!.logoState).toBeNull();
  });

  it("manually cleans an old image even with automatic removal off and keeps its original", async () => {
    const { store, file, original } = setup("image");
    let kind: string | undefined;
    const c = cleaner(store, { clean: async (input) => { kind = input.kind; return media("CLEAN", 4032); } });
    expect(c.enqueue(OUT, { enabled: false, force: true })).toBe(true);
    await c.idle();
    const out = store.getOutput(OUT);
    expect(kind).toBe("image");
    expect(out?.logoState).toBe("removed");
    expect(fs.readFileSync(file).subarray(0, 5).toString()).toBe("CLEAN");
    if (!out?.originalFile) throw new Error("original not kept");
    expect(fs.readFileSync(out.originalFile)).toEqual(original);
  });

  it("new installations enable logo removal by default", () => {
    const { store } = setup();
    expect(store.getSettings().removeLogo).toBe(true);
  });

  it("keeps the original untouched when no clear logo is found", async () => {
    const { store, file, original } = setup();
    const engine: LogoEngine = { clean: async () => Promise.reject(new Error("视频水印检测置信度偏低，已停止导出。")) };
    const c = cleaner(store, engine);
    c.enqueue(OUT, { enabled: true });
    await c.idle();
    const o = store.getOutput(OUT)!;
    expect(o.logoState).toBe("none");
    expect(o.originalFile).toBeNull();
    expect(fs.readFileSync(file)).toEqual(original);
  });

  it("refuses a cleaned copy of a different length", async () => {
    const { store, file, original } = setup();
    const c = cleaner(store, { clean: async () => media("CLEAN", 3000) });
    c.enqueue(OUT, { enabled: true });
    await c.idle();
    expect(store.getOutput(OUT)!.logoState).toBe("failed");
    expect(fs.readFileSync(file)).toEqual(original);
  });

  it("reports a build without the engine instead of pretending", async () => {
    const { store, file, original } = setup();
    const c = cleaner(store, null);
    c.enqueue(OUT, { enabled: true });
    await c.idle();
    expect(store.getOutput(OUT)!).toMatchObject({ logoState: "failed", originalFile: null });
    expect(fs.readFileSync(file)).toEqual(original);
  });

  it("does not clean the same video twice", async () => {
    const { store } = setup();
    let calls = 0;
    const c = cleaner(store, { clean: async () => (calls++, media("CLEAN", 4032)) });
    c.enqueue(OUT, { enabled: true });
    c.enqueue(OUT, { enabled: true });
    await c.idle();
    expect(c.enqueue(OUT, { enabled: true, force: true })).toBe(false);
    await c.idle();
    expect(calls).toBe(1);
  });
});
