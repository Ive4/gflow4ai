import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { API_AUDIT_MAX_ROWS, Store, type NewJob } from "../src/main/store";
import type { Vault } from "../src/main/vault";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const vault: Vault = { available: () => true, encrypt: (s) => Buffer.from(s), decrypt: (b) => Buffer.from(b).toString() };
const PROFILE = "9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e";
const T1 = "a".repeat(32);

function tmp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-store4-"));
  dirs.push(dir);
  return { dir, file: path.join(dir, "flow-studio.db") };
}

function fresh() {
  const { file, dir } = tmp();
  const store = new Store(file, vault);
  store.insert({ id: PROFILE, name: "builera.app", avatar: 1, note: "", proxy: null }, 1);
  return { store, file, dir };
}

const job = (id: string, over: Partial<NewJob> = {}): NewJob => ({
  id,
  batchId: "t-1",
  profileId: null,
  pool: [PROFILE],
  pinned: false,
  spec: { mode: "video_text", prompt: "Cat", model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4 },
  estimate: 4,
  ...over,
});

describe("schema v3 → v4 upgrade (spec §4)", () => {
  it("backs the old database up first and keeps profiles, jobs, outputs and assets", () => {
    const { file, dir } = tmp();
    const old = new DatabaseSync(file);
    old.exec(fs.readFileSync(path.join(__dirname, "fixtures", "store-v3.sql"), "utf8"));
    old.close();

    const store = new Store(file, vault);
    const backups = fs.readdirSync(dir).filter((f) => /^flow-studio\.db\.v3-\d+\.bak$/.test(f));
    expect(backups).toHaveLength(1);
    const bak = new DatabaseSync(path.join(dir, backups[0]!));
    expect((bak.prepare("PRAGMA user_version").get() as { user_version: number }).user_version).toBe(3);
    expect((bak.prepare("SELECT COUNT(*) AS n FROM jobs").get() as { n: number }).n).toBe(2);
    bak.close();

    expect(store.get(PROFILE)).toMatchObject({ name: "builera.app", flow: { credits: 932 } });
    const jobs = store.listJobs();
    expect(jobs).toHaveLength(2);
    expect(jobs.find((j) => j.id.startsWith("1111"))).toMatchObject({ owner: "ui", turnId: "b-1", origin: "batch", idempotencyKey: null, charged: 10, status: "done" });
    const outs = store.outputsFor(jobs.map((j) => j.id));
    expect(outs.find((o) => o.id === "o-1")).toMatchObject({ variant: "original", projectId: "ad1656e5-0d41-459f-88a8-ef118a8a68a0", favorite: false, deletedAt: null });
    expect(outs.find((o) => o.id === "o-2")).toMatchObject({ variant: "1080p" });
    expect(store.getAsset(T1)).toMatchObject({ name: "cat.jpg", kind: "image", source: "picked", rightsConfirmedAt: null });
    // The project the build-1.0 driver used becomes the profile's work project (it rolls over to the new naming).
    expect(store.projectsOf(PROFILE)).toEqual([
      { profileId: PROFILE, flowProjectId: "ad1656e5-0d41-459f-88a8-ef118a8a68a0", role: "work", title: "", localDay: "", appItems: 0, createdAt: 0, retiredAt: null },
    ]);
    store.close();
    // A second start does not back up again.
    new Store(file, vault).close();
    expect(fs.readdirSync(dir).filter((f) => f.endsWith(".bak"))).toHaveLength(1);
  });

  it("an older app refuses a newer database (schema check)", () => {
    const { file } = tmp();
    new Store(file, vault).close();
    const db = new DatabaseSync(file);
    db.exec("PRAGMA user_version = 99");
    db.close();
    expect(() => new Store(file, vault)).toThrow("Dữ liệu được tạo bởi bản Flow Studio mới hơn (schema 99)");
  });
});

