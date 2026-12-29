import { describe, expect, it } from "vitest";
import {
  contextLabel,
  creditLabel,
  creditSummary,
  DEFAULT_PREFS,
  EMPTY_DRAFT,
  formatElapsed,
  groupTurns,
  insertMention,
  mentionQuery,
  onCharacterPicked,
  outputActions,
  parsePrefs,
  planComposer,
  turnStatus,
  visibleTurns,
  type ComposerDraft,
  type ComposerPrefs,
  type ComposerProfile,
} from "./composer";
import { followUpsFor, modelById, type FlowRefs, type JobSpec } from "./flow";

const NOW = Date.UTC(2026, 10, 3, 9, 0);
const tok = (n: number) => n.toString(16).padStart(32, "0");
const profile = (id: string, name: string, state: ComposerProfile["session"]["state"] = "signed_in", credits: number | null = 900, creditsAt: number | null = NOW - 60_000): ComposerProfile => ({
  id,
  name,
  session: { state },
  chrome: { state: "stopped", mode: null },
  flow: { credits, creditsAt },
});
const A = profile("a", "Dreamy");
const B = profile("b", "Chill Creator");
const plan = (prefs: Partial<ComposerPrefs>, draft: Partial<ComposerDraft>, more: { profiles?: ComposerProfile[]; characters?: { id: string; name: string }[] } = {}) =>
  planComposer({ prefs: { ...DEFAULT_PREFS, ...prefs }, draft: { ...EMPTY_DRAFT, ...draft }, profiles: more.profiles ?? [A, B], characters: more.characters ?? [], jobCreditCap: 100 });

describe("composer — sending (AC-STU-02/03/04/11)", () => {
  it("AC-STU-02: only spaces cannot be sent", () => {
    const p = plan({}, { text: "   \n\t " });
    expect(p.reason).toBe("Nhập câu lệnh");
    expect(p.submit).toBeNull();
    expect(p.jobCount).toBe(0);
  });

  it("one prompt keeps its line breaks and becomes one job for any free profile", () => {
    const p = plan({}, { text: "Một con mèo\nđang ngủ" });
    expect(p.reason).toBeNull();
    expect(p.submit).toMatchObject({ kind: "batch", prompts: ["Một con mèo\nđang ngủ"], profileIds: ["a", "b"], distribute: "spread" });
    expect(p.jobCount).toBe(1);
  });

  it("AC-STU-04: many prompts — 3 lines + 1 empty is 3 jobs with the same settings; 201 lines is refused", () => {
    const p = plan({ multi: true }, { text: "phở\nbún chả\n\ncơm tấm" });
    expect(p.submit).toMatchObject({ kind: "batch", prompts: ["phở", "bún chả", "cơm tấm"] });
    expect(p.jobCount).toBe(3);
    const big = plan({ multi: true }, { text: Array.from({ length: 201 }, (_, i) => `cảnh ${i}`).join("\n") });
    expect(big.reason).toBe("Tối đa 200 câu lệnh mỗi lần");
    expect(big.submit).toBeNull();
  });

  it("“mỗi hồ sơ một lượt” multiplies prompts by profiles", () => {
    const p = plan({ multi: true, distribute: "each", profiles: ["a", "b"] }, { text: "phở\nbún chả" });
    expect(p.jobCount).toBe(4);
    expect(p.submit).toMatchObject({ distribute: "each", profileIds: ["a", "b"] });
  });

  it("AC-STU-11: a picked profile that is signed out disables Gửi with its name", () => {
    const p = plan({ profiles: ["a", "x"] }, { text: "phở" }, { profiles: [A, profile("x", "Star Kid", "signed_out")] });
    expect(p.reason).toBe("Hồ sơ Star Kid chưa đăng nhập Google");
    expect(p.submit).toBeNull();
  });

  it("auto profiles: none signed in is a clear reason", () => {
    expect(plan({}, { text: "phở" }, { profiles: [profile("x", "Star Kid", "signed_out")] }).reason).toBe("Chưa có hồ sơ nào đăng nhập Google");
    expect(plan({}, { text: "phở" }, { profiles: [] }).reason).toBe("Chưa có hồ sơ — thêm hồ sơ và đăng nhập Google trước");
  });
});

