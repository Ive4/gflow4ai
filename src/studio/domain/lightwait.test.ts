import { describe, expect, it } from "vitest";
import type { FlowModelId, OutputCount } from "./flow";
import { isLightQualified, lightEligible, lightScopeText, pollDelayMs, readVerdict, retryAfterMs, TRACK, type ReadFacts } from "./lightwait";

const VIDEO_MODELS: FlowModelId[] = ["omni-1.1-flash", "veo-3.1-lite", "veo-3.1-fast"];
const COUNTS: OutputCount[] = [1, 2, 3, 4];

const refs = (ids: string[]) => ({ projectId: "p", outputs: ids.map((mediaId) => ({ mediaId, itemId: "i" })) });
const facts = (over: Partial<ReadFacts> = {}): ReadFacts => ({ code: 200, html: false, publicError: null, rpcError: false, media: ["running"], ...over });

describe("AC-DHT-01/14 which accepted jobs may leave the full Flow tab", () => {
  it("only accepted video jobs whose result is Flow's media (an extend's new clip too; its scene export reopens Flow)", () => {
    for (const m of ["video_text", "video_frames", "video_ingredients", "video_edit", "video_extend"] as const) expect(lightEligible(m, refs(["a"]), new Set())).toBe(true);
    for (const m of ["image", "video_upscale", "character_sync"] as const) expect(lightEligible(m, refs(["a"]), new Set())).toBe(false);
  });
  it("never before Flow accepted it or without media ids", () => {
    expect(lightEligible("video_text", null, new Set())).toBe(false);
    expect(lightEligible("video_text", refs([]), new Set())).toBe(false);
    expect(lightEligible("video_text", refs(["a", ""]), new Set())).toBe(false);
  });
  it("not when everything is already saved", () => {
    expect(lightEligible("video_text", refs(["a", "b"]), new Set(["a", "b"]))).toBe(false);
    expect(lightEligible("video_text", refs(["a", "b"]), new Set(["a"]))).toBe(true);
  });
});

describe("AC-DHT-07 poll pacing", () => {
  it("10 s, 20 s, 30 s then 60 s, each within ±10 %", () => {
    expect([0, 1, 2, 3, 9].map((n) => pollDelayMs(n, () => 0.5))).toEqual([10_000, 20_000, 30_000, 60_000, 60_000]);
    expect(pollDelayMs(0, () => 0)).toBe(9_000);
    expect(pollDelayMs(3, () => 0.999999)).toBe(66_000);
  });
  it("two network retries, 5 s then 15 s; reads time out after 20 s", () => {
    expect(TRACK.retryMs).toEqual([5_000, 15_000]);
    expect(TRACK.requestTimeoutMs).toBe(20_000);
  });
});

describe("AC-DHT-10 Retry-After", () => {
  const now = Date.parse("2026-11-04T05:00:00Z");
  it("seconds and HTTP dates are honoured within 1 s … 5 min", () => {
    expect(retryAfterMs("30", now)).toBe(30_000);
    expect(retryAfterMs("0", now)).toBe(1_000);
    expect(retryAfterMs("9999", now)).toBe(300_000);
    expect(retryAfterMs("Wed, 04 Nov 2026 05:02:00 GMT", now)).toBe(120_000);
  });
  it("missing or unreadable → 60 s", () => {
    expect(retryAfterMs(null, now)).toBe(60_000);
    expect(retryAfterMs("soon", now)).toBe(60_000);
  });
});

