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
    expect(p.reason).toBe("请输入提示词");
    expect(p.submit).toBeNull();
    expect(p.jobCount).toBe(0);
  });

  it("one prompt keeps its line breaks and becomes one job for any free profile", () => {
    const p = plan({}, { text: "一只小猫\n正在睡觉" });
    expect(p.reason).toBeNull();
    expect(p.submit).toMatchObject({ kind: "batch", prompts: ["一只小猫\n正在睡觉"], profileIds: ["a", "b"], distribute: "spread" });
    expect(p.jobCount).toBe(1);
  });

  it("AC-STU-04: many prompts — 3 lines + 1 empty is 3 jobs with the same settings; 201 lines is refused", () => {
    const p = plan({ multi: true }, { text: "拉面\n小笼包\n\n炒饭" });
    expect(p.submit).toMatchObject({ kind: "batch", prompts: ["拉面", "小笼包", "炒饭"] });
    expect(p.jobCount).toBe(3);
    const big = plan({ multi: true }, { text: Array.from({ length: 201 }, (_, i) => `场景 ${i}`).join("\n") });
    expect(big.reason).toBe("单次最多 200 条提示词");
    expect(big.submit).toBeNull();
  });

  it("“每个配置文件各跑一遍” multiplies prompts by profiles", () => {
    const p = plan({ multi: true, distribute: "each", profiles: ["a", "b"] }, { text: "拉面\n小笼包" });
    expect(p.jobCount).toBe(4);
    expect(p.submit).toMatchObject({ distribute: "each", profileIds: ["a", "b"] });
  });

  it("AC-STU-11: a picked profile that is signed out disables Send with its name", () => {
    const p = plan({ profiles: ["a", "x"] }, { text: "拉面" }, { profiles: [A, profile("x", "Star Kid", "signed_out")] });
    expect(p.reason).toBe("配置文件 Star Kid 尚未登录 Google");
    expect(p.submit).toBeNull();
  });

  it("auto profiles: none signed in is a clear reason", () => {
    expect(plan({}, { text: "拉面" }, { profiles: [profile("x", "Star Kid", "signed_out")] }).reason).toBe("暂无已登录 Google 的配置文件");
    expect(plan({}, { text: "拉面" }, { profiles: [] }).reason).toBe("暂无配置文件 — 请先添加配置文件并登录 Google");
  });
});

describe("composer — models and estimate (AC-STU-05/06)", () => {
  it("AC-STU-05: Veo has no quality/length; Omni defaults to 360p · 4 秒", () => {
    expect(modelById("veo-3.1-fast")!.resolutions).toBeUndefined();
    expect(modelById("veo-3.1-fast")!.durations).toBeUndefined();
    expect(modelById("omni-1.1-flash")!.resolutions).toEqual(["360p", "720p"]);
    expect(modelById("omni-1.1-flash")!.durations).toEqual([4, 6, 8, 10]);
    expect([DEFAULT_PREFS.resolution, DEFAULT_PREFS.durationSec]).toEqual(["360p", 4]);
    const veo = plan({ videoModel: "veo-3.1-fast", resolution: "720p", durationSec: 10 }, { text: "拉面" });
    expect(veo.submit).toMatchObject({ kind: "batch", base: { model: "veo-3.1-fast" } });
    expect((veo.submit as unknown as { base: JobSpec }).base.resolution).toBeUndefined();
  });

  it("AC-STU-06: Omni 720p 8 秒 x2 ≈ 24, Veo Fast x3 ≈ 60, 图片 x4 = 0 积分", () => {
    const omni = plan({ resolution: "720p", durationSec: 8, count: 2 }, { text: "拉面" });
    expect(creditLabel(omni.total)).toBe("≈ 24 积分");
    const veo = plan({ videoModel: "veo-3.1-fast", count: 3 }, { text: "拉面" });
    expect(creditLabel(veo.total)).toBe("≈ 60 积分");
    const img = plan({ kind: "image", count: 4 }, { text: "拉面" });
    expect(creditLabel(img.total)).toBe("0 积分");
  });

  it("a price above the per-job cap is a note, not a block (the queue stops before generating)", () => {
    const p = plan({ videoModel: "veo-3.1-quality", count: 2 }, { text: "拉面" });
    expect(p.reason).toBeNull();
    expect(p.note).toBe("每个任务约 200 积分，超出上限 100 — 应用将在点击生成前暂停");
  });
});