describe("composer — models and estimate (AC-STU-05/06)", () => {
  it("AC-STU-05: Veo has no quality/length; Omni defaults to 360p · 4 giây", () => {
    expect(modelById("veo-3.1-fast")!.resolutions).toBeUndefined();
    expect(modelById("veo-3.1-fast")!.durations).toBeUndefined();
    expect(modelById("omni-1.1-flash")!.resolutions).toEqual(["360p", "720p"]);
    expect(modelById("omni-1.1-flash")!.durations).toEqual([4, 6, 8, 10]);
    expect([DEFAULT_PREFS.resolution, DEFAULT_PREFS.durationSec]).toEqual(["360p", 4]);
    const veo = plan({ videoModel: "veo-3.1-fast", resolution: "720p", durationSec: 10 }, { text: "phở" });
    expect(veo.submit).toMatchObject({ kind: "batch", base: { model: "veo-3.1-fast" } });
    expect((veo.submit as unknown as { base: JobSpec }).base.resolution).toBeUndefined();
  });

  it("AC-STU-06: Omni 720p 8 giây x2 ≈ 24, Veo Fast x3 ≈ 60, ảnh x4 = 0 credit", () => {
    const omni = plan({ resolution: "720p", durationSec: 8, count: 2 }, { text: "phở" });
    expect(creditLabel(omni.total)).toBe("≈ 24 credit");
    const veo = plan({ videoModel: "veo-3.1-fast", count: 3 }, { text: "phở" });
    expect(creditLabel(veo.total)).toBe("≈ 60 credit");
    const img = plan({ kind: "image", count: 4 }, { text: "phở" });
    expect(creditLabel(img.total)).toBe("0 credit");
  });

  it("a price above the per-job cap is a note, not a block (the queue stops before generating)", () => {
    const p = plan({ videoModel: "veo-3.1-quality", count: 2 }, { text: "phở" });
    expect(p.reason).toBeNull();
    expect(p.note).toBe("Mỗi việc ~200 credit, cao hơn trần 100 — app sẽ dừng trước khi bấm tạo");
  });
});

describe("composer — frames, ingredients and characters (AC-STU-09/10)", () => {
  const start = { token: tok(1), name: "khung.png", url: "u" };
  it("frames need a start frame", () => {
    expect(plan({ way: "frames" }, { text: "phở" }).reason).toBe("Thêm khung đầu");
    expect(plan({ way: "frames" }, { text: "phở", start }).submit).toMatchObject({ base: { mode: "video_frames", startImage: tok(1) } });
  });

  it("AC-STU-10: @Bà Tư attaches the character and turns the video into Ingredients", () => {
    const chars = [{ id: "c1", name: "Bà Tư" }];
    const p = plan({}, { text: "@Bà Tư bưng tô phở" }, { characters: chars });
    expect(p.characters).toEqual(["c1"]);
    expect(p.submit).toMatchObject({ base: { mode: "video_ingredients", characters: ["c1"] }, prompts: ["@Bà Tư bưng tô phở"] });
    expect(onCharacterPicked({ ...DEFAULT_PREFS, way: "text" }, EMPTY_DRAFT)).toEqual({ prefs: { ...DEFAULT_PREFS, way: "ingredients" }, askDropFrames: false });
    expect(onCharacterPicked({ ...DEFAULT_PREFS, way: "frames" }, { ...EMPTY_DRAFT, start }).askDropFrames).toBe(true);
    expect(plan({ way: "frames" }, { text: "@Bà Tư cười", start }, { characters: chars }).reason).toBe("Khung hình không dùng nhân vật — bỏ khung hình hoặc bỏ @nhân vật");
  });

  it("Veo ingredient limits apply to images + characters", () => {
    const chars = [{ id: "c1", name: "Bà Tư" }];
    const refs = [start, { ...start, token: tok(2) }];
    expect(plan({ videoModel: "veo-3.1-lite", way: "ingredients" }, { text: "@Bà Tư", refs }, { characters: chars }).reason).toBe("Veo nhận tối đa 3 phần (nhân vật tính 2)");
    expect(plan({ videoModel: "veo-3.1-quality", way: "ingredients" }, { text: "phở", refs }).reason).toBe("Veo 3.1 Quality không dùng Thành phần");
  });

  it("typing @ finds the mention being typed and inserting replaces it", () => {
    expect(mentionQuery("Cảnh có @Ba", 11)).toEqual({ query: "Ba", start: 8 });
    expect(mentionQuery("email a@b", 9)).toBeNull();
    const at = mentionQuery("Cảnh có @Ba cười", 11)!;
    expect(insertMention("Cảnh có @Ba cười", at, "Bà Tư")).toEqual({ text: "Cảnh có @Bà Tư cười", caret: 15 });
  });
});

