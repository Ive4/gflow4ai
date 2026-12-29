import { describe, expect, it } from "vitest";
import {
  checkEditVideo,
  doneNote,
  flowItemUrl,
  estimateCredits,
  findUpscale,
  extensionIsWhole,
  followUpsFor,
  planBatch,
  planEdit,
  planExtend,
  priceGate,
  sniffMedia,
  upscaledMediaId,
  validateSpec,
  variantOf,
  VARIANT_SUFFIX,
  type JobSpec,
} from "./flow";

const T1 = "a".repeat(32);
const T2 = "b".repeat(32);
const PID = "26d6e4ac-8ae3-44d8-a60c-b45b840c09c1";
const ITEM = "a767eae2-bab7-43e6-ba89-01c8774ce1b3";
const MEDIA = "2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c";
const JOB = "11111111-2222-4333-8444-555555555555";

const spec = (over: Partial<JobSpec> = {}): JobSpec => ({ mode: "video_text", prompt: "Red paper boat", model: "veo-3.1-lite", aspect: "16:9", count: 1, ...over });
const done = (s: JobSpec, itemId: string | null = ITEM) => ({ id: JOB, status: "done" as const, spec: s, flow: { projectId: PID, outputs: [{ mediaId: MEDIA, itemId }] } });
const V = { index: 0, kind: "video" as const };

describe("AC-OPT-01: options Flow does not have are refused on the right field", () => {
  const omni = (over: Partial<JobSpec>) => validateSpec(spec({ model: "omni-1.1-flash", resolution: "360p", durationSec: 4, ...over }));
  it("Omni 5 s / video 4:3 / x5 are refused; Veo with 360p is normalised", () => {
    expect(omni({ durationSec: 5 as 4 })).toMatchObject({ ok: false, errors: { durationSec: "Thời lượng không hợp lệ" } });
    expect(omni({ aspect: "4:3" })).toMatchObject({ ok: false, errors: { aspect: "Tỉ lệ này không có cho loại đã chọn" } });
    expect(omni({ count: 5 as 1 })).toMatchObject({ ok: false, errors: { count: "Số đầu ra từ 1 đến 4" } });
    const veo = validateSpec(spec({ resolution: "360p" }));
    expect(veo.ok && veo.value.resolution).toBeUndefined();
  });
});

describe("AC-OPT-02: frames need a start frame", () => {
  it("end frame without a start frame → 'Cần khung đầu'", () => {
    expect(validateSpec(spec({ mode: "video_frames", endImage: T2 }))).toMatchObject({ ok: false, errors: { startImage: "Cần khung đầu" } });
  });
});

describe("AC-OPT-04: image references", () => {
  const img = (refImages: string[], characters: string[] = []) => validateSpec({ mode: "image", prompt: "Bánh mì", model: "nano-banana-pro", aspect: "3:4", count: 4, refImages, characters });
  it("3:4 x4 with 2 references is valid and free; 4 references are refused", () => {
    const ok = img([T1], ["ba-tu"]);
    expect(ok.ok).toBe(true);
    expect(ok.ok && estimateCredits(ok.value)).toBe(0);
    expect(img([T1, T2, T1, T2])).toEqual({ ok: false, errors: { refImages: "Tối đa 3 tham chiếu" } });
  });
});