describe("composer — frames, ingredients and characters (AC-STU-09/10)", () => {
  const start = { token: tok(1), name: "frame.png", url: "u" };
  it("frames need a start frame", () => {
    expect(plan({ way: "frames" }, { text: "拉面" }).reason).toBe("请添加首帧图片");
    expect(plan({ way: "frames" }, { text: "拉面", start }).submit).toMatchObject({ base: { mode: "video_frames", startImage: tok(1) } });
  });

  it("AC-STU-10: @林阿姨 attaches the character and turns the video into Ingredients", () => {
    const chars = [{ id: "c1", name: "林阿姨" }];
    const p = plan({}, { text: "@林阿姨 端着热拉面" }, { characters: chars });
    expect(p.characters).toEqual(["c1"]);
    expect(p.submit).toMatchObject({ base: { mode: "video_ingredients", characters: ["c1"] }, prompts: ["@林阿姨 端着热拉面"] });
    expect(onCharacterPicked({ ...DEFAULT_PREFS, way: "text" }, EMPTY_DRAFT)).toEqual({ prefs: { ...DEFAULT_PREFS, way: "ingredients" }, askDropFrames: false });
    expect(onCharacterPicked({ ...DEFAULT_PREFS, way: "frames" }, { ...EMPTY_DRAFT, start }).askDropFrames).toBe(true);
    expect(plan({ way: "frames" }, { text: "@林阿姨 微笑着", start }, { characters: chars }).reason).toBe("首尾帧模式不能使用角色 — 请移除帧图片或移除 @角色");
  });

  it("Veo ingredient limits apply to images + characters", () => {
    const chars = [{ id: "c1", name: "林阿姨" }];
    const refs = [start, { ...start, token: tok(2) }];
    expect(plan({ videoModel: "veo-3.1-lite", way: "ingredients" }, { text: "@林阿姨", refs }, { characters: chars }).reason).toBe("Veo 最多支持 3 个槽位（角色占 2 个）");
    expect(plan({ videoModel: "veo-3.1-quality", way: "ingredients" }, { text: "拉面", refs }).reason).toBe("Veo 3.1 Quality 不支持元素组合");
  });

  it("typing @ finds the mention being typed and inserting replaces it", () => {
    expect(mentionQuery("场景中有 @林阿", 8)).toEqual({ query: "林阿", start: 5 });
    expect(mentionQuery("email a@b", 9)).toBeNull();
    const at = mentionQuery("场景中有 @林阿 微笑着", 8)!;
    expect(insertMention("场景中有 @林阿 微笑着", at, "林阿姨")).toEqual({ text: "场景中有 @林阿姨 微笑着", caret: 10 });
  });
});

describe("composer — follow-ups and uploaded videos (AC-STU-08, AC-EDT-02/03)", () => {
  it("AC-STU-08: Extend locks Omni 1.2 Flash (Veo source: 4 s at 720p = 12 credits) and labels the source with 40 characters", () => {
    const ctx = { kind: "extend" as const, jobId: "j1", index: 0, sourcePrompt: "林阿姨端着热腾腾的拉面走向窗边的木桌，面带微笑对客人说：热面来啦，请趁热慢慢享用吧！" };
    const p = plan({ videoModel: "omni-1.1-flash", count: 3 }, { text: "客人坐下来开始吃面", context: ctx });
    expect(p).toMatchObject({ model: "omni-1.2-flash", modelLocked: true, perJob: 12, total: 12, jobCount: 1 });
    expect(p.submit).toEqual({ kind: "followUp", jobId: "j1", index: 0, followUp: "extend", prompt: "客人坐下来开始吃面" });
    expect(contextLabel(ctx.sourcePrompt)).toBe("林阿姨端着热腾腾的拉面走向窗边的木桌，面带微笑对客人说：热面来啦，请趁热慢慢享用…");
    // Dropping the chip (context null) gives the previous settings back — they were never changed.
    expect(plan({ videoModel: "omni-1.1-flash", count: 3 }, { text: "客人坐下来开始吃面" })).toMatchObject({ model: "omni-1.1-flash", total: 12 });
  });

  it("AC-EDT-02: .mkv / 1.2 GB / 75 s are refused before queueing; MP4 45 s warns that Flow uses 30 s", () => {
    const v = (name: string, bytes: number, sec: number) => ({ token: tok(9), name, url: "u", bytes, durationMs: sec * 1000, rights: true });
    expect(plan({}, { text: "更换背景", editVideo: v("a.mkv", 1e6, 20) }).reason).toBe("Flow 仅支持 MP4/MOV/AVI/WMV 视频（当前文件为 .mkv）");
    expect(plan({}, { text: "更换背景", editVideo: v("a.mp4", 1.2 * 1024 ** 3, 20) }).reason).toBe("视频最大支持 1 GB");
    expect(plan({}, { text: "更换背景", editVideo: v("a.mp4", 1e6, 75) }).reason).toBe("视频最长支持 60 秒");
    const ok = plan({}, { text: "更换背景", editVideo: v("a.mp4", 1e6, 45) });
    expect(ok.reason).toBeNull();
    expect(ok.note).toBe("Flow 仅会使用前 30 秒");
    expect(ok.submit).toMatchObject({ base: { mode: "video_edit", model: "omni-1.2-flash", editVideo: tok(9), count: 1 } });
    expect(ok.total).toBe(20);
  });

  it("AC-EDT-03: an uploaded video without the rights tick cannot be sent", () => {
    const p = plan({}, { text: "更换背景", editVideo: { token: tok(9), name: "a.mp4", url: "u", bytes: 1e6, durationMs: 20_000, rights: false } });
    expect(p.reason).toBe("请勾选“我有权使用此视频”后再发送");
  });
});