describe("composer — follow-ups and uploaded videos (AC-STU-08, AC-EDT-02/03)", () => {
  it("AC-STU-08: Kéo dài locks Omni 1.2 Flash (Veo source: 4 s at 720p = 12 credit) and labels the source with 40 characters", () => {
    const ctx = { kind: "extend" as const, jobId: "j1", index: 0, sourcePrompt: "Bà Tư bưng tô phở nóng, nói: Phở nóng đây, ăn cho ngon nha!" };
    const p = plan({ videoModel: "omni-1.1-flash", count: 3 }, { text: "Khách ngồi xuống ăn", context: ctx });
    expect(p).toMatchObject({ model: "omni-1.2-flash", modelLocked: true, perJob: 12, total: 12, jobCount: 1 });
    expect(p.submit).toEqual({ kind: "followUp", jobId: "j1", index: 0, followUp: "extend", prompt: "Khách ngồi xuống ăn" });
    expect(contextLabel(ctx.sourcePrompt)).toBe("Bà Tư bưng tô phở nóng, nói: Phở nóng đâ…");
    // Dropping the chip (context null) gives the previous settings back — they were never changed.
    expect(plan({ videoModel: "omni-1.1-flash", count: 3 }, { text: "Khách ngồi xuống ăn" })).toMatchObject({ model: "omni-1.1-flash", total: 12 });
  });

  it("AC-EDT-02: .mkv / 1,2 GB / 75 giây are refused before queueing; MP4 45 giây warns that Flow uses 30 giây", () => {
    const v = (name: string, bytes: number, sec: number) => ({ token: tok(9), name, url: "u", bytes, durationMs: sec * 1000, rights: true });
    expect(plan({}, { text: "đổi nền", editVideo: v("a.mkv", 1e6, 20) }).reason).toBe("Flow chỉ nhận video MP4/MOV/AVI/WMV (tệp này là .mkv)");
    expect(plan({}, { text: "đổi nền", editVideo: v("a.mp4", 1.2 * 1024 ** 3, 20) }).reason).toBe("Video tối đa 1 GB");
    expect(plan({}, { text: "đổi nền", editVideo: v("a.mp4", 1e6, 75) }).reason).toBe("Video tối đa 60 giây");
    const ok = plan({}, { text: "đổi nền", editVideo: v("a.mp4", 1e6, 45) });
    expect(ok.reason).toBeNull();
    expect(ok.note).toBe("Flow chỉ dùng 30 giây đầu");
    expect(ok.submit).toMatchObject({ base: { mode: "video_edit", model: "omni-1.2-flash", editVideo: tok(9), count: 1 } });
    expect(ok.total).toBe(20);
  });

  it("AC-EDT-03: an uploaded video without the rights tick cannot be sent", () => {
    const p = plan({}, { text: "đổi nền", editVideo: { token: tok(9), name: "a.mp4", url: "u", bytes: 1e6, durationMs: 20_000, rights: false } });
    expect(p.reason).toBe("Tick “Tôi có quyền dùng video này” để gửi");
  });
});

