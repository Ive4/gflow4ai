import { describe, expect, it } from "vitest";
import { acceptCleaned, acceptCleanedImage, cleanBitrateMbps, logoFailure, logoPreference, shouldCleanLogo, LOGO_MAX_BYTES } from "./logo";

describe("logo removal rules", () => {
  it("defaults logo removal on for an unset preference", () => {
    expect(logoPreference(undefined)).toBe(true);
  });
  it("preserves an explicit opt-out", () => {
    expect(logoPreference(false)).toBe(false);
  });
  it("cleans videos only when the setting is on", () => {
    expect(shouldCleanLogo({ enabled: true, kind: "video", bytes: 2_700_000 })).toBe(true);
    expect(shouldCleanLogo({ enabled: false, kind: "video", bytes: 2_700_000 })).toBe(false);
    expect(shouldCleanLogo({ enabled: true, kind: "video", bytes: LOGO_MAX_BYTES + 1 })).toBe(false);
  });
  it("allows image logo detection and manual processing", () => {
    expect(shouldCleanLogo({ enabled: true, kind: "image", bytes: 150_000 })).toBe(true);
  });
  it("rejects an image whose dimensions changed", () => {
    expect(acceptCleanedImage({ source: { width: 1024, height: 768 }, cleaned: { width: 1024, height: 768 }, cleanedBytes: 1000 }).ok).toBe(true);
    expect(acceptCleanedImage({ source: { width: 1024, height: 768 }, cleaned: { width: 512, height: 768 }, cleanedBytes: 1000 }).ok).toBe(false);
    expect(acceptCleanedImage({ source: { width: 1024, height: 768 }, cleaned: null, cleanedBytes: 1000 }).ok).toBe(false);
  });

  it("never encodes below the source bitrate, within 8–40 Mbps", () => {
    // Live sample: 2,734,490 bytes over 4.032 s ≈ 5.4 Mbps → 8.1 Mbps.
    expect(cleanBitrateMbps({ bytes: 2_734_490, durationMs: 4032 })).toBe(8.1);
    expect(cleanBitrateMbps({ bytes: 1_000_000, durationMs: 4000 })).toBe(8);
    expect(cleanBitrateMbps({ bytes: 100_000_000, durationMs: 8000 })).toBe(40);
    expect(cleanBitrateMbps({ bytes: 1_000_000, durationMs: null })).toBe(8);
  });

  it("keeps the original unless the cleaned file has the same length and a sane size", () => {
    expect(acceptCleaned({ sourceMs: 4032, cleanedMs: 4032, cleanedBytes: 4_000_000, sourceBytes: 2_700_000 })).toEqual({ ok: true });
    expect(acceptCleaned({ sourceMs: 4032, cleanedMs: 3500, cleanedBytes: 4_000_000, sourceBytes: 2_700_000 }).ok).toBe(false);
    expect(acceptCleaned({ sourceMs: 4032, cleanedMs: null, cleanedBytes: 4_000_000, sourceBytes: 2_700_000 }).ok).toBe(false);
    expect(acceptCleaned({ sourceMs: 4032, cleanedMs: 4032, cleanedBytes: 100_000, sourceBytes: 2_700_000 }).ok).toBe(false);
  });

  it("reads a low-confidence detection as no logo, anything else as a failure", () => {
    expect(logoFailure("视频水印检测置信度偏低，已停止导出。").state).toBe("none");
    expect(logoFailure("当前浏览器不支持 WebCodecs H.264/AVC 编码").state).toBe("failed");
    expect(logoFailure("boom").state).toBe("failed");
  });
});
