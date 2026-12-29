import { describe, expect, it } from "vitest";
import { planSchedule, type QueueJob, type QueueProfile, type ScheduleOptions } from "./schedule";

const prof = (id: string, over: Partial<QueueProfile> = {}): QueueProfile => ({ id, name: id, busy: false, blocked: null, credits: 500, spentToday: 0, lastActiveAt: 0, ...over });
const job = (id: string, over: Partial<QueueJob> = {}): QueueJob => ({ id, profileId: null, pool: ["A", "B", "C", "D", "E"], pinned: false, notBefore: null, estimate: 10, ...over });
const opts = (over: Partial<ScheduleOptions> = {}): ScheduleOptions => ({ maxConcurrent: 3, running: 0, dailyCap: 0, clock: () => "14:05", ...over });

describe("AC-JOB-07: profiles generating at once", () => {
  it("5 free profiles, cap 3, 6 jobs → exactly 3 start; the rest say why", () => {
    const p = planSchedule(["1", "2", "3", "4", "5", "6"].map((i) => job(i)), ["A", "B", "C", "D", "E"].map((i) => prof(i)), opts(), 0);
    expect(p.assign).toHaveLength(3);
    expect(p.waiting).toEqual({ "4": "Đã đủ 3 hồ sơ chạy cùng lúc", "5": "Đã đủ 3 hồ sơ chạy cùng lúc", "6": "Đã đủ 3 hồ sơ chạy cùng lúc" });
  });
  it("profiles already generating count against the cap", () => {
    expect(planSchedule([job("1")], [prof("A"), prof("B", { busy: true })], opts({ maxConcurrent: 1, running: 1 }), 0).waiting).toEqual({ "1": "Đã đủ 1 hồ sơ chạy cùng lúc" });
  });
});

describe("AC-ROT-01: more credits first, then idle longest", () => {
  it("B with 900 beats A with 800; equal credits → the one idle longer", () => {
    expect(planSchedule([job("1", { pool: ["A", "B"] })], [prof("A", { credits: 800 }), prof("B", { credits: 900 })], opts(), 0).assign).toEqual([{ jobId: "1", profileId: "B" }]);
    expect(planSchedule([job("1", { pool: ["A", "B"] })], [prof("A", { lastActiveAt: 50 }), prof("B", { lastActiveAt: 10 })], opts(), 0).assign).toEqual([{ jobId: "1", profileId: "B" }]);
  });
});

describe("AC-ROT-02 / AC-ROT-03: jobs pinned to a profile", () => {
  it("an extend job waits for its busy source profile even when B is free", () => {
    const p = planSchedule([job("x", { profileId: "A", pool: ["A"], pinned: true, pinReason: "source" })], [prof("A", { busy: true, name: "Builera" }), prof("B")], opts(), 0);
    expect(p.assign).toEqual([]);
    expect(p.waiting).toEqual({ x: "Chờ hồ sơ Builera (video gốc ở đó)" });
  });
  it("its source profile was deleted → fails 'Hồ sơ gốc đã bị xoá'", () => {
    const p = planSchedule([job("x", { profileId: "Z", pool: ["Z"], pinned: true, pinReason: "source" })], [prof("A")], opts(), 0);
    expect(p.fail).toEqual([{ jobId: "x", error: "Hồ sơ gốc đã bị xoá" }]);
  });
  it("the store already cleared the deleted profile's id from the pinned job → still 'Hồ sơ gốc đã bị xoá'", () => {
    const p = planSchedule([job("x", { profileId: null, pool: ["Z"], pinned: true, pinReason: "source" })], [prof("A")], opts(), 0);
    expect(p.fail).toEqual([{ jobId: "x", error: "Hồ sơ gốc đã bị xoá" }]);
  });
});

describe("AC-ROT-04: prefer a profile that already built the characters", () => {
  it("A has X ready, B has more credits → A takes it", () => {
    const p = planSchedule([job("1", { pool: ["A", "B"], characters: ["X"] })], [prof("A", { credits: 300, readyCharacters: ["X"] }), prof("B", { credits: 900 })], opts(), 0);
    expect(p.assign).toEqual([{ jobId: "1", profileId: "A" }]);
  });
  it("without characters credits decide as usual", () => {
    expect(planSchedule([job("1", { pool: ["A", "B"] })], [prof("A", { credits: 300, readyCharacters: ["X"] }), prof("B", { credits: 900 })], opts(), 0).assign).toEqual([{ jobId: "1", profileId: "B" }]);
  });
});

describe("AC-ROT-05: nobody can pay", () => {
  it("every profile has fewer fresh credits than the estimate", () => {
    const p = planSchedule([job("1", { pool: ["A", "B"], estimate: 20 })], [prof("A", { credits: 5 }), prof("B", { credits: 19 })], opts(), 0);
    expect(p.waiting).toEqual({ "1": "Không hồ sơ nào đủ credit (cần 20)" });
  });
  it("an unknown balance still gets the job (it re-reads credits)", () => {
    expect(planSchedule([job("1", { pool: ["A"] })], [prof("A", { credits: null })], opts(), 0).assign).toEqual([{ jobId: "1", profileId: "A" }]);
  });
});

describe("AC-CRD-03: daily caps (profile and API key)", () => {
  it("cap 100, spent 95, job 10 → not started, daily reason", () => {
    const p = planSchedule([job("1", { pool: ["A"] })], [prof("A", { spentToday: 95 })], opts({ dailyCap: 100 }), 0);
    expect(p.assign).toEqual([]);
    expect(p.waiting["1"]).toBe("Mọi hồ sơ đã chạm trần 100 credit/ngày — việc này cần 10");
  });
  it("an API key's own daily cap applies to its jobs, including those assigned this round", () => {
    const caps = { k1: { name: "n8n", cap: 25, spent: 10 } };
    const p = planSchedule([job("1", { owner: "k1" }), job("2", { owner: "k1" }), job("3", { owner: "ui" })], [prof("A"), prof("B"), prof("C")], opts({ ownerCaps: caps }), 0);
    expect(p.assign.map((a) => a.jobId)).toEqual(["1", "3"]);
    expect(p.waiting["2"]).toBe("Khoá API “n8n” đã dùng 20/25 credit hôm nay — việc này cần 10");
  });
});

describe("waiting reasons", () => {
  it("retry backoff shows the time; a later job is not blocked by it", () => {
    const p = planSchedule([job("1", { notBefore: 1000 }), job("2")], [prof("A")], opts(), 500);
    expect(p.waiting["1"]).toBe("Thử lại lúc 14:05");
    expect(p.assign).toEqual([{ jobId: "2", profileId: "A" }]);
  });
  it("one job per profile at a time; a held profile shows its reason", () => {
    const p = planSchedule([job("1", { pool: ["A"] }), job("2", { pool: ["A"] }), job("3", { pool: ["H"] })], [prof("A"), prof("H", { blocked: "Google đã đăng xuất" })], opts(), 0);
    expect(p.assign).toEqual([{ jobId: "1", profileId: "A" }]);
    expect(p.waiting).toEqual({ "2": "Chờ hồ sơ rảnh", "3": "Hồ sơ H: Google đã đăng xuất" });
  });
});