describe("jobs: owner, turn, idempotency, stage time", () => {
  it("one owner cannot reuse an idempotency key; another owner can; the earlier turn is found again", () => {
    const { store } = fresh();
    store.insertJobs([job("j1", { owner: "k1", turnId: "turn-a", idempotencyKey: "req-1", requestHash: "h1", origin: "api" }), job("j2", { owner: "k1", turnId: "turn-a", origin: "api" })], 10);
    expect(() => store.insertJobs([job("j3", { owner: "k1", turnId: "turn-b", idempotencyKey: "req-1" })], 11)).toThrow();
    expect(store.getJob("j3")).toBeNull();
    store.insertJobs([job("j4", { owner: "k2", turnId: "turn-c", idempotencyKey: "req-1" })], 12);
    expect(store.jobsByIdempotency("k1", "req-1").map((j) => j.id)).toEqual(["j1", "j2"]);
    expect(store.jobsByIdempotency("k1", "nope")).toEqual([]);
    expect(store.jobsOfOwner("k1", 10).map((j) => j.id).sort()).toEqual(["j1", "j2"]);
  });

  it("records when each stage started", () => {
    const { store } = fresh();
    store.insertJobs([job("j1")], 1);
    store.updateJob("j1", { status: "running", stage: "project", updatedAt: 500 });
    expect(store.getJob("j1")).toMatchObject({ stage: "project", stageAt: 500 });
    store.updateJob("j1", { note: "x", updatedAt: 600 });
    expect(store.getJob("j1")?.stageAt).toBe(500);
  });

  it("counts an API key's credits per day from what Flow charged", () => {
    const { store } = fresh();
    store.insertJobs([job("a", { owner: "k1" }), job("b", { owner: "k1" }), job("c", { owner: "ui" })], 1);
    store.updateJob("a", { submittedAt: 100, charged: 7 });
    store.updateJob("b", { submittedAt: 50, charged: 4 });
    store.updateJob("c", { submittedAt: 100, charged: 15 });
    expect(store.ownerSpentSince("k1", 60)).toBe(7);
  });
});

describe("library outputs", () => {
  it("pages newest first, filters favourites and skips files removed from the machine", () => {
    const { store } = fresh();
    store.insertJobs([job("j1")], 1);
    for (let i = 0; i < 5; i++) store.insertOutput({ id: `o${i}`, jobId: "j1", index: i % 4, kind: "video", file: `f${i}`, bytes: 1, sha256: "x", mime: "video/mp4", mediaId: `m${i}`, createdAt: 100 + i, variant: i === 4 ? "720p" : "original" });
    const first = store.listOutputs({ limit: 2 });
    expect(first.map((o) => o.id)).toEqual(["o4", "o3"]);
    expect(first[0]?.variant).toBe("720p");
    expect(store.listOutputs({ limit: 2, before: { createdAt: first[1]!.createdAt, id: first[1]!.id } }).map((o) => o.id)).toEqual(["o2", "o1"]);
    store.setOutputFavorite("o1", true);
    store.markOutputDeleted("o3", 900);
    expect(store.listOutputs({ limit: 10, favorite: true }).map((o) => o.id)).toEqual(["o1"]);
    expect(store.listOutputs({ limit: 10 }).map((o) => o.id)).toEqual(["o4", "o2", "o1", "o0"]);
    expect(store.getOutput("o3")?.deletedAt).toBe(900);
  });
});

describe("assets and Flow uploads", () => {
  it("keeps a video's rights confirmation when the same file is picked again", () => {
    const { store } = fresh();
    store.upsertAsset({ token: T1, name: "clip.mp4", file: "f", bytes: 9, createdAt: 1, kind: "video", mime: "video/mp4", durationMs: 8000, rightsConfirmedAt: 50, source: "picked" });
    store.upsertAsset({ token: T1, name: "clip (2).mp4", file: "f", bytes: 9, createdAt: 2, kind: "video", mime: "video/mp4", durationMs: 8000, rightsConfirmedAt: null });
    expect(store.getAsset(T1)).toMatchObject({ name: "clip (2).mp4", kind: "video", durationMs: 8000, rightsConfirmedAt: 50 });
  });
  it("AC-EDT-04: remembers an upload per profile and project", () => {
    const { store } = fresh();
    store.putUpload(T1, PROFILE, "proj-1", "media-1", 5);
    expect(store.getUpload(T1, PROFILE, "proj-1")).toBe("media-1");
    expect(store.getUploadRef(T1, PROFILE, "proj-1")).toEqual({ mediaId: "media-1", itemId: null });
    store.putUpload(T1, PROFILE, "proj-1", "media-1", 6, "item-1");
    expect(store.getUploadRef(T1, PROFILE, "proj-1")).toEqual({ mediaId: "media-1", itemId: "item-1" });
    expect(store.getUpload(T1, PROFILE, "proj-2")).toBeNull();
    store.delete(PROFILE);
    expect(store.getUpload(T1, PROFILE, "proj-1")).toBeNull();
  });
});

