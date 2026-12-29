import { describe, expect, it } from "vitest";
import { canDelete, canStart, canStop, canTransition, chromeChip, classifySession, isControllable, needsSignIn, profileSummary, PROFILE_NAME_MAX, signInMode, validateProfile } from "./profile";

describe("validateProfile (AC-PRF-01)", () => {
  it("rejects an empty or whitespace-only name", () => {
    const r = validateProfile({ name: "   ", avatar: 0 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.name).toBeTruthy();
  });

  it("accepts exactly 60 characters and rejects 61", () => {
    expect(validateProfile({ name: "a".repeat(PROFILE_NAME_MAX), avatar: 0 }).ok).toBe(true);
    expect(validateProfile({ name: "a".repeat(PROFILE_NAME_MAX + 1), avatar: 0 }).ok).toBe(false);
  });

  it("counts Vietnamese characters, not UTF-16 units, and collapses spaces", () => {
    const r = validateProfile({ name: "  Sương   Mai ", avatar: 3 });
    expect(r.ok && r.value.name).toBe("Sương Mai");
  });

  it("rejects a duplicate name case-insensitively", () => {
    const r = validateProfile({ name: "mây", avatar: 1 }, ["Mây"]);
    expect(r.ok).toBe(false);
  });

  it("rejects an avatar outside the 8 provided", () => {
    expect(validateProfile({ name: "A", avatar: 8 }).ok).toBe(false);
    expect(validateProfile({ name: "A", avatar: -1 }).ok).toBe(false);
  });
});

describe("Chrome state rules (AC-PRF-06)", () => {
  it("a running or starting profile cannot be deleted", () => {
    expect(canDelete("running")).toBe(false);
    expect(canDelete("starting")).toBe(false);
    expect(canDelete("stopping")).toBe(false);
    expect(canDelete("stopped")).toBe(true);
    expect(canDelete("error")).toBe(true);
  });

  it("start/stop availability", () => {
    expect(canStart("stopped")).toBe(true);
    expect(canStart("running")).toBe(false);
    expect(canStop("running")).toBe(true);
    expect(canStop("stopped")).toBe(false);
  });

  it("manual window close moves running → stopped (AC-PRF-07)", () => {
    expect(canTransition("running", "stopped")).toBe(true);
    expect(canTransition("stopped", "running")).toBe(false);
  });
});

describe("classifySession (AC-PRF-08)", () => {
  it("SID on .google.com means signed in (likely)", () => {
    expect(classifySession([{ name: "SID", domain: ".google.com" }])).toBe("signed_in");
    expect(classifySession([{ name: "__Secure-1PSID", domain: "accounts.google.com" }])).toBe("signed_in");
  });

  it("no session cookie means signed out", () => {
    expect(classifySession([{ name: "NID", domain: ".google.com" }])).toBe("signed_out");
    expect(classifySession([])).toBe("signed_out");
  });

  it("SID on a look-alike domain does not count", () => {
    expect(classifySession([{ name: "SID", domain: ".notgoogle.com" }])).toBe("signed_out");
  });

  it("unreadable cookies mean unknown", () => {
    expect(classifySession(null)).toBe("unknown");
  });
});

describe("plain Chrome for Google sign-in", () => {
  it("opens sign-in in a plain Chrome when the setting is on, the controlled one when off", () => {
    expect(signInMode({ signInPlain: true })).toBe("plain");
    expect(signInMode({ signInPlain: false })).toBe("control");
  });

  it("keeps sign-in as the main action until the profile looks signed in", () => {
    expect(needsSignIn({ session: { state: "unknown", checkedAt: null } })).toBe(true);
    expect(needsSignIn({ session: { state: "signed_out", checkedAt: 1 } })).toBe(true);
    expect(needsSignIn({ session: { state: "signed_in", checkedAt: 1 } })).toBe(false);
  });

  it("never offers app-side control (tabs, URLs, live screen) for a plain Chrome", () => {
    const chrome = (mode: "plain" | "control") => ({ chrome: { state: "running" as const, mode, startedAt: 1, error: null, tabs: [], parked: false } });
    expect(isControllable(chrome("plain"))).toBe(false);
    expect(isControllable(chrome("control"))).toBe(true);
    expect(chromeChip("running", "plain").label).toBe("Chrome thường đang mở");
    expect(profileSummary({ ...chrome("plain"), session: { state: "signed_out", checkedAt: 1 }, proxy: null }).label).toBe("Đang đăng nhập");
    // Chrome closed for the light wait is not "Sẵn sàng": Flow is still making that profile's video.
    expect(profileSummary({ chrome: { state: "stopped", mode: null, startedAt: null, error: null, tabs: [], parked: false, resting: true }, session: { state: "signed_in", checkedAt: 1 }, proxy: null }).label).toBe("Chrome nghỉ · Flow đang làm");
    expect(profileSummary({ chrome: { state: "stopped", mode: null, startedAt: null, error: null, tabs: [], parked: false }, session: { state: "signed_in", checkedAt: 1 }, proxy: null }).label).toBe("Sẵn sàng");
  });
});
