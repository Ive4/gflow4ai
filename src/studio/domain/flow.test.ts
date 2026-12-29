import { describe, expect, it } from "vitest";
import {
  assignJobs,
  usableCredits,
  dailyGate,
  agreeButtonIndex,
  decideFailure,
  estimateCredits,
  outputFileName,
  planBatch,
  planUpscale,
  priceGate,
  retryMode,
  slugify,
  sniffMedia,
  spentToday,
  splitPrompts,
  upscaledMediaId,
  validateSpec,
  type JobBase,
  type JobSpec,
} from "./flow";

const T1 = "a".repeat(32);
const T2 = "b".repeat(32);

const video = (over: Partial<JobSpec> = {}): JobSpec => ({ mode: "video_text", prompt: "A cup of coffee", model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4, ...over });

describe("prices observed in the live Flow UI (03/11/2026)", () => {
  it("Omni 1.1 Flash 360p: 4/5/6/7 credits for 4/6/8/10 s", () => {
    expect([4, 6, 8, 10].map((d) => estimateCredits(video({ durationSec: d as 4 })))).toEqual([4, 5, 6, 7]);
  });
  it("Omni 1.1 Flash 720p: 7/10/12/15 credits", () => {
    expect([4, 6, 8, 10].map((d) => estimateCredits(video({ resolution: "720p", durationSec: d as 4 })))).toEqual([7, 10, 12, 15]);
  });
  it("Veo 3.1 Lite / Fast / Quality: 10 / 20 / 100", () => {
    expect(estimateCredits(video({ model: "veo-3.1-lite" }))).toBe(10);
    expect(estimateCredits(video({ model: "veo-3.1-fast" }))).toBe(20);
    expect(estimateCredits(video({ model: "veo-3.1-quality" }))).toBe(100);
  });
  it("images cost 0 and x2 outputs double a video price", () => {
    expect(estimateCredits({ mode: "image", model: "nano-banana-pro", count: 4 })).toBe(0);
    expect(estimateCredits(video({ count: 2 }))).toBe(8);
  });
});

describe("validateSpec", () => {
  it("frames video needs a start image; end image optional", () => {
    const v = validateSpec(video({ mode: "video_frames" }));
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors.startImage).toBeTruthy();
    expect(validateSpec(video({ mode: "video_frames", startImage: T1 })).ok).toBe(true);
    expect(validateSpec(video({ mode: "video_frames", startImage: T1, endImage: T2 })).ok).toBe(true);
  });
  it("AC-OPT-03: ingredient limits per model, as the live Flow UI marked them (poc-p0.md)", () => {
    const ing = (model: JobSpec["model"], refImages: string[], characters: string[] = []) => validateSpec(video({ mode: "video_ingredients", model, refImages, characters }));
    const empty = ing("omni-1.1-flash", []);
    expect(empty.ok && empty.value.mode).toBe("video_text");
    expect(ing("veo-3.1-lite", [T1, T2, T1]).ok).toBe(true);
    expect(ing("veo-3.1-lite", [T1, T2, T1, T2])).toEqual({ ok: false, errors: { refImages: "Veo nhận tối đa 3 phần (nhân vật tính 2)" } });
    expect(ing("veo-3.1-fast", [T1], ["ba-tu"]).ok).toBe(true);
    expect(ing("veo-3.1-lite", [T1, T2], ["ba-tu"])).toEqual({ ok: false, errors: { refImages: "Veo nhận tối đa 3 phần (nhân vật tính 2)" } });
    expect(ing("veo-3.1-quality", [T1])).toEqual({ ok: false, errors: { refImages: "Veo 3.1 Quality không dùng Thành phần" } });
    expect(ing("omni-1.1-flash", [T1, T2, T1, T2, T1], ["ba-tu"]).ok).toBe(true);
    expect(ing("omni-1.1-flash", [T1, T2, T1, T2, T1, T2], ["ba-tu"])).toEqual({ ok: false, errors: { refImages: "Tối đa 6 thành phần" } });
  });
  it("rejects a video model for images and a video-only aspect", () => {
    expect(validateSpec({ mode: "image", prompt: "x", model: "veo-3.1-lite", aspect: "16:9", count: 1 }).ok).toBe(false);
    expect(validateSpec(video({ aspect: "1:1" })).ok).toBe(false);
    expect(validateSpec({ mode: "image", prompt: "x", model: "nano-banana-2.1", aspect: "1:1", count: 1 }).ok).toBe(true);
  });
  it("Veo drops Omni-only resolution/length; images drop image refs from other modes", () => {
    const v = validateSpec(video({ model: "veo-3.1-fast", resolution: "720p", durationSec: 10, startImage: T1 }));
    expect(v.ok && v.value).toEqual({ mode: "video_text", prompt: "A cup of coffee", model: "veo-3.1-fast", aspect: "16:9", count: 1 });
  });
});