describe("Flow projects and characters", () => {
  it("adds, counts and retires work projects", () => {
    const { store } = fresh();
    store.addProject({ profileId: PROFILE, flowProjectId: "w1", role: "work", title: "Flow Studio · 03/11 · #1", localDay: "2026-11-03", appItems: 0, createdAt: 10, retiredAt: null });
    store.countProjectItems(PROFILE, "w1", 2);
    store.retireProject(PROFILE, "w1", 99);
    expect(store.projectsOf(PROFILE)[0]).toMatchObject({ appItems: 2, retiredAt: 99 });
  });

  it("a changed character makes its ready builds stale; deleting only hides it", () => {
    const { store } = fresh();
    const c = { id: "c1", name: "Bà Tư", personality: "", portrait: T1, body: null, voice: { kind: "preset" as const, preset: "Sulafat" }, contentHash: "h1", createdAt: 1, updatedAt: 1 };
    store.saveCharacter(c);
    store.putBinding({ characterId: "c1", profileId: PROFILE, projectId: "s1", flowCharacterRef: "fc-1", flowVoiceRef: null, contentHash: "h1", state: "ready", error: null, syncedAt: 2 });
    store.saveCharacter({ ...c, personality: "Vui", updatedAt: 3 });
    expect(store.bindingsOf({ characterId: "c1" })[0]?.state).toBe("ready");
    store.saveCharacter({ ...c, personality: "Vui", contentHash: "h2", updatedAt: 4 });
    expect(store.bindingsOf({ characterId: "c1" })[0]).toMatchObject({ state: "stale", flowCharacterRef: "fc-1" });
    expect(store.getCharacter("c1")).toMatchObject({ personality: "Vui", voice: { kind: "preset", preset: "Sulafat" } });
    store.deleteCharacter("c1", 9);
    expect(store.listCharacters()).toEqual([]);
    expect(store.listCharacters(true)[0]?.deletedAt).toBe(9);
    expect(store.bindingsOf({ profileId: PROFILE })).toHaveLength(1);
  });
});

describe("API keys and audit", () => {
  it("stores only the hash, finds keys by it and revokes immediately", () => {
    const { store, dir } = fresh();
    store.addApiKey({ id: "k1", name: "n8n", prefix: "fsk_ab12", sha256: "f".repeat(64), scopes: ["read", "generate"], dailyCap: 100, createdAt: 1, lastUsedAt: null, revokedAt: null, remote: false });
    expect(store.apiKeyByHash("f".repeat(64))).toMatchObject({ id: "k1", scopes: ["read", "generate"], dailyCap: 100 });
    store.updateApiKey("k1", { dailyCap: 50 });
    store.revokeApiKey("k1", 7);
    expect(store.listApiKeys()[0]).toMatchObject({ dailyCap: 50, revokedAt: 7 });
    store.close();
    for (const f of fs.readdirSync(dir)) expect(fs.readFileSync(path.join(dir, f)).includes(Buffer.from("fsk_ab12SECRET"))).toBe(false);
  });

  it("keeps at most 5,000 audit rows and nothing older than 7 days", () => {
    const { store } = fresh();
    const now = 10 * 24 * 60 * 60_000;
    store.addAudit({ ts: now - 8 * 24 * 60 * 60_000, keyId: null, transport: "rest", method: "GET", route: "/v1/health", status: 200, ms: 1 });
    for (let i = 0; i < API_AUDIT_MAX_ROWS + 5; i++) store.addAudit({ ts: now + i, keyId: "k1", transport: "rest", method: "GET", route: "/v1/status", status: 200, ms: 1 });
    const rows = store.listAudit(10_000, now + API_AUDIT_MAX_ROWS + 5);
    expect(rows).toHaveLength(API_AUDIT_MAX_ROWS);
    expect(rows.every((r) => r.ts >= now)).toBe(true);
    expect(rows[0]?.ts).toBe(now + API_AUDIT_MAX_ROWS + 4);
    // Reading never shows rows older than 7 days, even before the next prune.
    expect(store.listAudit(10_000, now + 8 * 24 * 60 * 60_000)).toHaveLength(0);
  });
});