describe("AC-EXT-01 / AC-UPS-01: follow-ups each output offers", () => {
  it("Veo → extend + edit + 1080p; Omni 360p → edit + 720p; Omni 720p → edit only", () => {
    expect(followUpsFor(done(spec()), V)).toEqual({ extend: true, edit: true, upscale: "1080p" });
    expect(followUpsFor(done(spec({ model: "omni-1.1-flash", resolution: "360p", durationSec: 4 })), V)).toEqual({ extend: false, edit: true, upscale: "720p" });
    expect(followUpsFor(done(spec({ model: "omni-1.1-flash", resolution: "720p", durationSec: 4 })), V)).toEqual({ extend: false, edit: true, upscale: null });
  });
  it("an edited or uploaded video cannot be extended; an extended video offers no further follow-up", () => {
    const edited = spec({ mode: "video_edit", model: "omni-1.1-flash", editVideo: T1 });
    expect(followUpsFor(done(edited), V).extend).toBe(false);
    const ext = planExtend(done(spec()), V, "Night falls");
    if (!ext.ok) throw new Error(ext.error);
    expect(followUpsFor(done(ext.spec), V)).toEqual({ extend: false, edit: false, upscale: null });
  });
  it("an extended video cannot be extended again", () => {
    const ext = planExtend(done(spec()), V, "Night falls");
    if (!ext.ok) throw new Error(ext.error);
    expect(planExtend({ id: "job-ext", status: "done" as const, spec: ext.spec, flow: { projectId: PID, outputs: [{ mediaId: MEDIA, itemId: ITEM }] } }, V, "Then it rains").ok).toBe(false);
  });
  it("nothing is offered before the video is done or without Flow's item id", () => {
    expect(followUpsFor({ ...done(spec()), status: "running" }, V)).toEqual({ extend: false, edit: false, upscale: null });
    expect(followUpsFor(done(spec(), null), V)).toEqual({ extend: false, edit: false, upscale: null });
  });
});

describe("AC-EXT-02: extending", () => {
  it("needs a prompt; Flow extends every source with Omni 1.2 Flash, 4 s at the source resolution (Veo 720p: 12 credits, Omni 360p: 4)", () => {
    expect(planExtend(done(spec()), V, "  ")).toEqual({ ok: false, error: "Nhập câu lệnh" });
    const r = planExtend(done(spec({ model: "veo-3.1-fast", count: 2 })), V, "The camera rises");
    expect(r.ok && r.spec).toMatchObject({ mode: "video_extend", model: "omni-1.2-flash", durationSec: 4, resolution: "720p", count: 1, source: { jobId: JOB, mediaId: MEDIA, itemId: ITEM, projectId: PID } });
    expect(r.ok && estimateCredits(r.spec)).toBe(12);
    const o = planExtend(done(spec({ model: "omni-1.2-flash", resolution: "360p", durationSec: 3 })), V, "The boat drifts on");
    expect(o.ok && o.spec).toMatchObject({ model: "omni-1.2-flash", durationSec: 4, resolution: "360p" });
    expect(o.ok && estimateCredits(o.spec)).toBe(4);
    expect(planExtend(done(spec({ model: "omni-1.1-flash", resolution: "360p", durationSec: 4 })), V, "x").ok).toBe(false);
  });
  it("Flow shows no price: the fixed 10 must fit the per-job cap", () => {
    expect(priceGate({ live: null, estimate: 10, cap: 8, kind: "video", fixed: { price: 10, label: "Kéo dài" } })).toEqual({ ok: false, code: "over_cap", message: "Kéo dài cần 10 credit, vượt trần 8" });
    expect(priceGate({ live: null, estimate: 10, cap: 50, kind: "video", fixed: { price: 10, label: "Kéo dài" } })).toEqual({ ok: true, price: 10 });
    // Without a fixed price an unreadable video price still fails closed.
    expect(priceGate({ live: null, estimate: 10, cap: 50, kind: "video" }).ok).toBe(false);
  });
  it("cannot be planned as a batch", () => {
    expect(planBatch({ base: { mode: "video_extend", model: "veo-3.1-lite", aspect: "16:9", count: 1 }, prompts: ["x"], profileIds: ["P1"], distribute: "spread" })).toMatchObject({ ok: false, field: "mode" });
  });
});