describe("planBatch", () => {
  const base: JobBase = { mode: "image", model: "nano-banana-2.1", aspect: "16:9", count: 1 };
  it("spread makes one unbound job per prompt that any picked profile may take", () => {
    const p = planBatch({ base, prompts: ["a", "b", "c"], profileIds: ["P1", "P2"], distribute: "spread" });
    expect(p.ok && p.jobs.map((j) => [j.profileId, j.pool, j.pinned])).toEqual([
      [null, ["P1", "P2"], false],
      [null, ["P1", "P2"], false],
      [null, ["P1", "P2"], false],
    ]);
  });
  it("each runs every prompt on every profile, bound to it", () => {
    const p = planBatch({ base, prompts: ["a", "b"], profileIds: ["P1", "P2", "P3"], distribute: "each" });
    expect(p.ok && p.jobs.length).toBe(6);
    expect(p.ok && p.jobs.every((j) => j.pinned && j.pool.length === 1 && j.pool[0] === j.profileId)).toBe(true);
  });
  it("caps one batch at 200 jobs and needs a profile", () => {
    expect(planBatch({ base, prompts: Array.from({ length: 101 }, (_, i) => `p${i}`), profileIds: ["P1", "P2"], distribute: "each" }).ok).toBe(false);
    expect(planBatch({ base, prompts: ["a"], profileIds: [], distribute: "spread" }).ok).toBe(false);
  });
  it("splitPrompts: one per line, skips blanks and # notes", () => {
    expect(splitPrompts("  first \n\n# note\nsecond\r\n")).toEqual(["first", "second"]);
  });
});

describe("assignJobs (Muse-style rotation)", () => {
  const job = (id: string, over: Partial<Parameters<typeof assignJobs>[0][number]> = {}) => ({ id, profileId: null, pool: ["A", "B", "C"], pinned: false, notBefore: null, estimate: 4, ...over });
  it("gives the oldest job to the free profile with most credits, then the one idle longest", () => {
    const free = [
      { id: "A", credits: 100, lastActiveAt: 50 },
      { id: "B", credits: 900, lastActiveAt: 90 },
      { id: "C", credits: 100, lastActiveAt: 10 },
    ];
    expect(assignJobs([job("j1"), job("j2"), job("j3"), job("j4")], free, 0)).toEqual([
      { jobId: "j1", profileId: "B" },
      { jobId: "j2", profileId: "C" },
      { jobId: "j3", profileId: "A" },
    ]);
  });
  it("a bound job waits for its profile without blocking the jobs behind it", () => {
    const free = [{ id: "A", credits: null, lastActiveAt: null }];
    expect(assignJobs([job("j1", { profileId: "B", pinned: true, pool: ["B"] }), job("j2")], free, 0)).toEqual([{ jobId: "j2", profileId: "A" }]);
  });
  it("skips profiles that cannot afford the job and jobs still backing off", () => {
    const free = [
      { id: "A", credits: 3, lastActiveAt: null },
      { id: "B", credits: 20, lastActiveAt: null },
    ];
    expect(assignJobs([job("j1", { notBefore: 1000 }), job("j2", { estimate: 10 })], free, 500)).toEqual([{ jobId: "j2", profileId: "B" }]);
  });
});

