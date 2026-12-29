/** History beyond the newest 400 jobs ("Tải thêm từ máy" in Studio and the library), on the real service + store. */
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { apiHarness, type Harness } from "./apiHarness";

const hs: Harness[] = [];
afterEach(async () => {
  for (const h of hs.splice(0)) await h.close();
});

describe("job history window", () => {
  it("keeps the newest 400 in the snapshot, says older exist, loads 200 more per step; queued jobs are always there", async () => {
    const h = await apiHarness();
    hs.push(h);
    const pid = await h.profile();
    const base = Date.now() - 1000 * 60_000;
    // The oldest job is still queued: it must stay visible however long the history is.
    const queuedId = randomUUID();
    h.store.insertJobs([{ id: queuedId, batchId: queuedId, profileId: null, pool: [pid], pinned: false, spec: { mode: "image", model: "nano-banana-2.1", aspect: "16:9", count: 1, prompt: "đang chờ" }, estimate: 0, origin: "studio" }], base - 60_000);
    const rows = Array.from({ length: 650 }, (_, n) => ({ id: randomUUID(), batchId: randomUUID(), profileId: pid, pool: [pid], pinned: false, spec: { mode: "image" as const, model: "nano-banana-2.1" as const, aspect: "16:9" as const, count: 1 as const, prompt: `lượt ${n}` }, estimate: 0, origin: "studio" as const }));
    rows.forEach((r, n) => h.store.insertJobs([r], base + n * 60_000));
    for (const r of rows) h.store.updateJob(r.id, { status: "done", finishedAt: Date.now(), updatedAt: Date.now() });

    let s = h.svc.snapshot();
    expect(s.jobs).toHaveLength(401);
    expect(s.jobs.some((j) => j.id === queuedId)).toBe(true);
    expect(s.jobs.filter((j) => j.status === "done").map((j) => j.spec.prompt).at(-1)).toBe("lượt 250");
    expect(s.jobsMore).toBe(true);

    await h.svc.loadOlderJobs();
    s = h.svc.snapshot();
    expect(s.jobs).toHaveLength(601);
    expect(s.jobsMore).toBe(true);

    await h.svc.loadOlderJobs();
    s = h.svc.snapshot();
    expect(s.jobs).toHaveLength(651);
    expect(s.jobs.filter((j) => j.status === "done").map((j) => j.spec.prompt).at(-1)).toBe("lượt 0");
    expect(s.jobsMore).toBe(false);
  });
});