describe("AC-EDT-01 / AC-EDT-02: editing videos", () => {
  it("Flow edits with Omni 1.2 Flash and charges the source length: Veo 8 s 720p = 24, Omni 3 s 360p = 3", () => {
    const r = planEdit(done(spec()), V, "Make it snow");
    expect(r.ok && r.spec).toMatchObject({ mode: "video_edit", model: "omni-1.2-flash", count: 1, source: { jobId: JOB } });
    expect(r.ok && estimateCredits(r.spec)).toBe(24);
    const o = planEdit(done(spec({ model: "omni-1.2-flash", resolution: "360p", durationSec: 3 })), V, "Add rain");
    expect(o.ok && estimateCredits(o.spec)).toBe(3);
  });
  it("an uploaded video needs its token; estimated 20 credits; batches allowed", () => {
    expect(validateSpec(spec({ mode: "video_edit", prompt: "x" }))).toMatchObject({ ok: false, errors: { editVideo: "Chọn video cần sửa" } });
    const v = validateSpec(spec({ mode: "video_edit", prompt: "Add rain", editVideo: T1 }));
    expect(v.ok && estimateCredits(v.value)).toBe(20);
    expect(planBatch({ base: { mode: "video_edit", model: "omni-1.1-flash", aspect: "16:9", count: 1, editVideo: T1 }, prompts: ["a", "b"], profileIds: ["P1"], distribute: "spread" }).ok).toBe(true);
  });
  it(".mkv / 1.2 GB / 75 s are refused; a 45 s MP4 is fine but Flow only uses 30 s", () => {
    expect(checkEditVideo({ name: "clip.mkv", bytes: 1000, durationMs: 5000 })).toEqual({ ok: false, error: "Flow chỉ nhận video MP4/MOV/AVI/WMV (tệp này là .mkv)" });
    expect(checkEditVideo({ name: "clip.mp4", bytes: 1.2 * 1024 ** 3, durationMs: 5000 })).toEqual({ ok: false, error: "Video tối đa 1 GB" });
    expect(checkEditVideo({ name: "clip.mov", bytes: 1000, durationMs: 75_000 })).toEqual({ ok: false, error: "Video tối đa 60 giây" });
    expect(checkEditVideo({ name: "clip.MP4", bytes: 1000, durationMs: 45_000 })).toEqual({ ok: true, note: "Flow chỉ dùng 30 giây đầu" });
    expect(checkEditVideo({ name: "clip.mp4", bytes: 1000, durationMs: 8_000 })).toEqual({ ok: true, note: null });
  });
});

describe("AC-UPS-03 / variants", () => {
  it("an open upscale request for the same output is found again (no second job)", () => {
    const jobs = [
      { status: "cancelled" as const, spec: { mode: "video_upscale" as const, source: { jobId: JOB, index: 0, mediaId: MEDIA, itemId: ITEM, projectId: PID } } },
      { status: "queued" as const, spec: { mode: "video_upscale" as const, source: { jobId: JOB, index: 0, mediaId: MEDIA, itemId: ITEM, projectId: PID } } },
    ];
    expect(findUpscale(jobs, JOB, 0)).toBe(jobs[1]);
    expect(findUpscale(jobs, JOB, 1)).toBeNull();
  });
  it("names variants and Flow's upscaled media ids", () => {
    expect(VARIANT_SUFFIX[variantOf({ mode: "video_upscale", upscaleTo: "720p" })]).toBe("-720p");
    expect(VARIANT_SUFFIX[variantOf({ mode: "video_upscale" })]).toBe("-1080p");
    expect(VARIANT_SUFFIX[variantOf({ mode: "video_extend" })]).toBe("-ext");
    expect(VARIANT_SUFFIX[variantOf({ mode: "video_edit" })]).toBe("-edit");
    expect(upscaledMediaId(MEDIA, "720p")).toBe(`${MEDIA}_720p_upsampled`);
    expect(upscaledMediaId(MEDIA)).toBe(`${MEDIA}_upsampled`);
  });
  it("legacy upscale rows without a target are 1080p", () => {
    const v = validateSpec(spec({ mode: "video_upscale", source: { jobId: JOB, index: 0, mediaId: MEDIA, itemId: ITEM, projectId: PID } }));
    expect(v.ok && v.value.upscaleTo).toBe("1080p");
  });
});

describe("AC-DL-02: downloads must be media", () => {
  it("an HTML page (signed link expired) is refused", () => {
    expect(sniffMedia(new TextEncoder().encode("<!DOCTYPE html><html><body>Error 403</body></html>"))).toBeNull();
    expect(sniffMedia(new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]))?.ext).toBe("mp4");
  });
});