describe("decideFailure", () => {
  it("Flow's image-rights question holds the profile for a person; the job moves on, no attempt counted (AC-OPT-09)", () => {
    const d = decideFailure({ kind: "consent", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now: 1_000 });
    expect(d.job).toBe("requeue");
    expect(d.keepProfile).toBe(false);
    expect(d.countAttempt).toBe(false);
    expect(d.hold).not.toBeNull();
    expect(decideFailure({ kind: "consent", submitted: false, pinned: true, attempts: 0, recentProfileFailures: [], now: 1_000 }).keepProfile).toBe(true);
  });
  const now = 1_000_000;
  it("before Flow accepted it, a transient failure moves the job back to the pool after 30 s, then 120 s", () => {
    const d1 = decideFailure({ kind: "transient", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now });
    expect(d1).toMatchObject({ job: "requeue", keepProfile: false, notBefore: now + 30_000, countAttempt: true, cooldownUntil: now + 120_000, hold: null });
    const d2 = decideFailure({ kind: "transient", submitted: false, pinned: false, attempts: 1, recentProfileFailures: [], now });
    expect(d2.notBefore).toBe(now + 120_000);
    expect(decideFailure({ kind: "transient", submitted: false, pinned: false, attempts: 2, recentProfileFailures: [], now }).job).toBe("fail");
  });
  it("the third profile failure within 15 minutes holds the profile", () => {
    const d = decideFailure({ kind: "chrome", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [now - 60_000, now - 600_000], now });
    expect(d.hold).toMatch(/3 lần/);
  });
  it("after Flow accepted it, the job stays on the same profile", () => {
    expect(decideFailure({ kind: "transient", submitted: true, pinned: false, attempts: 0, recentProfileFailures: [], now }).keepProfile).toBe(true);
  });
  it("signed out / unusual activity hold the profile without spending an attempt; quota cools down 60 minutes", () => {
    expect(decideFailure({ kind: "signed_out", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now })).toMatchObject({ job: "requeue", countAttempt: false, keepProfile: false });
    expect(decideFailure({ kind: "unusual", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now }).hold).toBeTruthy();
    expect(decideFailure({ kind: "quota", submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now }).cooldownUntil).toBe(now + 3_600_000);
  });
  it("content refusals, price gates and unknown submits fail without automatic retry", () => {
    for (const kind of ["content", "price", "uncertain", "generation"] as const) expect(decideFailure({ kind, submitted: false, pinned: false, attempts: 0, recentProfileFailures: [], now }).job).toBe("fail");
  });
});

describe("credit gates", () => {
  it("blocks when Flow's live price is above the per-job cap", () => {
    expect(priceGate({ live: 20, estimate: 20, cap: 20, kind: "video" })).toEqual({ ok: true, price: 20 });
    const r = priceGate({ live: 100, estimate: 100, cap: 20, kind: "video" });
    expect(r.ok === false && r.code).toBe("over_cap");
  });
  it("fails closed when a video price cannot be read; free images may run", () => {
    const r = priceGate({ live: null, estimate: 4, cap: 20, kind: "video" });
    expect(r.ok === false && r.code).toBe("price_unknown");
    expect(priceGate({ live: null, estimate: 0, cap: 20, kind: "image" }).ok).toBe(true);
  });
  it("daily cap counts today's charged jobs of that profile only", () => {
    const now = new Date(2026, 10, 3, 15, 0).getTime();
    const yesterday = new Date(2026, 10, 2, 23, 0).getTime();
    const jobs = [
      { profileId: "P1", charged: 10, submittedAt: now - 3600_000 },
      { profileId: "P1", charged: 50, submittedAt: yesterday },
      { profileId: "P2", charged: 20, submittedAt: now - 60_000 },
      { profileId: "P1", charged: null, submittedAt: null },
    ];
    expect(spentToday(jobs, "P1", now)).toBe(10);
    expect(dailyGate({ spent: 10, price: 15, cap: 20 }).ok).toBe(false);
    expect(dailyGate({ spent: 10, price: 10, cap: 20 }).ok).toBe(true);
    expect(dailyGate({ spent: 900, price: 100, cap: 0 }).ok).toBe(true);
  });
});

