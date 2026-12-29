import { describe, expect, it } from "vitest";
import { JobBody } from "../src/main/api/schemas";

describe("Omni 1.2 agent transport", () => {
  it("accepts 15-second generation", () => {
    expect(JobBody.parse({ mode: "video_text", model: "omni-1.2-flash", prompt: "adult vlogger", durationSec: 15 }).durationSec).toBe(15);
  });
  it("rejects a fractional duration before entering the queue", () => {
    expect(JobBody.safeParse({ mode: "video_text", model: "omni-1.2-flash", prompt: "adult vlogger", durationSec: 14.5 }).success).toBe(false);
  });
});