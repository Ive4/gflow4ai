import { describe, expect, it } from "vitest";
import { estimateCredits, validateSpec, planEdit, planExtend, planUpscale, type Duration, type JobSpec } from "./flow";
import { parsePrefs, specChips } from "./composer";
import { isLightQualified } from "./lightwait";

const spec = (durationSec: Duration, resolution: "360p" | "720p" = "360p"): JobSpec => ({ mode: "video_text", model: "omni-1.2-flash", prompt: "Vietnamese adult vlogger", aspect: "16:9", count: 1, durationSec, resolution });
describe("Omni 1.2 verified rules", () => {
  it("accepts the requested 15 seconds without shortening", () => {
    expect(validateSpec(spec(15))).toMatchObject({ ok: true, value: { durationSec: 15, model: "omni-1.2-flash" } });
  });
  it("offers 3 seconds but rejects 2, 16, fractions, zero and NaN", () => {
    expect(validateSpec(spec(3)).ok).toBe(true);
    for (const d of [2, 16, 3.5, 0, NaN]) expect(validateSpec(spec(d as Duration)).ok).toBe(false);
  });
  it("prices 15s 360p at 20 credits", () => expect(estimateCredits(spec(15))).toBe(20));
  it("prices 15s 720p at 60 credits", () => expect(estimateCredits(spec(15, "720p"))).toBe(60));
  it("prices 11s at 12/36 rather than extrapolating the lower rate", () => {
    expect(estimateCredits(spec(11))).toBe(12);
    expect(estimateCredits(spec(11, "720p"))).toBe(36);
  });
  it("multiplies x4 price to 240 credits", () => expect(estimateCredits({ ...spec(15, "720p"), count: 4 })).toBe(240));
  it("retains legacy Omni 1.1 10s 720p at 15 credits", () => expect(estimateCredits({ ...spec(10, "720p"), model: "omni-1.1-flash" })).toBe(15));
  it("round trips a saved 15-second choice", () => {
    const prefs = parsePrefs(JSON.stringify({ videoModel: "omni-1.2-flash", durationSec: 15 }));
    expect(prefs.durationSec).toBe(15);
    expect(specChips(spec(15))).toContain("15 giây");
  });
  it("does not inherit light-wait qualification", () => expect(isLightQualified(spec(15))).toBe(false));
  const job = { id: "test", status: "done" as const, spec: spec(3), flow: { projectId: "12345678-1234-1234-1234-123456789012", outputs: [{ mediaId: "22345678-1234-1234-1234-123456789012", itemId: "32345678-1234-1234-1234-123456789012" }] } };
  it("charges 5 for qualified 720p upscale, never zero", () => {
    const p = planUpscale(job, { index: 0, kind: "video" });
    expect(p.ok).toBe(true); if (p.ok) expect(estimateCredits(p.spec)).toBe(5);
  });
  it("retains Omni 1.2 for editing instead of silently reverting to 1.1", () => {
    const p = planEdit(job, { index: 0, kind: "video" }, "Change shirt");
    expect(p).toMatchObject({ ok: true, spec: { model: "omni-1.2-flash", durationSec: 3 } });
  });
  it("offers a qualified four-second extension on the source profile", () => {
    const p = planExtend(job, { index: 0, kind: "video" }, "Walk forward");
    expect(p).toMatchObject({ ok: true, spec: { model: "omni-1.2-flash", durationSec: 4 } });
    if (p.ok) expect(estimateCredits(p.spec)).toBe(4);
  });
});