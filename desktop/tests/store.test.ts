import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { Store } from "../src/main/store";
import type { Vault } from "../src/main/vault";
import { StudioError } from "../../src/studio/api";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function fakeVault(available = true): Vault {
  return {
    available: () => available,
    encrypt(s) {
      if (!available) throw new StudioError("no vault", "vault");
      return Buffer.from(`ENC:${Buffer.from(s).toString("base64").split("").reverse().join("")}`);
    },
    decrypt(b) {
      const s = Buffer.from(b).toString().slice(4).split("").reverse().join("");
      return Buffer.from(s, "base64").toString();
    },
  };
}

function open(vault = fakeVault()) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-store-"));
  dirs.push(dir);
  const file = path.join(dir, "flow-studio.db");
  return { store: new Store(file, vault), file, dir };
}

const ID = "0c4f6a52-6f1e-4d1c-9d1e-2b1f1a0b9c11";
const SECRET = "S3cret-Pa55-unique-xyz";

describe("Store (AC-PRF-01/02)", () => {
  it("never writes the proxy password in plain text", () => {
    const { store, file, dir } = open();
    const rec = store.insert({ id: ID, name: "A", avatar: 1, note: "", proxy: { scheme: "http", host: "1.2.3.4", port: 8080, username: "u", password: SECRET } }, 1000);
    expect(rec.proxy).toEqual({ scheme: "http", host: "1.2.3.4", port: 8080, username: "u", hasPassword: true });
    expect(JSON.stringify(store.list())).not.toContain(SECRET);
    store.close();
    for (const f of fs.readdirSync(dir)) expect(fs.readFileSync(path.join(dir, f)).includes(Buffer.from(SECRET))).toBe(false);
    expect(fs.existsSync(file)).toBe(true);
  });

  it("returns the decrypted secret only through secret()", () => {
    const { store } = open();
    store.insert({ id: ID, name: "A", avatar: 1, note: "", proxy: { scheme: "socks5", host: "h.example", port: 1080, username: "u", password: SECRET } }, 1000);
    expect(store.secret(ID)).toEqual({ scheme: "socks5", host: "h.example", port: 1080, username: "u", password: SECRET });
  });

  it("fails closed when OS encryption is unavailable", () => {
    const { store } = open(fakeVault(false));
    expect(() => store.insert({ id: ID, name: "A", avatar: 1, note: "", proxy: { scheme: "http", host: "1.2.3.4", port: 8080, username: "u", password: SECRET } }, 1)).toThrow(StudioError);
    expect(store.list()).toHaveLength(0);
    // A proxy without password needs no vault.
    store.insert({ id: ID, name: "A", avatar: 1, note: "", proxy: { scheme: "http", host: "1.2.3.4", port: 8080 } }, 1);
    expect(store.list()).toHaveLength(1);
  });

  it("keeps or replaces the proxy on update and clears the stale check", () => {
    const { store } = open();
    store.insert({ id: ID, name: "A", avatar: 1, note: "", proxy: { scheme: "http", host: "1.2.3.4", port: 8080 } }, 1);
    store.setLastCheck(ID, { ok: true, checkedAt: 5, ip: "203.0.113.5" });
    store.update(ID, { name: "B", avatar: 2, note: "n" }, undefined, 2);
    expect(store.get(ID)).toMatchObject({ name: "B", avatar: 2, note: "n", lastCheck: { ip: "203.0.113.5" } });
    store.update(ID, { name: "B", avatar: 2, note: "n" }, { scheme: "https", host: "5.6.7.8", port: 443 }, 3);
    expect(store.get(ID)).toMatchObject({ proxy: { scheme: "https", host: "5.6.7.8" }, lastCheck: null });
    store.update(ID, { name: "B", avatar: 2, note: "n" }, null, 4);
    expect(store.get(ID)?.proxy).toBeNull();
    expect(store.secret(ID)).toBeNull();
  });

  it("keeps profiles across an app restart (AC-PRF-01)", () => {
    const { store, file } = open();
    store.insert({ id: ID, name: "Mây Sớm", avatar: 3, note: "chính", proxy: null }, 1000);
    store.setSession(ID, "signed_in", 2000);
    store.close();
    const reopened = new Store(file, fakeVault());
    expect(reopened.list()).toMatchObject([{ id: ID, name: "Mây Sớm", avatar: 3, note: "chính", session: { state: "signed_in", checkedAt: 2000 } }]);
    reopened.close();
  });

  it("upgrades a 0.1.x database in place: profiles kept, time zone/language default to 'follow proxy'", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-store-"));
    dirs.push(dir);
    const file = path.join(dir, "flow-studio.db");
    const old = new DatabaseSync(file);
    old.exec(`CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL, avatar INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
        last_opened_at INTEGER, proxy_scheme TEXT, proxy_host TEXT, proxy_port INTEGER, proxy_username TEXT, proxy_secret BLOB, proxy_check TEXT,
        session_state TEXT NOT NULL DEFAULT 'unknown', session_checked_at INTEGER);
      INSERT INTO profiles (id, name, avatar, created_at, updated_at, session_state) VALUES ('${ID}', 'Cũ', 2, 1, 1, 'signed_in');
      PRAGMA user_version = 1;`);
    old.close();
    const store = new Store(file, fakeVault());
    expect(store.get(ID)).toMatchObject({ name: "Cũ", session: { state: "signed_in" }, network: { prefs: { timezone: { mode: "proxy" }, language: { mode: "proxy" } }, applied: null } });
    store.update(ID, { name: "Cũ", avatar: 2, note: "" }, undefined, 2, { timezone: { mode: "fixed", value: "Asia/Tokyo" }, language: { mode: "system", value: null } });
    store.setNetworkApplied(ID, { at: 3, timezone: "Asia/Tokyo", languages: null });
    store.close();
    const again = new Store(file, fakeVault());
    expect(again.get(ID)?.network).toEqual({ prefs: { timezone: { mode: "fixed", value: "Asia/Tokyo" }, language: { mode: "system", value: null } }, applied: { at: 3, timezone: "Asia/Tokyo", languages: null } });
    again.close();
  });

  it("persists settings within allowed ranges", () => {
    const { store } = open();
    const queueDefaults = { jobCreditCap: 20, dailyCreditCap: 0, autoStartChrome: true, pacingSec: 10, maxConcurrent: 3, jobsPerProfile: 1, workItemsLimit: 40, libraryDir: null, parkChrome: true, agreeImageRights: true, chromeHoldSec: 15, chromeIdleMin: 10, waitMode: "full" as const, removeLogo: true, apiEnabled: false, apiPort: 47831, remoteMode: "off" as const, remoteHostname: null, remotePort: 47832 };
    expect(store.getSettings()).toEqual({ thumbIntervalSec: 2, maxRunning: 6, glass: "full", chromePath: null, signInPlain: true, ...queueDefaults });
    store.saveSettings({ thumbIntervalSec: 10, maxRunning: 12, glass: "light", chromePath: "C:\\c.exe", signInPlain: false, ...queueDefaults });
    expect(store.getSettings()).toEqual({ thumbIntervalSec: 10, maxRunning: 12, glass: "light", chromePath: "C:\\c.exe", signInPlain: false, ...queueDefaults });
  });

  it("clamps the generation limits and keeps credit caps across restarts", () => {
    const { store, file } = open();
    const base = store.getSettings();
    store.saveSettings({ ...base, jobCreditCap: 5000, dailyCreditCap: -3, pacingSec: 1, autoStartChrome: false, libraryDir: "  D:\\Flow  " });
    expect(store.getSettings()).toMatchObject({ jobCreditCap: 1000, dailyCreditCap: 0, pacingSec: 3, autoStartChrome: false, libraryDir: "D:\\Flow" });
    store.close();
    const again = new Store(file, fakeVault());
    expect(again.getSettings()).toMatchObject({ jobCreditCap: 1000, autoStartChrome: false, libraryDir: "D:\\Flow" });
    again.close();
  });

  it("keeps generation jobs, outputs and Flow credits across restarts; deleting a profile unassigns its jobs", () => {
    const { store, file } = open();
    store.insert({ id: ID, name: "A", avatar: 0, note: "", proxy: null }, 1);
    store.setFlowCredits(ID, 960, 5);
    store.setFlowProject(ID, "proj-1");
    const spec = { mode: "video_text" as const, prompt: "Mèo đi dạo", model: "omni-1.1-flash" as const, aspect: "16:9" as const, count: 1 as const, resolution: "360p" as const, durationSec: 4 as const };
    store.insertJobs(
      [
        { id: "j1", batchId: "b", profileId: ID, pool: [ID], pinned: true, spec, estimate: 4 },
        { id: "j2", batchId: "b", profileId: null, pool: [ID], pinned: false, spec: { ...spec, prompt: "Hai" }, estimate: 4 },
      ],
      10,
    );
    store.updateJob("j1", { status: "done", submittedAt: 20, charged: 4, flow: { projectId: "proj-1", outputs: [{ mediaId: "m1", itemId: "i1" }] }, updatedAt: 30 });
    store.insertOutput({ id: "o1", jobId: "j1", index: 0, kind: "video", file: "C:\\lib\\a.mp4", bytes: 100, sha256: "h", mime: "video/mp4", mediaId: "m1", createdAt: 30 });
    store.close();
    const again = new Store(file, fakeVault());
    expect(again.get(ID)?.flow).toEqual({ projectId: "proj-1", credits: 960, creditsAt: 5 });
    expect(again.queuedJobs().map((j) => j.id)).toEqual(["j2"]);
    expect(again.getJob("j1")).toMatchObject({ status: "done", charged: 4, flow: { outputs: [{ mediaId: "m1" }] }, spec: { prompt: "Mèo đi dạo" } });
    expect(again.submittedSince(0)).toEqual([{ profileId: ID, charged: 4, submittedAt: 20 }]);
    expect(again.outputsFor(["j1"]).map((o) => o.mediaId)).toEqual(["m1"]);
    again.delete(ID);
    expect(again.getJob("j1")?.profileId).toBeNull();
    again.deleteJobs(["j1"]);
    expect(again.getJob("j1")).toBeNull();
    expect(again.getOutput("o1")).toBeNull();
    again.close();
  });

  it("never deletes a running job from the list", () => {
    const { store } = open();
    store.insertJobs([{ id: "r", batchId: "b", profileId: null, pool: [], pinned: false, spec: { mode: "image", prompt: "x", model: "nano-banana-2.1", aspect: "16:9", count: 1 }, estimate: 0 }], 1);
    store.updateJob("r", { status: "running", updatedAt: 2 });
    store.deleteJobs(["r"]);
    expect(store.getJob("r")?.status).toBe("running");
  });

  it("signs in with a plain Chrome by default, also for settings saved before the option existed", () => {
    const { store } = open();
    store.saveSettings({ thumbIntervalSec: 5 } as never);
    expect(store.getSettings().signInPlain).toBe(true);
  });

  it("keeps the machine-clock note of a plain launch", () => {
    const { store } = open();
    const p = store.insert({ id: ID, name: "A", avatar: 0, note: "", proxy: null }, 1);
    store.setNetworkApplied(p.id, { at: 2, timezone: "Asia/Saigon", languages: ["en-US"], machineClock: true, wantedTimezone: "America/New_York" });
    expect(store.get(p.id)?.network.applied).toEqual({ at: 2, timezone: "Asia/Saigon", languages: ["en-US"], machineClock: true, wantedTimezone: "America/New_York" });
  });
});

describe("Store jobs per profile setting", () => {
  it("defaults to one job per profile and clamps to 1–4", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-jpp-"));
    const store = new Store(path.join(dir, "db.sqlite"), { available: () => true, encrypt: (s) => Buffer.from(s), decrypt: (b) => Buffer.from(b).toString() });
    expect(store.getSettings().jobsPerProfile).toBe(1);
    store.saveSettings({ ...store.getSettings(), jobsPerProfile: 9 });
    expect(store.getSettings().jobsPerProfile).toBe(4);
    store.saveSettings({ ...store.getSettings(), jobsPerProfile: 0 });
    expect(store.getSettings().jobsPerProfile).toBe(1);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
