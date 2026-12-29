import { describe, expect, it } from "vitest";
import { behaviorFor, DEFAULT_BEHAVIOR, type BehaviorProfile } from "./behavior";

describe("behaviorFor", () => {
  it("is deterministic: same profile ID always gives the same personality", () => {
    const a = behaviorFor("profile-abc");
    const b = behaviorFor("profile-abc");
    expect(a).toEqual(b);
  });

  it("gives different profiles different personalities", () => {
    const a = behaviorFor("profile-aaa");
    const b = behaviorFor("profile-bbb");
    const c = behaviorFor("profile-ccc");
    // At least some values must differ across profiles
    const allSame = JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(b) === JSON.stringify(c);
    expect(allSame).toBe(false);
  });

  it("typing speed is in a human range (3–16 cps)", () => {
    for (const id of ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]) {
      const b = behaviorFor(id);
      expect(b.typingCps[0]).toBeGreaterThanOrEqual(3);
      expect(b.typingCps[1]).toBeLessThanOrEqual(16);
      expect(b.typingCps[0]).toBeLessThan(b.typingCps[1]);
    }
  });

  it("thinking pause chance is low but non-zero", () => {
    for (const id of ["p1", "p2", "p3", "p4", "p5"]) {
      const b = behaviorFor(id);
      expect(b.thinkingPauseChance).toBeGreaterThan(0);
      expect(b.thinkingPauseChance).toBeLessThan(0.1);
    }
  });

  it("click settle range is reasonable", () => {
    for (const id of ["p1", "p2", "p3"]) {
      const b = behaviorFor(id);
      expect(b.clickSettleMs[0]).toBeGreaterThanOrEqual(200);
      expect(b.clickSettleMs[1]).toBeLessThanOrEqual(1000);
      expect(b.clickSettleMs[0]).toBeLessThan(b.clickSettleMs[1]);
    }
  });

  it("mouse speed is in a sane range", () => {
    for (const id of ["p1", "p2", "p3", "p4", "p5", "p6"]) {
      const b = behaviorFor(id);
      expect(b.mouseSpeed).toBeGreaterThanOrEqual(0.5);
      expect(b.mouseSpeed).toBeLessThanOrEqual(1.5);
    }
  });

  it("default behavior has sane values", () => {
    expect(DEFAULT_BEHAVIOR.typingCps[0]).toBeGreaterThan(0);
    expect(DEFAULT_BEHAVIOR.thinkingPauseChance).toBeGreaterThan(0);
    expect(DEFAULT_BEHAVIOR.clickSettleMs[0]).toBeGreaterThan(0);
  });
});
