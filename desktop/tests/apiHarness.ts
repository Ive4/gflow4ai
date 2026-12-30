/** Real StudioService + store + loopback API server on a random port, with no Chrome (queue paused). */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { StudioService } from "../src/main/service";
import { Store, type JobRecord } from "../src/main/store";
import type { Vault } from "../src/main/vault";
import type { ChromeSession } from "../src/main/chrome/session";
import type { PlainChrome } from "../src/main/chrome/plain";
import type { ApiScope } from "../../src/studio/api";
import { ownerOfKey } from "../../src/studio/domain/apiRules";
import type { JobSpec } from "../../src/studio/domain/flow";

const vault: Vault = { available: () => true, encrypt: (s) => Buffer.from(`enc:${s}`), decrypt: (b) => Buffer.from(b).toString().slice(4) };
const never = () => {
  throw new Error("no Chrome in API tests");
};

export interface Harness {
  svc: StudioService;
  store: Store;
  dataDir: string;
  port: number;
  key(scopes?: ApiScope[], opts?: { name?: string; dailyCap?: number }): { key: string; id: string; owner: string };
  call(method: string, p: string, opts?: { key?: string | undefined; body?: unknown; raw?: Buffer | string; headers?: Record<string, string> }): Promise<{ status: number; headers: http.IncomingHttpHeaders; text: string; json: any; ms: number }>;
  mcp(key: string, method: string, params?: unknown, id?: number | string | null): Promise<{ status: number; json: any; headers: http.IncomingHttpHeaders }>;
  doneJob(owner: string, spec: Partial<JobSpec>, opts?: { kind?: "image" | "video"; profileId?: string }): { job: JobRecord; outputId: string; file: string };
  profile(name?: string): Promise<string>;
  close(): Promise<void>;
}

let keySeq = 0;

export async function apiHarness(opts: { tunnel?: Partial<import("../src/main/api/tunnel").TunnelDeps>; logoEngine?: import("../src/main/media/logo").LogoEngine | null } = {}): Promise<Harness> {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-api-"));
  const store = new Store(path.join(dataDir, "flow-studio.db"), vault);
  const svc = new StudioService({
    dataDir,
    store,
    vault,
    version: "9.9.9-test",
    platform: "test",
    locateChrome: () => ({ found: true, path: "/usr/bin/chrome", version: "140.0.0.0" }),
    createSession: never as unknown as (...a: never[]) => ChromeSession,
    createPlain: never as unknown as (...a: never[]) => PlainChrome,
    startForwarder: never as never,
    checkVia: never as never,
    tickMs: 50,
    healthEveryMs: 0,
    ...(opts.tunnel ? { tunnel: opts.tunnel } : {}),
    ...(opts.logoEngine !== undefined ? { logoEngine: opts.logoEngine } : {}),
  });
  await svc.setQueuePaused(true);
  const port = await svc.api.listenForTest(0);

  const call: Harness["call"] = (method, p, opts = {}) =>
    new Promise((resolve, reject) => {
      const body = opts.raw !== undefined ? Buffer.from(opts.raw) : opts.body !== undefined ? Buffer.from(JSON.stringify(opts.body)) : null;
      const headers: Record<string, string> = {
        host: `127.0.0.1:${port}`,
        ...(opts.key ? { authorization: `Bearer ${opts.key}` } : {}),
        ...(body && opts.raw === undefined ? { "content-type": "application/json" } : {}),
        ...(body ? { "content-length": String(body.length) } : {}),
        ...opts.headers,
      };
      const t0 = performance.now();
      const req = http.request({ host: "127.0.0.1", port, method, path: p, headers, agent: false }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json: unknown = null;
          try {
            json = text ? JSON.parse(text) : null;
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode ?? 0, headers: res.headers, text, json, ms: performance.now() - t0 });
        });
      });
      req.on("error", reject);
      if (body) req.write(body);
      req.end();
    });

  let rpc = 0;
  const harness: Harness = {
    svc,
    store,
    dataDir,
    port,
    key(scopes = ["read", "generate", "characters"], opts = {}) {
      const r = svc.api.createKey({ name: opts.name ?? `test-${++keySeq}`, scopes, dailyCap: opts.dailyCap ?? 0 });
      return { key: r.key, id: r.view.id, owner: ownerOfKey(r.view.id) };
    },
    call,
    async mcp(key, method, params, id = ++rpc) {
      const r = await call("POST", "/mcp", { key, body: { jsonrpc: "2.0", ...(id === null ? {} : { id }), method, ...(params !== undefined ? { params } : {}) }, headers: { accept: "application/json, text/event-stream" } });
      return { status: r.status, json: r.json, headers: r.headers };
    },
    doneJob(owner, spec, opts = {}) {
      const id = randomUUID();
      const profileId = opts.profileId ?? store.list()[0]!.id;
      const kind = opts.kind ?? "video";
      const fullSpec = { mode: "video_text", prompt: "示例", model: "veo-3.1-lite", aspect: "16:9", count: 1, ...spec } as JobSpec;
      store.insertJobs([{ id, batchId: id, profileId, pool: [profileId], pinned: true, spec: fullSpec, estimate: 10, owner, origin: owner === "ui" ? "studio" : "api" }], Date.now() - 1000);
      const flow = { projectId: randomUUID(), outputs: [{ mediaId: randomUUID(), itemId: randomUUID() }] };
      store.updateJob(id, { status: "done", flow, charged: 10, submittedAt: Date.now() - 900, finishedAt: Date.now() - 100, updatedAt: Date.now() });
      const file = path.join(dataDir, `${id}.${kind === "video" ? "mp4" : "png"}`);
      const bytes = kind === "image" ? Buffer.concat([PNG, Buffer.alloc(4096 - PNG.length, 7)]) : Buffer.alloc(4096, 7);
      fs.writeFileSync(file, bytes);
      const outputId = randomUUID();
      store.insertOutput({ id: outputId, jobId: id, index: 0, kind, file, bytes: 4096, sha256: "x", mime: kind === "video" ? "video/mp4" : "image/png", mediaId: flow.outputs[0]!.mediaId, createdAt: Date.now() - 50, projectId: flow.projectId });
      return { job: store.getJob(id)!, outputId, file };
    },
    async profile(name = `配置文件 ${++keySeq}`) {
      const p = await svc.createProfile({ name, avatar: 1, note: "", proxy: { mode: "none" } });
      return p.id;
    },
    async close() {
      await svc.shutdown();
      store.close();
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
  return harness;
}

/** Smallest image the app accepts (PNG signature + padding). */
export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(120, 1)]);
/** An "MP4": the ftyp box the app sniffs; no real frames. */
export const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypisom"), Buffer.alloc(200, 0)]);