describe("output actions (AC-EXT-01, AC-UPS-01)", () => {
  const flow: FlowRefs = { projectId: "p", outputs: [{ mediaId: "m", itemId: "i" }] };
  const job = (spec: Partial<JobSpec>) => ({ status: "done" as const, spec: { mode: "video_text", prompt: "x", model: "veo-3.1-lite", aspect: "16:9", count: 1, ...spec } as JobSpec, flow });
  const labels = (spec: Partial<JobSpec>) => outputActions({ kind: "video", followUps: followUpsFor(job(spec), { index: 0, kind: "video" }), inFlow: true }).map((a) => a.label);

  it("Veo: 延长 + 1080p 高清版 · 0 积分; Omni 360p: 720p 高清版, no 延长; Omni 720p: neither", () => {
    expect(labels({})).toEqual(["延长", "编辑视频", "1080p 高清版 · 0 积分", "用作首帧", "在文件夹中显示", "在 Flow 中打开"]);
    expect(labels({ model: "omni-1.1-flash", resolution: "360p", durationSec: 4 })).toEqual(["编辑视频", "720p 高清版 · 0 积分", "用作首帧", "在文件夹中显示", "在 Flow 中打开"]);
    expect(labels({ model: "omni-1.1-flash", resolution: "720p", durationSec: 4 })).not.toContain("延长");
    expect(labels({ model: "omni-1.1-flash", resolution: "720p", durationSec: 4 }).some((l) => l.includes("高清版"))).toBe(false);
  });

  it("an edit of an uploaded video has no Extend; images can be used as ingredients", () => {
    expect(labels({ mode: "video_edit", model: "omni-1.1-flash", editVideo: tok(1) })).not.toContain("延长");
    expect(outputActions({ kind: "image" }).map((a) => a.id)).toEqual(["useStart", "useIngredient", "download"]);
  });
});

describe("credits header (AC-CRD-01)", () => {
  it("A 800 fresh + B not read → 800 credits and 1 profile unknown; signed-out profiles are not counted", () => {
    const s = creditSummary([profile("a", "A", "signed_in", 800), profile("b", "B", "signed_in", null, null), profile("c", "C", "signed_out", 500)], NOW);
    expect(s).toEqual({ total: 800, unknown: 1, signedIn: 2 });
    expect(creditSummary([profile("a", "A", "signed_in", 800, NOW - 7 * 3600_000)], NOW)).toEqual({ total: 0, unknown: 1, signedIn: 1 });
  });
});

describe("timeline (AC-STU-07/13)", () => {
  it("AC-STU-07: a running job shows its Simplified Chinese stage and mm:ss, never a percentage", () => {
    expect(turnStatus([{ status: "running", stage: "generating", startedAt: NOW - 72_000 }], NOW)).toEqual({ label: "Flow 生成中", tone: "live", elapsed: "1:12" });
    expect(formatElapsed(3_723_000)).toBe("1:02:03");
    expect(turnStatus([{ status: "queued", stage: null, startedAt: null }], NOW)).toMatchObject({ label: "等待中" });
    expect(turnStatus([{ status: "done", stage: null, startedAt: 1 }, { status: "failed", stage: null, startedAt: 1 }], NOW)).toMatchObject({ label: "1/2 已完成 · 1 失败", tone: "warn" });
  });

  it("AC-STU-13: turns group by send; 1,000 turns show the newest 30, scrolling up adds 30", () => {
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
