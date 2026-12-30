/**
 * Local REST API over real HTTP on 127.0.0.1 (AC-API-01…15). The queue is paused and no Chrome exists:
 * these tests check the door (auth, scopes, limits, ownership, idempotency) and what is stored/returned.
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { API_KEY_RE } from "../../src/studio/domain/apiRules";
import { LOGO_MAX_BYTES } from "../../src/studio/domain/logo";
import { apiHarness, MP4, PNG, type Harness } from "./apiHarness";

const hs: Harness[] = [];
async function setup(opts: { profile?: boolean; logoEngine?: import("../src/main/media/logo").LogoEngine | null } = {}) {
  const h = await apiHarness({ ...(opts.logoEngine !== undefined ? { logoEngine: opts.logoEngine } : {}) });
  hs.push(h);
  if (opts.profile !== false) await h.profile();
  return h;
}
afterEach(async () => {
  for (const h of hs.splice(0)) await h.close();
});

const OMNI = { mode: "video_text", model: "omni-1.1-flash", prompt: "纸船漂流在雨夜街头", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4 };
const jobsInStore = (h: Harness) => h.store.listJobs(10_000).length;
const idem = (k: string) => ({ "idempotency-key": k });

async function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const p = (s.address() as net.AddressInfo).port;
      s.close(() => resolve(p));
    });
  });
}

describe("server switch (AC-API-01)", () => {
  it("listens on 127.0.0.1:<port> only, and a busy port turns the switch back off with a clear message", async () => {
    const h = await setup();
    await h.svc.api.stop();
    const port = await freePort();
    const v = await h.svc.api.setServer({ enabled: true, port });
    expect(v).toMatchObject({ enabled: true, port, listening: true, error: null });
    expect(h.svc.snapshot().settings).toMatchObject({ apiEnabled: true, apiPort: port });
    const ok = await fetch(`http://127.0.0.1:${port}/v1/health`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true, version: "9.9.9-test", instance: h.svc.api.instanceId });
    const lan = Object.values(os.networkInterfaces())
      .flat()
      .find((i) => i && i.family === "IPv4" && !i.internal)?.address;
    if (lan) {
      const reached = await new Promise<boolean>((resolve) => {
        const s = net.connect({ host: lan, port }, () => {
          s.destroy();
          resolve(true);
        });
        s.on("error", () => resolve(false));
      });
      expect(reached).toBe(false);
    }
    await h.svc.api.setServer({ enabled: false, port });
    const blocker = net.createServer().listen(port, "127.0.0.1");
    await new Promise((r) => blocker.once("listening", r));
    try {
      await expect(h.svc.api.setServer({ enabled: true, port })).rejects.toThrow(`端口 ${port} 已被占用`);
      expect(h.svc.snapshot().api).toMatchObject({ enabled: false, listening: false });
      expect(h.svc.snapshot().settings.apiEnabled).toBe(false);
    } finally {
      blocker.close();
    }
    await expect(h.svc.api.setServer({ enabled: true, port: 80 })).rejects.toThrow("端口须在 1024 到 65535 之间");
  });

  it("is off by default and the UI settings patch cannot switch it", async () => {
    const h = await setup();
    expect(h.svc.snapshot().settings).toMatchObject({ apiEnabled: false, apiPort: 47831 });
    await h.svc.updateSettings({ apiEnabled: true, apiPort: 5000 } as never);
    expect(h.svc.snapshot().settings).toMatchObject({ apiEnabled: false, apiPort: 47831 });
  });
});

describe("door checks (AC-API-02, AC-API-03)", () => {
  it("refuses any Origin with 403 and a foreign Host with 421, as problem+json without CORS headers", async () => {
    const h = await setup();
    const { key } = h.key();
    for (const p of ["/v1/status", "/v1/health", "/mcp"]) {
      const r = await h.call(p === "/mcp" ? "POST" : "GET", p, { key, headers: { origin: "https://evil.example" }, ...(p === "/mcp" ? { body: { jsonrpc: "2.0", id: 1, method: "ping" } } : {}) });
      expect(r.status).toBe(403);
      expect(r.headers["content-type"]).toContain("application/problem+json");
      expect(r.json).toMatchObject({ status: 403, code: "origin_forbidden", type: "urn:flowstudio:problem:origin_forbidden" });
      expect(Object.keys(r.headers).some((k) => k.startsWith("access-control-"))).toBe(false);
    }
    const host = await h.call("GET", "/v1/status", { key, headers: { host: `192.168.1.5:${h.port}` } });
    expect(host.status).toBe(421);
    expect(host.json.code).toBe("host_mismatch");
    const local = await h.call("GET", "/v1/status", { key, headers: { host: `localhost:${h.port}` } });
    expect(local.status).toBe(200);
    expect(Object.keys(local.headers).some((k) => k.startsWith("access-control-"))).toBe(false);
  });

  it("POST /v1/jobs: no key / wrong key / revoked key → 401, read-only key → 403", async () => {
    const h = await setup();
    const send = (key?: string) => h.call("POST", "/v1/jobs", { key, body: OMNI, headers: idem("a") });
    expect((await send()).status).toBe(401);
    expect((await send()).headers["www-authenticate"]).toContain("Bearer");
    expect((await send(`fsk_${"x".repeat(32)}`)).status).toBe(401);
    const revoked = h.key();
    h.svc.api.revokeKey(revoked.id);
    const r = await send(revoked.key);
    expect(r.status).toBe(401);
    expect(r.json.detail).toContain("吊销");
    const reader = h.key(["read"]);
    const f = await send(reader.key);
    expect(f.status).toBe(403);
    expect(f.json.code).toBe("forbidden");
    expect(jobsInStore(h)).toBe(0);
  });

  it("health and openapi.json need no key; the OpenAPI document describes every route", async () => {
    const h = await setup();
    expect((await h.call("GET", "/v1/health")).json).toEqual({ ok: true, version: "9.9.9-test", instance: h.svc.api.instanceId });
    const doc = (await h.call("GET", "/v1/openapi.json")).json;
    expect(doc.openapi).toBe("3.1.0");
    for (const p of [
      "/v1/status",
      "/v1/profiles",
      "/v1/models",
      "/v1/references",
      "/v1/jobs",
      "/v1/jobs/{id}",
      "/v1/jobs/{id}/wait",
      "/v1/jobs/{id}/cancel",
      "/v1/jobs/{id}/retry",
      "/v1/outputs",
      "/v1/outputs/{id}",
      "/v1/outputs/{id}/reference",
      "/v1/outputs/{id}/redownload",
      "/v1/outputs/{id}/clean-logo",
      "/v1/outputs/{id}/extend",
      "/v1/outputs/{id}/edit",
      "/v1/outputs/{id}/upscale",
      "/v1/outputs/{id}/content",
      "/v1/characters",
      "/v1/characters/sync",
      "/v1/characters/{id}",
      "/v1/voices",
      "/mcp",
    ]) {
      expect(doc.paths[p], p).toBeTruthy();
    }
    expect(doc.components.schemas.JobBody.properties.durationSec).toBeTruthy();
    expect(doc.paths["/v1/characters/{id}"].delete).toBeTruthy();
  });
});

describe("keys (AC-API-04)", () => {
  it("shows fsk_ + 32 characters once; the database keeps only the 8-character prefix and the SHA-256", async () => {
    const h = await setup();
    const r = h.svc.api.createKey({ name: "n8n", scopes: ["read", "generate"], dailyCap: 200 });
    expect(r.key).toHaveLength(36);
    expect(API_KEY_RE.test(r.key)).toBe(true);
    expect(r.view).toMatchObject({ name: "n8n", prefix: r.key.slice(0, 8), scopes: ["read", "generate"], dailyCap: 200 });
    expect(JSON.stringify(h.svc.snapshot())).not.toContain(r.key.slice(8));
    const db = new DatabaseSync(path.join(h.dataDir, "flow-studio.db"));
    const rows = db.prepare("SELECT * FROM api_keys").all() as Record<string, unknown>[];
    db.close();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.prefix).toBe(r.key.slice(0, 8));
    expect(rows[0]!.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rows)).not.toContain(r.key.slice(8));
    const raw = fs.readFileSync(path.join(h.dataDir, "flow-studio.db"));
    expect(raw.includes(Buffer.from(r.key.slice(8)))).toBe(false);
    expect(() => h.svc.api.createKey({ name: "N8N", scopes: ["read"], dailyCap: 0 })).toThrow("已存在同名密钥");
  });
});

describe("jobs (AC-API-05, AC-API-06, AC-API-09)", () => {
  it("rejects a 5-second Omni with errors.durationSec and queues nothing", async () => {
    const h = await setup();
    const { key } = h.key();
    const r = await h.call("POST", "/v1/jobs", { key, body: { ...OMNI, durationSec: 5 }, headers: idem("bad-1") });
    expect(r.status).toBe(422);
    expect(r.json.code).toBe("invalid");
    expect(r.json.errors.durationSec).toBeTruthy();
    const veo = await h.call("POST", "/v1/jobs", { key, body: { ...OMNI, model: "veo-3.1-quality", resolution: undefined, durationSec: undefined, mode: "video_ingredients", references: [] }, headers: idem("bad-2") });
    expect(veo.status).toBe(201); // nothing attached: Flow treats it as text-to-video
    expect(jobsInStore(h)).toBe(1);
  });

  it("requires Idempotency-Key; same key + same body → the same job (200), other body → 409; one job in total", async () => {
    const h = await setup();
    const { key, owner } = h.key();
    expect((await h.call("POST", "/v1/jobs", { key, body: OMNI })).json.code).toBe("idempotency_required");
    const first = await h.call("POST", "/v1/jobs", { key, body: OMNI, headers: idem("scene-1") });
    expect(first.status).toBe(201);
    expect(first.headers.location).toBe(`/v1/jobs/${first.json.id}`);
    expect(first.json).toMatchObject({ status: "queued", mode: "video_text", model: "omni-1.1-flash", estimate: 4 });
    const { prompt, ...rest } = OMNI;
    const again = await h.call("POST", "/v1/jobs", { key, body: { ...rest, prompt }, headers: idem("scene-1") });
    expect(again.status).toBe(200);
    expect(again.json.id).toBe(first.json.id);
    const other = await h.call("POST", "/v1/jobs", { key, body: { ...OMNI, prompt: "另一个提示词" }, headers: idem("scene-1") });
    expect(other.status).toBe(409);
    expect(other.json.code).toBe("idempotency_conflict");
    expect(jobsInStore(h)).toBe(1);
    // A second key may reuse the same Idempotency-Key value for its own job.
    const b = h.key();
    expect((await h.call("POST", "/v1/jobs", { key: b.key, body: OMNI, headers: idem("scene-1") })).status).toBe(201);
    expect(jobsInStore(h)).toBe(2);
    const j = h.store.getJob(first.json.id)!;
    expect(j).toMatchObject({ owner, origin: "api", idempotencyKey: "scene-1" });
    expect(h.svc.snapshot().jobs.find((x) => x.id === j.id)?.ownerLabel).toMatch(/^test-/);
  });

  it("a key with a 100/day cap that used 95 cannot queue a 10-credit job (429 daily_cap, 0 jobs)", async () => {
    const h = await setup();
    const k = h.key(["read", "generate"], { dailyCap: 100 });
    const used = h.doneJob(k.owner, {});
    h.store.updateJob(used.job.id, { charged: 95, updatedAt: Date.now() });
    const before = jobsInStore(h);
    const r = await h.call("POST", "/v1/jobs", { key: k.key, body: { mode: "video_text", model: "veo-3.1-lite", prompt: "细雨", aspect: "16:9", count: 1 }, headers: idem("cap-1") });
    expect(r.status).toBe(429);
    expect(r.json.code).toBe("daily_cap");
    expect(r.json.detail).toContain("95/100");
    expect(jobsInStore(h)).toBe(before);
    const small = await h.call("POST", "/v1/jobs", { key: k.key, body: OMNI, headers: idem("cap-2") });
    expect(small.status).toBe(201); // 95 + 4 ≤ 100
    expect(h.svc.api.view().keys[0]!.spentToday).toBe(99);
  });

  it("answers 409 no_profiles when the app has no profile yet", async () => {
    const h = await setup({ profile: false });
    const { key } = h.key();
    const r = await h.call("POST", "/v1/jobs", { key, body: OMNI, headers: idem("np") });
    expect(r.status).toBe(409);
    expect(r.json.code).toBe("no_profiles");
  });

  it("POST /v1/jobs/{id}/retry enforces ownership, dailyCap, uncertain/confirm_paid 409, and 0-credit resume", async () => {
    const h = await setup();
    const a = h.key(["read", "generate"], { dailyCap: 10 });
    const b = h.key(["read", "generate"]);
    const created = (await h.call("POST", "/v1/jobs", { key: a.key, body: { mode: "video_text", model: "veo-3.1-lite", prompt: "山谷日出", aspect: "16:9", count: 1 }, headers: idem("rt-1") })).json;
    // Another key gets 404.
    expect((await h.call("POST", `/v1/jobs/${created.id}/retry`, { key: b.key })).status).toBe(404);
    // Queued job cannot be retried (422).
    expect((await h.call("POST", `/v1/jobs/${created.id}/retry`, { key: a.key })).status).toBe(422);

    // Uncertain submit -> 409 uncertain without force (even if dailyCap would be tight).
    h.store.updateJob(created.id, { status: "failed", pressedAt: Date.now() - 1000, flow: null, updatedAt: Date.now() });
    const unc = await h.call("POST", `/v1/jobs/${created.id}/retry`, { key: a.key });
    expect(unc.status).toBe(409);
    expect(unc.json.code).toBe("uncertain");

    // Exhaust cap with another done job (10/10) -> forced retry must fail 429 daily_cap.
    const spent = h.doneJob(a.owner, {});
    h.store.updateJob(spent.job.id, { charged: 10, updatedAt: Date.now() });
    const capHit = await h.call("POST", `/v1/jobs/${created.id}/retry`, { key: a.key, body: { force: true } });
    expect(capHit.status).toBe(429);
    expect(capHit.json.code).toBe("daily_cap");

    // Resume (Flow already finished, 0 outputs saved -> 0 credit) succeeds even when dailyCap is exhausted!
    h.store.updateJob(created.id, { status: "failed", flow: { projectId: "p-1", outputs: [{ mediaId: "m-1", itemId: "i-1" }] }, updatedAt: Date.now() });
    const resumed = await h.call("POST", `/v1/jobs/${created.id}/retry`, { key: a.key });
    expect(resumed.status).toBe(200);
    expect(resumed.json.status).toBe("queued");

    // Confirm paid (all outputs already saved) -> 409 confirm_paid without force.
    const paidJob = h.doneJob(b.owner, {});
    h.store.updateJob(paidJob.job.id, { status: "failed", updatedAt: Date.now() });
    const needConfirm = await h.call("POST", `/v1/jobs/${paidJob.job.id}/retry`, { key: b.key });
    expect(needConfirm.status).toBe(409);
    expect(needConfirm.json.code).toBe("confirm_paid");
    const forced = await h.call("POST", `/v1/jobs/${paidJob.job.id}/retry`, { key: b.key, body: { force: true } });
    expect(forced.status).toBe(200);
    expect(forced.json.status).toBe("queued");
  });
});

describe("ownership (AC-API-07) and references (AC-API-11)", () => {
  it("another key or the UI's jobs and outputs are 404 for GET, cancel, content and output actions", async () => {
    const h = await setup();
    const a = h.key();
    const b = h.key();
    const ja = (await h.call("POST", "/v1/jobs", { key: a.key, body: OMNI, headers: idem("a1") })).json.id;
    const ui = h.doneJob("ui", {});
    const mine = h.doneJob(a.owner, {});
    for (const [m, p] of [
      ["GET", `/v1/jobs/${ja}`],
      ["POST", `/v1/jobs/${ja}/cancel`],
      ["GET", `/v1/jobs/${ui.job.id}`],
      ["GET", `/v1/outputs/${ui.outputId}`],
      ["GET", `/v1/outputs/${ui.outputId}/content`],
      ["GET", `/v1/outputs/${mine.outputId}`],
      ["PATCH", `/v1/outputs/${mine.outputId}`],
      ["DELETE", `/v1/outputs/${mine.outputId}`],
      ["POST", `/v1/outputs/${mine.outputId}/reference`],
      ["POST", `/v1/outputs/${mine.outputId}/redownload`],
      ["POST", `/v1/outputs/${mine.outputId}/clean-logo`],
      ["GET", `/v1/outputs/${mine.outputId}/content`],
    ] as const) {
      const r = await h.call(m, p, { key: b.key, ...(m === "PATCH" ? { body: { favorite: true } } : {}) });
      expect(r.status, `${m} ${p}`).toBe(404);
    }
    expect(h.store.getJob(ja)!.status).toBe("queued");
    expect((await h.call("GET", `/v1/jobs/${ja}`, { key: a.key })).status).toBe(200);
    const list = (await h.call("GET", "/v1/jobs", { key: b.key })).json;
    expect(list.jobs).toEqual([]);
    const outList = (await h.call("GET", "/v1/outputs", { key: b.key })).json;
    expect(outList.outputs).toEqual([]);
    const content = await h.call("GET", `/v1/outputs/${mine.outputId}/content`, { key: a.key, headers: { range: "bytes=0-9" } });
    expect(content.status).toBe(206);
    expect(content.headers["content-range"]).toBe("bytes 0-9/4096");
  });

  it("uploads an image as a ref only its key can use; a video needs X-Rights-Confirmed: true", async () => {
    const h = await setup();
    const a = h.key();
    const b = h.key();
    const img = await h.call("POST", "/v1/references", { key: a.key, raw: PNG, headers: { "content-type": "image/png", "x-file-name": encodeURIComponent("首帧.png") } });
    expect(img.status).toBe(201);
    expect(img.json).toMatchObject({ kind: "image", name: "首帧.png" });
    expect(img.json.ref).toMatch(/^[0-9a-f]{32}$/);
    const frames = { mode: "video_frames", model: "veo-3.1-fast", prompt: "升空远去", aspect: "16:9", count: 1, startImage: img.json.ref };
    expect((await h.call("POST", "/v1/jobs", { key: a.key, body: frames, headers: idem("f1") })).status).toBe(201);
    const stolen = await h.call("POST", "/v1/jobs", { key: b.key, body: frames, headers: idem("f1") });
    expect(stolen.status).toBe(422);
    expect(stolen.json.errors.startImage).toBeTruthy();
    const noRights = await h.call("POST", "/v1/references", { key: a.key, raw: MP4, headers: { "content-type": "video/mp4" } });
    expect(noRights.status).toBe(422);
    expect(noRights.json.code).toBe("rights_required");
    const vid = await h.call("POST", "/v1/references", { key: a.key, raw: MP4, headers: { "content-type": "video/mp4", "x-rights-confirmed": "true", "x-file-name": "clip.mov" } });
    expect(vid.status).toBe(201);
    expect(vid.json).toMatchObject({ kind: "video", name: "clip.mp4" });
    expect(h.store.getAsset(vid.json.ref)?.rightsConfirmedAt).not.toBeNull();
    expect(fs.readdirSync(path.join(h.dataDir, "api-uploads"))).toEqual([]);
    const text = await h.call("POST", "/v1/references", { key: a.key, raw: "hello", headers: { "content-type": "text/plain" } });
    expect(text.status).toBe(415);
  });
});

describe("outputs lifecycle and profiles (REST)", () => {
  it("lists, filters, inspects, favorites, reuses as reference, deletes, redownloads, and cleans logo on owned outputs", async () => {
    const h = await setup();
    const k = h.key();
    const vid = h.doneJob(k.owner, { prompt: "霓虹街道" }, { kind: "video" });
    const img = h.doneJob(k.owner, { mode: "image", model: "nano-banana-2.1", prompt: "雪山晨光" }, { kind: "image" });
    h.doneJob("ui", { prompt: "界面任务" }, { kind: "image" });

    // List all owned outputs (never includes UI output).
    const all = await h.call("GET", "/v1/outputs", { key: k.key });
    expect(all.status).toBe(200);
    expect(all.json.outputs).toHaveLength(2);
    for (const o of all.json.outputs) {
      expect(o.downloadUrl).toContain(`/v1/outputs/${o.id}/content?k=${k.id}`);
      expect(o.file).toBeUndefined();
      expect(o.profileId).toBeUndefined();
    }

    // Filter by kind and job_id.
    const onlyImg = await h.call("GET", `/v1/outputs?kind=image&job_id=${img.job.id}`, { key: k.key });
    expect(onlyImg.json.outputs.map((o: { id: string }) => o.id)).toEqual([img.outputId]);

    // Favorite toggle + filter favorite=true / favorite=false.
    const fav = await h.call("PATCH", `/v1/outputs/${img.outputId}`, { key: k.key, body: { favorite: true } });
    expect(fav.status).toBe(200);
    expect(fav.json.favorite).toBe(true);
    expect((await h.call("GET", "/v1/outputs?favorite=true", { key: k.key })).json.outputs.map((o: { id: string }) => o.id)).toEqual([img.outputId]);
    expect((await h.call("GET", "/v1/outputs?favorite=false", { key: k.key })).json.outputs.map((o: { id: string }) => o.id)).toEqual([vid.outputId]);

    // Use image output as reference -> registers asset_owners so caller can generate with it; video rejected with 422.
    expect((await h.call("POST", `/v1/outputs/${vid.outputId}/reference`, { key: k.key })).status).toBe(422);
    const refRes = await h.call("POST", `/v1/outputs/${img.outputId}/reference`, { key: k.key });
    expect(refRes.status).toBe(201);
    expect(refRes.json).toMatchObject({ kind: "image" });
    expect(h.store.assetOwnedBy(refRes.json.ref, k.owner)).toBe(true);
    const genFromOut = await h.call("POST", "/v1/jobs", {
      key: k.key,
      body: { mode: "video_frames", model: "veo-3.1-fast", prompt: "云层翻涌", aspect: "16:9", count: 1, startImage: refRes.json.ref },
      headers: idem("from-out-1"),
    });
    expect(genFromOut.status).toBe(201);

    // Clean logo without engine -> 503 unavailable.
    const noEngine = await h.call("POST", `/v1/outputs/${vid.outputId}/clean-logo`, { key: k.key });
    expect(noEngine.status).toBe(503);
    expect(noEngine.json.code).toBe("unavailable");

    // Redownload while file still exists -> 422 invalid.
    expect((await h.call("POST", `/v1/outputs/${vid.outputId}/redownload`, { key: k.key })).status).toBe(422);

    // Delete output removes disk file, second delete returns 404, redownload re-queues job (0 credit).
    const del = await h.call("DELETE", `/v1/outputs/${vid.outputId}`, { key: k.key });
    expect(del.status).toBe(200);
    expect(del.json).toEqual({ id: vid.outputId, deleted: true });
    expect(fs.existsSync(vid.file)).toBe(false);
    expect((await h.call("DELETE", `/v1/outputs/${vid.outputId}`, { key: k.key })).status).toBe(404);
    const redl = await h.call("POST", `/v1/outputs/${vid.outputId}/redownload`, { key: k.key });
    expect(redl.status).toBe(200);
    expect(redl.json).toMatchObject({ id: vid.job.id, status: "queued" });
  });

  it("POST /v1/outputs/{id}/clean-logo rejects >LOGO_MAX_BYTES with 413 and queues pending when engine is present", async () => {
    const h = await setup({
      logoEngine: {
        clean({ signal }) {
          return new Promise<Uint8Array>((_resolve, reject) => {
            if (signal.aborted) {
              reject(new Error("aborted"));
              return;
            }
            signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
          });
        },
      },
    });
    const k = h.key();
    const vid = h.doneJob(k.owner, {}, { kind: "video" });
    const big = h.doneJob(k.owner, {}, { kind: "video" });
    // Simulate oversized output row in DB.
    const db = new DatabaseSync(path.join(h.dataDir, "flow-studio.db"));
    db.prepare("UPDATE outputs SET bytes = ? WHERE id = ?").run(LOGO_MAX_BYTES + 1, big.outputId);
    db.close();
    expect((await h.call("POST", `/v1/outputs/${big.outputId}/clean-logo`, { key: k.key })).status).toBe(413);
    const ok = await h.call("POST", `/v1/outputs/${vid.outputId}/clean-logo`, { key: k.key });
    expect(ok.status).toBe(200);
    expect(ok.json.logo).toMatchObject({ state: "pending", hasOriginal: false });
  });
});

describe("follow-ups (AC-API-12)", () => {
  it("an Omni 1.1 output cannot be extended (422 not_extendable); a Veo output → 201 on the profile that made it", async () => {
    const h = await setup();
    const second = await h.profile("备用配置文件");
    const k = h.key();
    const omni = h.doneJob(k.owner, { model: "omni-1.1-flash", resolution: "360p", durationSec: 4 });
    const r = await h.call("POST", `/v1/outputs/${omni.outputId}/extend`, { key: k.key, body: { prompt: "继续镜头" }, headers: idem("e1") });
    expect(r.status).toBe(422);
    expect(r.json.code).toBe("not_extendable");
    const veo = h.doneJob(k.owner, {}, { profileId: second });
    const ok = await h.call("POST", `/v1/outputs/${veo.outputId}/extend`, { key: k.key, body: { prompt: "飞向远方" }, headers: idem("e2") });
    expect(ok.status).toBe(201);
    expect(ok.json).toMatchObject({ mode: "video_extend", sourceOutputId: veo.outputId, estimate: 12 });
    const rec = h.store.getJob(ok.json.id)!;
    expect(rec).toMatchObject({ profileId: second, pinned: true, owner: k.owner });
    const replay = await h.call("POST", `/v1/outputs/${veo.outputId}/extend`, { key: k.key, body: { prompt: "飞向远方" }, headers: idem("e2") });
    expect(replay.status).toBe(200);
    expect(replay.json.id).toBe(ok.json.id);
    expect((await h.call("POST", `/v1/outputs/${omni.outputId}/edit`, { key: k.key, body: { prompt: "换成黄昏天空" }, headers: idem("e3") })).status).toBe(201);
    // An extended video is a Flow scene: Flow extends it again but does not edit it.
    const scene = h.doneJob(k.owner, { mode: "video_extend" });
    expect((await h.call("POST", `/v1/outputs/${scene.outputId}/edit`, { key: k.key, body: { prompt: "换成黄昏天空" }, headers: idem("e4") })).json.code).toBe("not_editable");
    const img = h.doneJob(k.owner, { mode: "image", model: "nano-banana-2.1" }, { kind: "image" });
    expect((await h.call("POST", `/v1/outputs/${img.outputId}/upscale`, { key: k.key, headers: idem("e5") })).json.code).toBe("not_upscalable");
    const up = await h.call("POST", `/v1/outputs/${veo.outputId}/upscale`, { key: k.key, headers: idem("u1") });
    expect(up.status).toBe(201);
    expect(up.json).toMatchObject({ mode: "video_upscale", estimate: 0 });
  });
});

describe("long-poll (AC-API-08)", () => {
  it("returns at the requested time with the current state, and at once when the job changes", async () => {
    const h = await setup();
    const { key } = h.key();
    const id = (await h.call("POST", "/v1/jobs", { key, body: OMNI, headers: idem("w1") })).json.id;
    const short = await h.call("GET", `/v1/jobs/${id}/wait?timeout=1`, { key });
    expect(short.status).toBe(200);
    expect(short.headers["x-wait-result"]).toBe("timeout");
    expect(short.json.status).toBe("queued");
    expect(short.ms).toBeGreaterThan(900);
    expect(short.ms).toBeLessThan(2500);
    const waiting = h.call("GET", `/v1/jobs/${id}/wait?timeout=30`, { key });
    await new Promise((r) => setTimeout(r, 200));
    await h.svc.cancelJob(id);
    const woke = await waiting;
    expect(woke.headers["x-wait-result"]).toBe("final");
    expect(woke.json.status).toBe("cancelled");
    expect(woke.ms).toBeLessThan(3000);
  });

  it(
    "caps timeout=120 at 50 seconds",
    async () => {
      const h = await setup();
      const { key } = h.key();
      const id = (await h.call("POST", "/v1/jobs", { key, body: OMNI, headers: idem("w2") })).json.id;
      const r = await h.call("GET", `/v1/jobs/${id}/wait?timeout=120`, { key });
      expect(r.headers["x-wait-result"]).toBe("timeout");
      expect(r.ms).toBeGreaterThanOrEqual(49_000);
      expect(r.ms).toBeLessThanOrEqual(51_000);
    },
    60_000,
  );
});

describe("limits, privacy, speed, log (AC-API-10, 13, 14, 15)", () => {
  it("the 61st request in a minute gets 429 with Retry-After", async () => {
    const h = await setup();
    const { key } = h.key();
    for (let i = 0; i < 60; i++) expect((await h.call("GET", "/v1/models", { key })).status).toBe(200);
    const r = await h.call("GET", "/v1/models", { key });
    expect(r.status).toBe(429);
    expect(r.json.code).toBe("rate_limited");
    expect(Number(r.headers["retry-after"])).toBeGreaterThan(0);
    // Other keys are not affected.
    expect((await h.call("GET", "/v1/models", { key: h.key().key })).status).toBe(200);
  });

  it("status, profiles and jobs never contain emails, profile names, proxies, cookies or absolute file paths", async () => {
    const h = await setup({ profile: false });
    await h.svc.createProfile({ name: "builera@gmail.com", avatar: 1, note: "私人备注 secret-note", proxy: { mode: "set", raw: "http://user:Very-Secret-9@proxy.example:8000" } });
    const k = h.key();
    const j = (await h.call("POST", "/v1/jobs", { key: k.key, body: OMNI, headers: idem("p1") })).json;
    h.store.updateJob(j.id, { status: "failed", error: `无法保存 ${path.join(h.dataDir, "library", "x.mp4")}（账号 builera@gmail.com）`, errorCode: "download", updatedAt: Date.now() });
    const done = h.doneJob(k.owner, {});
    const texts = [
      (await h.call("GET", "/v1/status", { key: k.key })).text,
      (await h.call("GET", "/v1/profiles", { key: k.key })).text,
      (await h.call("GET", `/v1/jobs/${j.id}`, { key: k.key })).text,
      (await h.call("GET", `/v1/jobs/${done.job.id}`, { key: k.key })).text,
      (await h.call("GET", "/v1/jobs", { key: k.key })).text,
      (await h.call("GET", "/v1/outputs", { key: k.key })).text,
    ];
    for (const t of texts) {
      expect(t).not.toContain("builera@gmail.com");
      expect(t).not.toContain("secret-note");
      expect(t).not.toContain("proxy.example");
      expect(t).not.toContain("Very-Secret-9");
      expect(t).not.toContain(h.dataDir);
      expect(t).not.toMatch(/[A-Za-z]:\\\\/);
    }
    expect(JSON.parse(texts[0]!)).toMatchObject({ version: "9.9.9-test", profiles: { total: 1 }, queue: { queued: 0 } });
    const prof = JSON.parse(texts[1]!).profiles[0];
    expect(prof).toMatchObject({ sessionState: "unknown", chromeState: "stopped", ready: true, busy: false, held: false, holdReason: null });
    expect(prof.name).toBeUndefined();
    expect(prof.note).toBeUndefined();
    expect(prof.proxy).toBeUndefined();
    expect(JSON.parse(texts[2]!).error.message).toContain("(email)");
    expect(JSON.parse(texts[2]!).error.message).toContain("(文件)");
  });

  it("GET /v1/status stays fast with 500 queued jobs (p95 ≤ 50 ms over 100 calls)", async () => {
    const h = await setup();
    // Two keys, 50 calls each, so the 60/minute limit is not what is measured.
    const keys = [h.key().key, h.key().key];
    const pid = h.store.list()[0]!.id;
    h.store.insertJobs(
      Array.from({ length: 500 }, (_, i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, batchId: "b", profileId: null, pool: [pid], pinned: false, spec: { mode: "image" as const, prompt: `p${i}`, model: "nano-banana-2.1" as const, aspect: "16:9" as const, count: 1 as const }, estimate: 0 })),
      Date.now(),
    );
    const times: number[] = [];
    for (let i = 0; i < 100; i++) {
      const r = await h.call("GET", "/v1/status", { key: keys[i % 2] });
      expect(r.status).toBe(200);
      if (i === 0) expect(r.json.queue.queued).toBe(500);
      times.push(r.ms);
    }
    times.sort((a, b) => a - b);
    const p95 = times[94]!;
    expect(p95).toBeLessThanOrEqual(50);
  }, 30_000);

  it("logs every call with time, key, method, route template and status — never bodies or prompts", async () => {
    const h = await setup();
    const { key } = h.key(["read", "generate"], { name: "n8n" });
    const id = (await h.call("POST", "/v1/jobs", { key, body: { ...OMNI, prompt: "机密提示词 123" }, headers: idem("l1") })).json.id;
    await h.call("GET", `/v1/jobs/${id}`, { key });
    await h.call("GET", "/v1/status");
    await h.mcp(key, "tools/list");
    const log = h.svc.api.audit();
    expect(log.slice(0, 4).map((a) => [a.method, a.route, a.status, a.keyName, a.transport])).toEqual([
      ["POST", "/mcp · tools/list", 200, "n8n", "mcp"],
      ["GET", "/v1/status", 401, null, "rest"],
      ["GET", "/v1/jobs/{id}", 200, "n8n", "rest"],
      ["POST", "/v1/jobs", 201, "n8n", "rest"],
    ]);
    const db = new DatabaseSync(path.join(h.dataDir, "flow-studio.db"));
    const dump = JSON.stringify(db.prepare("SELECT * FROM api_audit").all());
    db.close();
    expect(dump).not.toContain("机密提示词");
    expect(dump).not.toContain(id);
  });
});

describe("characters and catalogue", () => {
  it("lists models/voices; creates, updates, syncs and deletes a character (scope characters) without /sync route collision", async () => {
    const h = await setup();
    const k = h.key();
    const reader = h.key(["read"]);
    const models = (await h.call("GET", "/v1/models", { key: reader.key })).json;
    expect(models.models.find((m: { id: string }) => m.id === "omni-1.1-flash")).toMatchObject({ resolutions: ["360p", "720p"], durationsSec: [4, 6, 8, 10], creditsPerOutput: { "360p": { "4": 4 }, "720p": { "10": 15 } } });
    expect(models.models.find((m: { id: string }) => m.id === "veo-3.1-quality")).toMatchObject({ maxReferences: 0, creditsPerOutput: 100 });
    const voices = (await h.call("GET", "/v1/voices", { key: reader.key })).json.voices;
    expect(voices).toHaveLength(30);
    expect(typeof voices[0].descriptionZh).toBe("string");
    const ref = (await h.call("POST", "/v1/references", { key: k.key, raw: PNG, headers: { "content-type": "image/png" } })).json.ref;
    expect((await h.call("POST", "/v1/characters", { key: reader.key, body: { name: "小林", portrait: ref } })).status).toBe(403);
    const c = await h.call("POST", "/v1/characters", { key: k.key, body: { name: "小林", portrait: ref, voice: { kind: "preset", preset: "Leda" } } });
    expect(c.status).toBe(201);
    expect(c.json).toMatchObject({ name: "小林", voice: { kind: "preset", preset: "Leda" }, readyOnProfiles: 0 });
    const p = await h.call("PATCH", `/v1/characters/${c.json.id}`, { key: k.key, body: { personality: "开朗乐观" } });
    expect(p.status).toBe(200);
    expect(p.json.personality).toBe("开朗乐观");
    expect((await h.call("GET", "/v1/characters", { key: reader.key })).json.characters).toHaveLength(1);
    const job = await h.call("POST", "/v1/jobs", { key: k.key, body: { mode: "image", model: "nano-banana-2.1", prompt: "小林逛市集", characters: [c.json.id] }, headers: idem("c1") });
    expect(job.status).toBe(201);
    expect(job.json.characters).toEqual([c.json.id]);

    // Route collision check: GET/PATCH/DELETE /v1/characters/sync -> 405 Allow: POST.
    for (const m of ["GET", "PATCH", "DELETE"]) {
      const badMethod = await h.call(m, "/v1/characters/sync", { key: k.key });
      expect(badMethod.status, m).toBe(405);
      expect(badMethod.headers.allow).toBe("POST");
    }

    // Sync characters creates 0-credit jobs owned by caller.
    const synced = await h.call("POST", "/v1/characters/sync", { key: k.key, body: { character_ids: [c.json.id] } });
    expect(synced.status).toBe(201);
    expect(synced.json.jobs).toHaveLength(1);
    expect(synced.json.jobs[0]).toMatchObject({ mode: "character_sync", estimate: 0 });
    expect((await h.call("GET", `/v1/jobs/${synced.json.jobs[0].id}`, { key: k.key })).status).toBe(200);
    expect((await h.call("GET", `/v1/jobs/${synced.json.jobs[0].id}`, { key: reader.key })).status).toBe(404);

    // Delete character soft-deletes it; second delete returns 404.
    expect((await h.call("DELETE", `/v1/characters/${c.json.id}`, { key: reader.key })).status).toBe(403);
    const del = await h.call("DELETE", `/v1/characters/${c.json.id}`, { key: k.key });
    expect(del.status).toBe(200);
    expect(del.json).toEqual({ id: c.json.id, deleted: true });
    expect((await h.call("DELETE", `/v1/characters/${c.json.id}`, { key: k.key })).status).toBe(404);
    expect((await h.call("GET", "/v1/characters", { key: reader.key })).json.characters).toHaveLength(0);
  });
});

describe("resource limits (TECH-03)", () => {
  it("a key gets at most 8 requests in flight (long-polls included); the 9th → 429; other keys are not affected", async () => {
    const h = await setup();
    const a = h.key();
    const b = h.key();
    const id = (await h.call("POST", "/v1/jobs", { key: a.key, body: OMNI, headers: idem("inflight") })).json.id;
    const polls = Array.from({ length: 8 }, () => h.call("GET", `/v1/jobs/${id}/wait?timeout=3`, { key: a.key }));
    await new Promise((r) => setTimeout(r, 300));
    const ninth = await h.call("GET", "/v1/status", { key: a.key });
    expect(ninth.status).toBe(429);
    expect(ninth.json.code).toBe("too_many_inflight");
    expect(ninth.headers["retry-after"]).toBe("2");
    expect((await h.call("GET", "/v1/status", { key: b.key })).status).toBe(200);
    for (const p of await Promise.all(polls)) expect(p.status).toBe(200);
    expect((await h.call("GET", "/v1/status", { key: a.key })).status).toBe(200);
  });

  it("a body that stops sending is dropped after the idle time and a partial upload is removed", async () => {
    const { readBody, bodyToFile } = await import("../src/main/api/http");
    const { PassThrough } = await import("node:stream");
    type Pipe = InstanceType<typeof PassThrough>;
    const fake = () => Object.assign(new PassThrough(), { headers: {} as Record<string, string> }) as unknown as import("node:http").IncomingMessage;
    const r1 = fake();
    (r1 as unknown as Pipe).write(Buffer.from("{\"a\":"));
    await expect(readBody(r1, 1024, 80)).rejects.toMatchObject({ status: 408, code: "request_timeout" });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-idle-"));
    const file = path.join(dir, "part.mp4");
    const r2 = fake();
    (r2 as unknown as Pipe).write(Buffer.alloc(4096, 1));
    await expect(bodyToFile(r2, file, 1 << 20, 80)).rejects.toMatchObject({ status: 408 });
    expect(fs.existsSync(file)).toBe(false);
    // A body that keeps arriving is not cut off by the idle timer.
    const r3 = fake();
    const p3 = readBody(r3, 1024, 80);
    for (let i = 0; i < 4; i++) {
      (r3 as unknown as Pipe).write(Buffer.from("x"));
      await new Promise((r) => setTimeout(r, 40));
    }
    (r3 as unknown as Pipe).end();
    expect((await p3).toString()).toBe("xxxx");
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
