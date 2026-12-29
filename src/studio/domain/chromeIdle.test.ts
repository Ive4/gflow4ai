import { describe, expect, it } from "vitest";
import { chromeCloseReason } from "./chromeIdle";

const at = (sec: number) => 1_000_000 + sec * 1000;
const base = { idleSince: at(0), worked: true, holdSec: 15, idleMin: 10 };

describe("AC-RES-02: Chrome closes 15 seconds after its last job", () => {
  it("stays open during the hold, closes once it has passed", () => {
    expect(chromeCloseReason({ ...base, now: at(14) })).toBeNull();
    expect(chromeCloseReason({ ...base, now: at(15) })).toBe("work_done");
  });
  it("a busy profile (job running or due, someone watching, window brought out) is never closed", () => {
    expect(chromeCloseReason({ ...base, idleSince: null, now: at(9999) })).toBeNull();
  });
  it("'keep open' (0) leaves it to the idle rule", () => {
    expect(chromeCloseReason({ ...base, holdSec: 0, now: at(120) })).toBeNull();
    expect(chromeCloseReason({ ...base, holdSec: 0, now: at(600) })).toBe("idle");
  });
});

describe("AC-RES-03: a Chrome opened by hand and left unused closes after 10 minutes", () => {
  it("is not closed by the 15-second hold, only after 10 idle minutes", () => {
    expect(chromeCloseReason({ ...base, worked: false, now: at(599) })).toBeNull();
    expect(chromeCloseReason({ ...base, worked: false, now: at(600) })).toBe("idle");
  });
  it("'never' (0) keeps it open", () => {
    expect(chromeCloseReason({ ...base, worked: false, idleMin: 0, now: at(99999) })).toBeNull();
    expect(chromeCloseReason({ ...base, holdSec: 0, idleMin: 0, now: at(99999) })).toBeNull();
  });
});