describe("retryMode never pays twice", () => {
  const flow = { projectId: "p", outputs: [{ mediaId: "m1", itemId: "i1" }, { mediaId: "m2", itemId: "i2" }] };
  it("resumes download when Flow already accepted the generation", () => {
    expect(retryMode({ flow, outputsSaved: 1, submitUncertain: false })).toBe("resume");
  });
  it("regenerates freely only when nothing reached Flow", () => {
    expect(retryMode({ flow: null, outputsSaved: 0, submitUncertain: false })).toBe("regenerate");
  });
  it("asks before a paid re-generation when every output Flow made is already saved", () => {
    expect(retryMode({ flow, outputsSaved: 2, submitUncertain: false })).toBe("confirm");
    expect(retryMode({ flow, outputsSaved: 3, submitUncertain: false })).toBe("confirm");
  });
  it("blocks an automatic retry when the submit outcome is unknown", () => {
    expect(retryMode({ flow: null, outputsSaved: 0, submitUncertain: true })).toBe("blocked");
  });
});

describe("files", () => {
  it("names outputs with local time, a Vietnamese-safe slug, job id and index", () => {
    const at = new Date(2026, 10, 3, 10, 52).getTime();
    expect(outputFileName({ createdAt: at, prompt: "Bà Tư bán bánh mì ở Đà Nẵng!", jobId: "ab12cd34-0000-4000-8000-000000000000", index: 0, ext: "mp4" })).toBe(
      "20261103-1052_ba-tu-ban-banh-mi-o-da-nang_ab12cd34-1.mp4",
    );
    expect(slugify("!!!")).toBe("flow");
  });
  it("sniffs JPEG, PNG, WebP and MP4 and rejects HTML", () => {
    expect(sniffMedia(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffMedia(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))?.ext).toBe("png");
    expect(sniffMedia(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))?.ext).toBe("webp");
    expect(sniffMedia(new TextEncoder().encode("\0\0\0\x18ftypmp42"))?.kind).toBe("video");
    expect(sniffMedia(new TextEncoder().encode("<!doctype html>"))).toBeNull();
  });
});

describe("usableCredits", () => {
  it("trusts credits Flow showed within six hours and ignores older readings", () => {
    const now = 1_000_000_000;
    expect(usableCredits({ credits: 960, creditsAt: now - 6 * 60 * 60_000 }, now)).toBe(960);
    expect(usableCredits({ credits: 960, creditsAt: now - 6 * 60 * 60_000 - 1 }, now)).toBeNull();
    expect(usableCredits({ credits: null, creditsAt: now }, now)).toBeNull();
  });
});