describe("AC-OPT-07 / AC-CRD-02: a finished job notes where Flow's numbers differ", () => {
  it("Flow showed 12 for an estimate of 10", () => {
    expect(doneNote({ estimate: 10, charged: 12, creditsBefore: 960, creditsAfter: 948 })).toBe("Flow báo 12 (ước tính 10)");
  });
  it("the balance fell 15 while the job recorded 12", () => {
    expect(doneNote({ estimate: 12, charged: 12, creditsBefore: 960, creditsAfter: 945 })).toBe("Flow trừ 15, đã ghi 12");
    expect(doneNote({ estimate: 10, charged: 12, creditsBefore: 960, creditsAfter: 945 })).toBe("Flow báo 12 (ước tính 10) · Flow trừ 15, đã ghi 12");
  });
  it("no note when the numbers agree, the balance is unknown, it rose (daily grant) or Flow never took the job", () => {
    expect(doneNote({ estimate: 10, charged: 10, creditsBefore: 960, creditsAfter: 950 })).toBeNull();
    expect(doneNote({ estimate: 10, charged: 10, creditsBefore: null, creditsAfter: 950 })).toBeNull();
    expect(doneNote({ estimate: 4, charged: 4, creditsBefore: 900, creditsAfter: 946 })).toBeNull();
    expect(doneNote({ estimate: 10, charged: null, creditsBefore: 960, creditsAfter: 960 })).toBeNull();
  });
});

describe("AC-PRJ-06: \"Mở trong Flow\" opens the exact place of a result", () => {
  it("a video opens in its edit view, an extended video in its scene, an item without id in its project", () => {
    expect(flowItemUrl({ projectId: PID, outputs: [{ mediaId: MEDIA, itemId: ITEM }] }, 0)).toBe(`https://flow.google.com/project/${PID}/edit/${ITEM}`);
    expect(flowItemUrl({ projectId: PID, outputs: [{ mediaId: MEDIA, itemId: ITEM }], sceneId: JOB }, 0)).toBe(`https://flow.google.com/project/${PID}/scene/${JOB}`);
    expect(flowItemUrl({ projectId: PID, outputs: [{ mediaId: MEDIA, itemId: null }] }, 0)).toBe(`https://flow.google.com/project/${PID}`);
  });
});

describe("character sync jobs (AC-CHR-08)", () => {
  it("one 0-credit job per picked profile, pinned to it, building the characters only", async () => {
    const { planSync, estimateCredits, kindOf, planBatch, SYNC_PROMPT } = await import("./flow");
    const plan = planSync(["c1", "c2", "c1"], ["p1", "p2", "p3", "p2"]);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.jobs.map((j) => [j.profileId, j.pool, j.pinned])).toEqual([
      ["p1", ["p1"], true],
      ["p2", ["p2"], true],
      ["p3", ["p3"], true],
    ]);
    expect(plan.jobs[0]!.spec).toEqual({ mode: "character_sync", prompt: SYNC_PROMPT, model: "nano-banana-2.1", aspect: "16:9", count: 1, characters: ["c1", "c2"] });
    expect(estimateCredits(plan.jobs[0]!.spec)).toBe(0);
    expect(kindOf("character_sync")).toBe("image");
    expect(planSync(["c1"], [])).toMatchObject({ ok: false, error: "Chọn ít nhất 1 hồ sơ" });
    expect(planSync([], ["p1"])).toMatchObject({ ok: false, error: "Chọn 1–20 nhân vật để đồng bộ" });
    expect(planBatch({ base: plan.jobs[0]!.spec, prompts: ["x"], profileIds: ["p1"], distribute: "spread" })).toMatchObject({ ok: false, field: "mode" });
  });
});

describe("extension file Flow hands back", () => {
  it("the whole extended video is kept as is; only an added clip is joined to the original", () => {
    expect(extensionIsWhole(12.03, 8, 4)).toBe(true); // Veo 8 s + 4 s, seen live 29/12/2026
    expect(extensionIsWhole(7.04, 3, 4)).toBe(true); // Omni 3 s + 4 s, seen live 29/12/2026
    expect(extensionIsWhole(4.02, 8, 4)).toBe(false);
    expect(extensionIsWhole(10, 3, 10)).toBe(false);
    expect(extensionIsWhole(13, 3, 10)).toBe(true);
  });
});
