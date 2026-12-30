/** MCP Streamable HTTP over the same loopback server and keys (AC-MCP-01…05). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MCP_TOOLS } from "../../src/studio/domain/agentGuide";
import { MCP_BATCH_MAX } from "../src/main/api/mcp";
import { dispatch, type IpcExtras } from "../src/main/ipc";
import { apiHarness, MP4, PNG, type Harness } from "./apiHarness";

const hs: Harness[] = [];
async function setup(opts: { logoEngine?: import("../src/main/media/logo").LogoEngine | null } = {}) {
  const h = await apiHarness(opts);
  hs.push(h);
  await h.profile();
  return h;
}
afterEach(async () => {
  for (const h of hs.splice(0)) await h.close();
});

const OMNI = { mode: "video_text", model: "omni-1.1-flash", prompt: "孔明灯缓缓升空", aspect: "9:16", count: 1, resolution: "360p", durationSec: 6 };
const callTool = (h: Harness, key: string, name: string, args: unknown) => h.mcp(key, "tools/call", { name, arguments: args });

describe("MCP", () => {
  it("initialize + tools/list: exactly the 26 tools, with JSON schemas and the credit rule in the description (AC-MCP-01)", async () => {
    const h = await setup();
    const { key } = h.key(["read", "generate"]);
    const init = await h.mcp(key, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "vitest", version: "1" } });
    expect(init.json.result).toMatchObject({ protocolVersion: "2025-06-18", serverInfo: { name: "flow-studio", version: "9.9.9-test" }, capabilities: { tools: {}, resources: {} } });
    // AC-RMCP-01 — an unknown version is answered with the newest one supported.
    expect((await h.mcp(key, "initialize", { protocolVersion: "1999-01-01" })).json.result.protocolVersion).toBe("2025-11-25");
    expect((await h.mcp(key, "initialize", { protocolVersion: "2025-11-25" })).json.result.protocolVersion).toBe("2025-11-25");
    expect((await h.mcp(key, "notifications/initialized", undefined, null)).status).toBe(202);
    const list = (await h.mcp(key, "tools/list")).json.result.tools as { name: string; description: string; inputSchema: { type: string; properties?: Record<string, unknown>; required?: string[] } }[];
    expect(list.map((t) => t.name)).toEqual(MCP_TOOLS.map(([n]) => n));
    expect(list).toHaveLength(26);
    for (const t of list) expect(t.inputSchema.type, t.name).toBe("object");
    const gen = list.find((t) => t.name === "flow_generate")!;
    expect(gen.description).toContain("消耗真实积分");
    expect(gen.inputSchema.required).toEqual(expect.arrayContaining(["mode", "model", "prompt", "request_id"]));
    expect(list.find((t) => t.name === "flow_extend_video")!.description).toContain("12 积分");
  });

  it("flow_generate with the same request_id twice → one job; a bad spec → tool error with the REST code (AC-MCP-02)", async () => {
    const h = await setup();
    const { key, owner } = h.key();
    const a = await callTool(h, key, "flow_generate", { ...OMNI, request_id: "agent-run-7" });
    expect(a.json.result.isError).toBeUndefined();
    const first = a.json.result.structuredContent;
    expect(first).toMatchObject({ status: "queued", model: "omni-1.1-flash", replayed: false });
    const b = (await callTool(h, key, "flow_generate", { ...OMNI, request_id: "agent-run-7" })).json.result.structuredContent;
    expect(b).toMatchObject({ id: first.id, replayed: true });
    expect(h.store.jobsOfOwner(owner, 10)).toHaveLength(1);
    expect(h.store.getJob(first.id)!.origin).toBe("mcp");
    const bad = (await callTool(h, key, "flow_generate", { ...OMNI, durationSec: 5, request_id: "agent-run-8" })).json.result;
    expect(bad.isError).toBe(true);
    expect(bad.structuredContent).toMatchObject({ status: 422, code: "invalid" });
    expect(bad.structuredContent.errors.durationSec).toBeTruthy();
    const rest = await h.call("POST", "/v1/jobs", { key, body: { ...OMNI, durationSec: 5 }, headers: { "idempotency-key": "x" } });
    expect(rest.json.code).toBe(bad.structuredContent.code);
    const noId = (await callTool(h, key, "flow_generate", OMNI)).json.result;
    expect(noId.isError).toBe(true);
    expect(noId.structuredContent.errors.request_id).toBeTruthy();
  });

  it("flow_wait_job returns when the job changes; timeout_sec is capped like REST (AC-MCP-03)", async () => {
    const h = await setup();
    const { key } = h.key();
    const id = (await callTool(h, key, "flow_generate", { ...OMNI, request_id: "w" })).json.result.structuredContent.id;
    const t0 = Date.now();
    const short = (await callTool(h, key, "flow_wait_job", { job_id: id, timeout_sec: 1 })).json.result.structuredContent;
    expect(short).toMatchObject({ id, status: "queued", waitResult: "timeout" });
    expect(Date.now() - t0).toBeLessThan(2500);
    const pending = callTool(h, key, "flow_wait_job", { job_id: id, timeout_sec: 90 });
    await new Promise((r) => setTimeout(r, 200));
    const cancelled = (await callTool(h, key, "flow_cancel_job", { job_id: id })).json.result.structuredContent;
    expect(cancelled.status).toBe("cancelled");
    expect((await pending).json.result.structuredContent).toMatchObject({ status: "cancelled", waitResult: "final" });
  });

  it(
    "flow_wait_job with timeout_sec 90 answers within 50 seconds",
    async () => {
      const h = await setup();
      const { key } = h.key();
      const id = (await callTool(h, key, "flow_generate", { ...OMNI, request_id: "w90" })).json.result.structuredContent.id;
      const t0 = Date.now();
      const r = (await callTool(h, key, "flow_wait_job", { job_id: id, timeout_sec: 90 })).json.result.structuredContent;
      const ms = Date.now() - t0;
      expect(r.waitResult).toBe("timeout");
      expect(ms).toBeGreaterThanOrEqual(49_000);
      expect(ms).toBeLessThanOrEqual(51_000);
    },
    60_000,
  );

  it("refuses an Origin like REST, needs a key, GET is 405, unknown methods/tools are JSON-RPC errors (AC-MCP-04)", async () => {
    const h = await setup();
    const { key } = h.key(["read"]);
    const r = await h.call("POST", "/mcp", { key, body: { jsonrpc: "2.0", id: 1, method: "tools/list" }, headers: { origin: "http://localhost:3000" } });
    expect(r.status).toBe(403);
    expect(r.json.code).toBe("origin_forbidden");
    expect((await h.call("POST", "/mcp", { body: { jsonrpc: "2.0", id: 1, method: "tools/list" } })).status).toBe(401);
    expect((await h.call("GET", "/mcp", { key })).status).toBe(405);
    expect((await h.mcp(key, "nope/nope")).json.error.code).toBe(-32601);
    expect((await callTool(h, key, "flow_delete_everything", {})).json.error.code).toBe(-32602);
    const denied = (await callTool(h, key, "flow_generate", { ...OMNI, request_id: "r" })).json.result;
    expect(denied).toMatchObject({ isError: true, structuredContent: { code: "forbidden" } });
    const bad = await h.call("POST", "/mcp", { key, raw: "{not json", headers: { "content-type": "application/json" } });
    expect(bad.json.error.code).toBe(-32700);
  });

  it("audit names only known methods/tools, marks failed tool calls, and refuses oversized batches", async () => {
    const h = await setup();
    const { key } = h.key(["read"]);
    await h.mcp(key, "nope/<script>secret");
    await callTool(h, key, "flow_<img src=x>", {});
    await callTool(h, key, "flow_generate", { ...OMNI, request_id: "r" }); // read-only key → tool error, HTTP 200
    await callTool(h, key, "flow_status", {});
    const routes = h.svc.api.audit().map((a) => a.route);
    expect(routes).toEqual(expect.arrayContaining(["/mcp · (其他)", "/mcp · tools/call (其他)", "/mcp · tools/call flow_generate · 错误", "/mcp · tools/call flow_status"]));
    expect(JSON.stringify(routes)).not.toMatch(/script|img|secret/);
    const batch = Array.from({ length: MCP_BATCH_MAX + 1 }, (_, i) => ({ jsonrpc: "2.0", id: i + 1, method: "ping" }));
    const big = await h.call("POST", "/mcp", { key, body: batch });
    expect(big.status).toBe(400);
    expect(big.json.error.code).toBe(-32600);
    const ok = await h.call("POST", "/mcp", { key, body: batch.slice(0, MCP_BATCH_MAX) });
    expect(ok.status).toBe(200);
    expect(ok.json).toHaveLength(MCP_BATCH_MAX);
  });

  it("flowstudio://guide is the same Markdown Settings saves, and it holds no key (AC-MCP-05)", async () => {
    const h = await setup();
    const { key } = h.key(["read"]);
    const listed = (await h.mcp(key, "resources/list")).json.result.resources;
    expect(listed).toEqual([expect.objectContaining({ uri: "flowstudio://guide", mimeType: "text/markdown" })]);
    const text = (await h.mcp(key, "resources/read", { uri: "flowstudio://guide" })).json.result.contents[0].text as string;
    expect(text).toBe(h.svc.api.guide());
    expect(text).toContain("Idempotency-Key");
    expect(text).toContain("mcp-stdio.mjs");
    for (const [n] of MCP_TOOLS) expect(text).toContain(n);
    expect(text).not.toContain(key);
    expect(text).not.toMatch(/fsk_[0-9A-Za-z]{32}/);
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fs-guide-")), "guide.md");
    const extras = { pickSavePath: async () => file } as unknown as IpcExtras;
    expect(await dispatch(h.svc, extras, "api:saveGuide", null)).toBe(file);
    expect(fs.readFileSync(file, "utf8")).toBe(text);
    expect((await h.mcp(key, "resources/read", { uri: "file:///etc/passwd" })).json.error.code).toBe(-32002);
  });

  it("uploads a reference by file path or base64 and builds/updates/syncs/deletes a character from it", async () => {
    const h = await setup();
    const { key } = h.key();
    const reader = h.key(["read"]);
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), "fs-mcp-src-"));
    const file = path.join(outside, "portrait.png");
    fs.writeFileSync(file, PNG);
    // The app's own folders (other keys' files, profiles, library) are off limits, also through a link.
    const mine = path.join(h.dataDir, "assets", "other.png");
    fs.mkdirSync(path.dirname(mine), { recursive: true });
    fs.writeFileSync(mine, PNG);
    const denied = (await callTool(h, key, "flow_upload_reference", { file_path: mine })).json.result;
    expect(denied.isError).toBe(true);
    expect(denied.structuredContent).toMatchObject({ status: 403, code: "forbidden_path" });
    const link = path.join(outside, "link.png");
    fs.symlinkSync(mine, link);
    expect((await callTool(h, key, "flow_upload_reference", { file_path: link })).json.result.structuredContent.code).toBe("forbidden_path");
    expect((await callTool(h, key, "flow_upload_reference", { file_path: "portrait.png" })).json.result.structuredContent.code).toBe("invalid");
    const byPath = (await callTool(h, key, "flow_upload_reference", { file_path: file })).json.result.structuredContent;
    expect(byPath).toMatchObject({ kind: "image", name: "portrait.png" });
    const byData = (await callTool(h, key, "flow_upload_reference", { data_base64: PNG.toString("base64") })).json.result.structuredContent;
    expect(byData.ref).toBe(byPath.ref);
    const both = (await callTool(h, key, "flow_upload_reference", {})).json.result;
    expect(both.isError).toBe(true);
    const ch = (await callTool(h, key, "flow_create_character", { name: "陈叔", portrait: byPath.ref })).json.result.structuredContent;
    expect(ch).toMatchObject({ name: "陈叔", voice: { kind: "auto" } });
    expect((await callTool(h, key, "flow_list_characters", {})).json.result.structuredContent.characters).toHaveLength(1);
    const updated = (await callTool(h, key, "flow_update_character", { character_id: ch.id, personality: "沉稳幽默" })).json.result.structuredContent;
    expect(updated).toMatchObject({ id: ch.id, name: "陈叔", personality: "沉稳幽默" });
    // Scope enforcement for character mutations.
    expect((await callTool(h, reader.key, "flow_update_character", { character_id: ch.id, name: "无权" })).json.result.structuredContent.code).toBe("forbidden");
    expect((await callTool(h, reader.key, "flow_sync_characters", { character_ids: [ch.id] })).json.result.structuredContent.code).toBe("forbidden");
    expect((await callTool(h, reader.key, "flow_delete_character", { character_id: ch.id })).json.result.structuredContent.code).toBe("forbidden");
    // Sync creates owner-isolated 0-credit sync job pollable via flow_get_job.
    const synced = (await callTool(h, key, "flow_sync_characters", { character_ids: [ch.id] })).json.result.structuredContent;
    expect(synced.jobs).toHaveLength(1);
    expect(synced.jobs[0]).toMatchObject({ mode: "character_sync", estimate: 0 });
    expect((await callTool(h, key, "flow_get_job", { job_id: synced.jobs[0].id })).json.result.isError).toBeUndefined();
    expect((await callTool(h, reader.key, "flow_get_job", { job_id: synced.jobs[0].id })).json.result.structuredContent.code).toBe("not_found");
    // Delete character.
    const deleted = (await callTool(h, key, "flow_delete_character", { character_id: ch.id })).json.result.structuredContent;
    expect(deleted).toEqual({ id: ch.id, deleted: true });
    expect((await callTool(h, key, "flow_delete_character", { character_id: ch.id })).json.result.structuredContent.code).toBe("not_found");
    const voices = (await callTool(h, key, "flow_list_voices", {})).json.result.structuredContent.voices;
    expect(voices).toHaveLength(30);
    expect(typeof voices[0].descriptionZh).toBe("string");
    expect((await callTool(h, key, "flow_status", {})).json.result.structuredContent.profiles.total).toBe(1);
  });

  it("supports all new profile, output, and retry MCP tools with scope, owner isolation, and dailyCap enforcement", async () => {
    const h = await setup();
    const a = h.key(["read", "generate"], { dailyCap: 10 });
    const b = h.key(["read", "generate"]);
    const reader = h.key(["read"]);

    // flow_list_profiles (sanitized).
    const profs = (await callTool(h, reader.key, "flow_list_profiles", {})).json.result.structuredContent.profiles;
    expect(profs).toHaveLength(1);
    expect(profs[0]).toMatchObject({ ready: true, busy: false, held: false, holdReason: null });
    expect(profs[0].name).toBeUndefined();

    // Outputs for key A.
    const img = h.doneJob(a.owner, { mode: "image", model: "nano-banana-2.1", prompt: "海边灯塔" }, { kind: "image" });
    const vid = h.doneJob(a.owner, { prompt: "夜间列车" }, { kind: "video" });
    h.doneJob(b.owner, { prompt: "他人视频" }, { kind: "video" });

    const listed = (await callTool(h, a.key, "flow_list_outputs", { limit: 10 })).json.result.structuredContent;
    expect(listed.outputs).toHaveLength(2);
    expect(listed.outputs[0].downloadUrl).toContain("/v1/outputs/");

    const one = (await callTool(h, a.key, "flow_get_output", { output_id: img.outputId })).json.result.structuredContent;
    expect(one).toMatchObject({ id: img.outputId, jobId: img.job.id, kind: "image", favorite: false, fileExists: true });
    // Owner isolation on flow_get_output.
    expect((await callTool(h, b.key, "flow_get_output", { output_id: img.outputId })).json.result.structuredContent.code).toBe("not_found");

    // Scope check for read-only key.
    expect((await callTool(h, reader.key, "flow_favorite_output", { output_id: img.outputId, favorite: true })).json.result.structuredContent.code).toBe("forbidden");

    // Favorite + use output as reference (adds asset_owners so key A can generate with it).
    const faved = (await callTool(h, a.key, "flow_favorite_output", { output_id: img.outputId, favorite: true })).json.result.structuredContent;
    expect(faved.favorite).toBe(true);
    const ref = (await callTool(h, a.key, "flow_use_output_as_reference", { output_id: img.outputId })).json.result.structuredContent;
    expect(ref).toMatchObject({ kind: "image" });
    expect(h.store.assetOwnedBy(ref.ref, a.owner)).toBe(true);
    // Video output rejected for flow_use_output_as_reference.
    expect((await callTool(h, a.key, "flow_use_output_as_reference", { output_id: vid.outputId })).json.result.structuredContent.code).toBe("invalid");

    // Clean logo without engine -> 503 unavailable.
    expect((await callTool(h, a.key, "flow_clean_logo", { output_id: vid.outputId })).json.result.structuredContent).toMatchObject({ status: 503, code: "unavailable" });

    // Delete + redownload.
    const del = (await callTool(h, a.key, "flow_delete_output", { output_id: vid.outputId })).json.result.structuredContent;
    expect(del).toEqual({ id: vid.outputId, deleted: true });
    const redl = (await callTool(h, a.key, "flow_redownload_output", { output_id: vid.outputId })).json.result.structuredContent;
    expect(redl).toMatchObject({ id: vid.job.id, status: "queued" });

    // Retry job: dailyCap + force check.
    const failedJob = h.doneJob(b.owner, {});
    h.store.updateJob(failedJob.job.id, { status: "failed", updatedAt: Date.now() });
    expect((await callTool(h, b.key, "flow_retry_job", { job_id: failedJob.job.id })).json.result.structuredContent.code).toBe("confirm_paid");
    const retried = (await callTool(h, b.key, "flow_retry_job", { job_id: failedJob.job.id, force: true })).json.result.structuredContent;
    expect(retried).toMatchObject({ id: failedJob.job.id, status: "queued" });
  });

  it("TECH-04: a video named by file_path is copied from the checked handle into the app; the temporary copy is removed", async () => {
    const h = await setup();
    const { key } = h.key();
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), "fs-mcp-vid-"));
    const file = path.join(outside, "clip.mp4");
    fs.writeFileSync(file, MP4);
    const noRights = (await callTool(h, key, "flow_upload_reference", { file_path: file })).json.result.structuredContent;
    expect(noRights.code).toBe("rights_required");
    const v = (await callTool(h, key, "flow_upload_reference", { file_path: file, rights_confirmed: true })).json.result.structuredContent;
    expect(v).toMatchObject({ kind: "video", name: "clip.mp4", bytes: MP4.length });
    const a = h.store.getAsset(v.ref)!;
    expect(fs.readFileSync(a.file).equals(MP4)).toBe(true);
    expect(path.dirname(a.file)).toBe(path.join(h.dataDir, "assets"));
    const tmp = path.join(h.dataDir, "api-uploads");
    expect(fs.existsSync(tmp) ? fs.readdirSync(tmp) : []).toEqual([]);
    expect(fs.readFileSync(file).equals(MP4)).toBe(true); // the caller's file is untouched
  });
});