describe("output actions (AC-EXT-01, AC-UPS-01)", () => {
  const flow: FlowRefs = { projectId: "p", outputs: [{ mediaId: "m", itemId: "i" }] };
  const job = (spec: Partial<JobSpec>) => ({ status: "done" as const, spec: { mode: "video_text", prompt: "x", model: "veo-3.1-lite", aspect: "16:9", count: 1, ...spec } as JobSpec, flow });
  const labels = (spec: Partial<JobSpec>) => outputActions({ kind: "video", followUps: followUpsFor(job(spec), { index: 0, kind: "video" }), inFlow: true }).map((a) => a.label);

  it("Veo: Kéo dài + Bản 1080p · 0 credit; Omni 360p: Bản 720p, no Kéo dài; Omni 720p: neither", () => {
    expect(labels({})).toEqual(["Kéo dài", "Sửa video", "Bản 1080p · 0 credit", "Dùng làm khung đầu", "Hiện trong thư mục", "Mở trong Flow"]);
    expect(labels({ model: "omni-1.1-flash", resolution: "360p", durationSec: 4 })).toEqual(["Sửa video", "Bản 720p · 0 credit", "Dùng làm khung đầu", "Hiện trong thư mục", "Mở trong Flow"]);
    expect(labels({ model: "omni-1.1-flash", resolution: "720p", durationSec: 4 })).not.toContain("Kéo dài");
    expect(labels({ model: "omni-1.1-flash", resolution: "720p", durationSec: 4 }).some((l) => l.startsWith("Bản "))).toBe(false);
  });

  it("an edit of an uploaded video has no Kéo dài; images can be used as ingredients", () => {
    expect(labels({ mode: "video_edit", model: "omni-1.1-flash", editVideo: tok(1) })).not.toContain("Kéo dài");
    expect(outputActions({ kind: "image" }).map((a) => a.id)).toEqual(["useStart", "useIngredient", "download"]);
  });
});

describe("credits header (AC-CRD-01)", () => {
  it("A 800 fresh + B not read → 800 credit and 1 profile unknown; signed-out profiles are not counted", () => {
    const s = creditSummary([profile("a", "A", "signed_in", 800), profile("b", "B", "signed_in", null, null), profile("c", "C", "signed_out", 500)], NOW);
    expect(s).toEqual({ total: 800, unknown: 1, signedIn: 2 });
    expect(creditSummary([profile("a", "A", "signed_in", 800, NOW - 7 * 3600_000)], NOW)).toEqual({ total: 0, unknown: 1, signedIn: 1 });
  });
});

describe("timeline (AC-STU-07/13)", () => {
  it("AC-STU-07: a running job shows its Vietnamese stage and mm:ss, never a percentage", () => {
    expect(turnStatus([{ status: "running", stage: "generating", startedAt: NOW - 72_000 }], NOW)).toEqual({ label: "Flow đang tạo", tone: "live", elapsed: "1:12" });
    expect(formatElapsed(3_723_000)).toBe("1:02:03");
    expect(turnStatus([{ status: "queued", stage: null, startedAt: null }], NOW)).toMatchObject({ label: "Đang chờ" });
    expect(turnStatus([{ status: "done", stage: null, startedAt: 1 }, { status: "failed", stage: null, startedAt: 1 }], NOW)).toMatchObject({ label: "1/2 xong · 1 lỗi", tone: "warn" });
  });

  it("AC-STU-13: turns group by send; 1.000 turns show the newest 30, scrolling up adds 30", () => {
    const jobs = Array.from({ length: 1000 }, (_, i) => ({ id: `j${i}`, batchId: `t${i}`, status: "done" as const, stage: null, createdAt: i, startedAt: i }));
    jobs.push({ id: "extra", batchId: "t999", status: "done", stage: null, createdAt: 1000, startedAt: 1000 });
    jobs.push({ id: "sync", batchId: "s", status: "done", stage: null, createdAt: 2000, startedAt: 2000, origin: "sync" } as never);
    const turns = groupTurns(jobs);
    expect(turns).toHaveLength(1000);
    expect(turns.at(-1)!.jobs.map((j) => j.id)).toEqual(["j999", "extra"]);
    expect(visibleTurns(turns, 1)).toMatchObject({ more: 970 });
    expect(visibleTurns(turns, 1).shown[0]!.id).toBe("t970");
    expect(visibleTurns(turns, 2).shown).toHaveLength(60);
  });
});

describe("saved composer settings (AC-STU-12)", () => {
  it("round-trips every setting and repairs invalid ones", () => {
    const prefs: ComposerPrefs = { kind: "image", way: "ingredients", imageModel: "nano-banana-pro", videoModel: "veo-3.1-fast", imageAspect: "3:4", videoAspect: "9:16", resolution: "720p", durationSec: 8, count: 3, profiles: ["a", "b"], distribute: "each", multi: true };
    expect(parsePrefs(JSON.stringify(prefs))).toEqual(prefs);
    expect(parsePrefs('{"kind":"audio","videoModel":"nano-banana-pro","count":9,"profiles":[],"videoAspect":"4:3"}')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("not json")).toEqual(DEFAULT_PREFS);
  });
});