describe("AC-DHT-03/08 read verdicts", () => {
  it("401/403, a sign-in page or unusual activity leave the light path at once", () => {
    expect(readVerdict(facts({ code: 401 }))).toBe("auth");
    expect(readVerdict(facts({ code: 403 }))).toBe("auth");
    expect(readVerdict(facts({ html: true }))).toBe("auth");
    expect(readVerdict(facts({ publicError: "PUBLIC_ERROR_UNUSUAL_ACTIVITY" }))).toBe("auth");
  });
  it("a 200 is not enough: an RPC error, another error code or a missing media is unknown", () => {
    expect(readVerdict(facts({ rpcError: true }))).toBe("unknown");
    expect(readVerdict(facts({ publicError: "PUBLIC_ERROR_SOMETHING" }))).toBe("unknown");
    expect(readVerdict(facts({ media: ["done", "missing"] }))).toBe("unknown");
    expect(readVerdict(facts({ media: [] }))).toBe("unknown");
    expect(readVerdict(facts({ code: 302 }))).toBe("unknown");
  });
  it("network/5xx retry, 429 waits", () => {
    expect(readVerdict(facts({ code: 0 }))).toBe("retry");
    expect(readVerdict(facts({ code: 503 }))).toBe("retry");
    expect(readVerdict(facts({ code: 429 }))).toBe("rate");
  });
  it("done only when no output is still being made; a failure only when Flow made none (AC-DHT-21)", () => {
    expect(readVerdict(facts({ media: ["done", "running"] }))).toBe("running");
    expect(readVerdict(facts({ media: ["done", "done"] }))).toBe("done");
    expect(readVerdict(facts({ media: ["done", "failed"] }))).toBe("done");
    expect(readVerdict(facts({ media: ["running", "failed"] }))).toBe("running");
    expect(readVerdict(facts({ media: ["failed", "failed"] }))).toBe("failed");
    expect(readVerdict(facts({ media: ["failed"] }))).toBe("failed");
    // A take the answer does not mention is never guessed as dropped here: Flow's page decides.
    expect(readVerdict(facts({ media: ["done", "missing"] }))).toBe("unknown");
  });
});

describe("live-qualified scope (spec §6: unqualified kinds keep the full Flow tab)", () => {
  it("text→video: Omni, Veo Lite and Veo Fast ×1–4, Veo Quality ×1 (live 04/11/2026)", () => {
    for (const count of COUNTS) {
      for (const model of VIDEO_MODELS) expect(isLightQualified({ mode: "video_text", model, count })).toBe(true);
    }
    expect(isLightQualified({ mode: "video_text", model: "veo-3.1-quality", count: 1 })).toBe(true);
  });
  it("frames (Omni ×1–2, Lite/Fast ×1), ingredients ×1, Omni edit of a Flow clip, Lite extend (live 04/11/2026)", () => {
    for (const model of VIDEO_MODELS) {
      expect(isLightQualified({ mode: "video_frames", model, count: 1 })).toBe(true);
      expect(isLightQualified({ mode: "video_ingredients", model, count: 1 })).toBe(true);
    }
    expect(isLightQualified({ mode: "video_frames", model: "omni-1.1-flash", count: 2 })).toBe(true);
    expect(isLightQualified({ mode: "video_edit", model: "omni-1.1-flash", count: 1 })).toBe(true);
    expect(isLightQualified({ mode: "video_extend", model: "veo-3.1-lite", count: 1 })).toBe(true);
  });
  it("counts, models and kinds not run live stay in Chrome", () => {
    expect(isLightQualified({ mode: "video_text", model: "veo-3.1-quality", count: 2 })).toBe(false);
    expect(isLightQualified({ mode: "video_frames", model: "veo-3.1-quality", count: 1 })).toBe(false);
    expect(isLightQualified({ mode: "video_frames", model: "omni-1.1-flash", count: 3 })).toBe(false);
    expect(isLightQualified({ mode: "video_frames", model: "veo-3.1-lite", count: 2 })).toBe(false);
    expect(isLightQualified({ mode: "video_ingredients", model: "veo-3.1-quality", count: 1 })).toBe(false);
    expect(isLightQualified({ mode: "video_extend", model: "veo-3.1-fast", count: 1 })).toBe(false);
    expect(isLightQualified({ mode: "image", model: "omni-1.1-flash", count: 1 })).toBe(false);
    // An uploaded video's edit (live 04/11/2026: Flow's status answer lacked the status field) stays in Flow's page.
    expect(isLightQualified({ mode: "video_edit", model: "omni-1.1-flash", count: 1, editVideo: "a".repeat(32) })).toBe(false);
  });
});

describe("light wait scope text", () => {
  it("names exactly the qualified kinds, models and counts", () => {
    expect(lightScopeText()).toBe(
      "Hiện áp dụng cho video từ câu lệnh Omni, Veo Lite, Veo Fast (1–4 bản), Veo Quality (1 bản); khung đầu/cuối Omni (1–2 bản), Veo Lite, Veo Fast (1 bản); thành phần Omni, Veo Lite, Veo Fast (1 bản); sửa video Flow đã làm Omni (1 bản); kéo dài video Veo Lite (1 bản). Việc khác vẫn giữ Flow mở cho chắc.",
    );
  });
});