describe("1080p copies of finished Flow videos", () => {
  const PID = "26d6e4ac-8ae3-44d8-a60c-b45b840c09c1";
  const ITEM = "a767eae2-bab7-43e6-ba89-01c8774ce1b3";
  const MEDIA = "2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c";
  const JOB = "11111111-2222-4333-8444-555555555555";
  const doneVeo = (over: Partial<{ status: "done" | "failed"; spec: JobSpec; itemId: string | null }> = {}) => ({
    id: JOB,
    status: over.status ?? ("done" as const),
    spec: over.spec ?? video({ model: "veo-3.1-lite", resolution: undefined, durationSec: undefined }),
    flow: { projectId: PID, outputs: [{ mediaId: MEDIA, itemId: over.itemId === undefined ? ITEM : over.itemId }] },
  });

  it("costs 0 credit (paid plans, observed 03/11/2026)", () => {
    const r = planUpscale(doneVeo(), { index: 0, kind: "video" });
    expect(r.ok && estimateCredits(r.spec)).toBe(0);
  });

  it("points at the finished Flow video it upscales, one output", () => {
    const r = planUpscale(doneVeo(), { index: 0, kind: "video" });
    expect(r.ok && r.spec).toMatchObject({ mode: "video_upscale", count: 1, model: "veo-3.1-lite", source: { jobId: JOB, index: 0, mediaId: MEDIA, itemId: ITEM, projectId: PID } });
  });

  it("is only offered for videos that finished in Flow; Omni 360p gets 720p, Omni 720p nothing", () => {
    const omni = planUpscale(doneVeo({ spec: video() }), { index: 0, kind: "video" });
    expect(omni.ok && omni.spec).toMatchObject({ mode: "video_upscale", upscaleTo: "720p", model: "omni-1.1-flash" });
    expect(planUpscale(doneVeo({ spec: video({ resolution: "720p" }) }), { index: 0, kind: "video" })).toEqual({ ok: false, error: "Video Omni 720p đã là chất lượng cao nhất Flow có" });
    expect(planUpscale(doneVeo({ spec: { mode: "image", prompt: "x", model: "nano-banana-pro", aspect: "1:1", count: 1 } }), { index: 0, kind: "image" }).ok).toBe(false);
    expect(planUpscale(doneVeo({ status: "failed" }), { index: 0, kind: "video" }).ok).toBe(false);
    expect(planUpscale(doneVeo({ itemId: null }), { index: 0, kind: "video" }).ok).toBe(false);
    expect(planUpscale(doneVeo(), { index: 1, kind: "video" }).ok).toBe(false);
  });

  it("never upscales a 1080p copy again", () => {
    const first = planUpscale(doneVeo(), { index: 0, kind: "video" });
    if (!first.ok) throw new Error("expected a plan");
    expect(planUpscale({ ...doneVeo(), spec: first.spec }, { index: 0, kind: "video" })).toEqual({ ok: false, error: "Đây đã là bản 1080p" });
  });

  it("cannot be queued from the Create screen or without its source", () => {
    const base = { mode: "video_upscale", model: "veo-3.1-lite", aspect: "16:9", count: 1 } as JobBase;
    expect(planBatch({ profileIds: ["p1"], prompts: ["x"], base, distribute: "spread" })).toMatchObject({ ok: false, field: "mode" });
    expect(validateSpec({ ...base, prompt: "x" })).toMatchObject({ ok: false, errors: { source: "Thiếu video gốc trong Flow" } });
  });

  it("names the file with a 1080p suffix", () => {
    expect(outputFileName({ createdAt: new Date(2026, 10, 3, 13, 5).getTime(), prompt: "Egg coffee", jobId: JOB, index: 0, ext: "mp4", suffix: "-1080p" })).toBe("20261103-1305_egg-coffee_11111111-1-1080p.mp4");
    expect(upscaledMediaId(MEDIA)).toBe(`${MEDIA}_upsampled`);
  });
});

describe("agreeButtonIndex (build 2.4 AC-FIX-10): which button of Flow's rights question agrees, without reading words", () => {
  it("takes the one button Flow styles as the main action", () => {
    expect(agreeButtonIndex([{ primary: false }, { primary: true }])).toBe(1);
    expect(agreeButtonIndex([{ primary: true }, { primary: false }])).toBe(0);
  });
  it("takes the last button when the styling does not single one out", () => {
    expect(agreeButtonIndex([{}, {}])).toBe(1);
    expect(agreeButtonIndex([{ primary: true }, { primary: true }])).toBe(1);
  });
  it("answers nothing when the dialog is not a two-button question or the button is locked", () => {
    expect(agreeButtonIndex([{}, {}, {}])).toBeNull();
    expect(agreeButtonIndex([{}])).toBeNull();
    expect(agreeButtonIndex([{}, { disabled: true }])).toBeNull();
  });
});
