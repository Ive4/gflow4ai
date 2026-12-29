import { describe, expect, it } from "vitest";
import { compareVersions, parseUpdateManifest, shouldOfferUpdate } from "./update";

const ok = { version: "0.5.11", date: "2026-11-12", page: "https://gflow4ai.andrewbabo.com/download", setup: { url: "https://cdn.example/x.exe", sha256: "a".repeat(64), bytes: 10 } };

describe("update notice", () => {
  it("compares numerically, not as text", () => {
    expect(compareVersions("0.5.10", "0.5.9")).toBeGreaterThan(0);
    expect(compareVersions("0.5.10", "0.5.10")).toBe(0);
    expect(compareVersions("beta", "0.5.10")).toBeNull();
  });
  it("offers only a strictly newer version", () => {
    const info = parseUpdateManifest(ok);
    expect(shouldOfferUpdate("0.5.10", info, null)).toBe(true);
    expect(shouldOfferUpdate("0.5.11", info, null)).toBe(false);
    expect(shouldOfferUpdate("0.6.0", info, null)).toBe(false);
  });
  it("respects 'later' for that version only", () => {
    const info = parseUpdateManifest(ok);
    expect(shouldOfferUpdate("0.5.10", info, "0.5.11")).toBe(false);
    expect(shouldOfferUpdate("0.5.10", info, "0.5.10")).toBe(true);
  });
  it("ignores manifests pointing off our website or with a bad hash", () => {
    expect(parseUpdateManifest({ ...ok, page: "https://evil.example/download" })).toBeNull();
    expect(parseUpdateManifest({ ...ok, page: "http://gflow4ai.andrewbabo.com/download" })).toBeNull();
    expect(parseUpdateManifest({ ...ok, setup: { ...ok.setup, sha256: "xyz" } })).toBeNull();
  });
});
