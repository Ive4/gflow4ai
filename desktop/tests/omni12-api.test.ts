import { afterEach, describe, expect, it } from "vitest";
import { apiHarness, type Harness } from "./apiHarness";

let h: Harness | undefined;
afterEach(async () => { await h?.close(); h = undefined; });
describe("Omni 1.2 REST and MCP parity", () => {
  it("stores 15 seconds at 60 credits through REST and replays the same job through MCP", async () => {
    h = await apiHarness(); await h.profile();
    const k = h.key();
    const body = { mode: "video_text", model: "omni-1.2-flash", prompt: "Adult vlogger", resolution: "720p", durationSec: 15 };
    const rest = await h.call("POST", "/v1/jobs", { key: k.key, body, headers: { "idempotency-key": "omni12-parity" } });
    expect(rest.status).toBe(201);
    expect(rest.json).toMatchObject({ model: "omni-1.2-flash", durationSec: 15, estimate: 60 });
    const rpc = await h.mcp(k.key, "tools/call", { name: "flow_generate", arguments: { ...body, request_id: "omni12-parity" } });
    expect(rpc.json.result.structuredContent).toMatchObject({ id: rest.json.id, durationSec: 15, replayed: true });
    expect(h.store.listJobs(100)).toHaveLength(1);
  });
  it("rejects invalid legacy duration on both transports before storing a job", async () => {
    h = await apiHarness(); await h.profile(); const k = h.key();
    const body = { mode: "video_text", model: "omni-1.1-flash", prompt: "Adult vlogger", durationSec: 15 };
    expect((await h.call("POST", "/v1/jobs", { key: k.key, body, headers: { "idempotency-key": "bad-rest" } })).status).toBe(422);
    const rpc = await h.mcp(k.key, "tools/call", { name: "flow_generate", arguments: { ...body, request_id: "bad-mcp" } });
    expect(rpc.json.result.isError).toBe(true);
    expect(h.store.listJobs(100)).toHaveLength(0);
  });
  it("admits five-credit upscale through REST and replays via MCP without duplicating", async () => {
    h = await apiHarness(); await h.profile(); const k = h.key();
    const source = h.doneJob(k.owner, { model: "omni-1.2-flash", durationSec: 15, resolution: "360p" });
    const rest = await h.call("POST", `/v1/outputs/${source.outputId}/upscale`, { key: k.key, body: {}, headers: { "idempotency-key": "upscale12" } });
    expect(rest).toMatchObject({ status: 201, json: { model: "omni-1.2-flash", estimate: 5 } });
    const rpc = await h.mcp(k.key, "tools/call", { name: "flow_upscale", arguments: { output_id: source.outputId, request_id: "upscale12" } });
    expect(rpc.json.result.structuredContent).toMatchObject({ id: rest.json.id, replayed: true, estimate: 5 });
    expect(h.store.listJobs(100)).toHaveLength(2);
  });
  it("rejects Omni 1.2 upscale when the key cap is only four credits", async () => {
    h = await apiHarness(); await h.profile(); const k = h.key(undefined, { dailyCap: 4 });
    const source = h.doneJob(k.owner, { model: "omni-1.2-flash", durationSec: 3, resolution: "360p" });
    h.store.updateJob(source.job.id, { charged: 0 });
    const rest = await h.call("POST", `/v1/outputs/${source.outputId}/upscale`, { key: k.key, body: {}, headers: { "idempotency-key": "cap12" } });
    expect(rest.status).toBe(429); expect(h.store.listJobs(100)).toHaveLength(1);
  });
});