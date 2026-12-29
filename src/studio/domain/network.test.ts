import { describe, expect, it } from "vitest";
import type { ProxyCheck } from "../api";
import { chromeUiLocale, clockMismatch, countryDrift, DEFAULT_NETWORK_PREFS, describeIdentity, languagesForTag, resolveNetwork, resolvePlainNetwork, sanitizeNetworkPrefs, validateNetworkPrefs, type NetworkPrefs } from "./network";

const us: ProxyCheck = { ok: true, checkedAt: 1, ip: "203.0.113.7", countryCode: "US", country: "Hoa Kỳ", city: "San Jose", timezone: "America/Los_Angeles" };
const prefs = (tz: NetworkPrefs["timezone"], lang: NetworkPrefs["language"]): NetworkPrefs => ({ timezone: tz, language: lang });

describe("resolveNetwork — time zone and languages follow the proxy", () => {
  it("a US proxy in Los Angeles gives Los Angeles time and US English", () => {
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: us })).toEqual({ ok: true, value: { timezone: "America/Los_Angeles", languages: ["en-US", "en"] } });
  });

  it("a Japanese proxy gives Tokyo time and Japanese", () => {
    const jp: ProxyCheck = { ok: true, checkedAt: 1, countryCode: "JP", timezone: "Asia/Tokyo" };
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: jp })).toEqual({ ok: true, value: { timezone: "Asia/Tokyo", languages: ["ja-JP", "ja"] } });
  });

  it("uses the country's only zone when the IP service returned none", () => {
    const vn: ProxyCheck = { ok: true, checkedAt: 1, countryCode: "VN" };
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: vn })).toMatchObject({ ok: true, value: { timezone: "Asia/Ho_Chi_Minh" } });
  });

  it("a single-zone country always gets its own zone, not a same-offset neighbour", () => {
    const vn: ProxyCheck = { ok: true, checkedAt: 1, countryCode: "VN", timezone: "Asia/Bangkok" };
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: vn })).toMatchObject({ ok: true, value: { timezone: "Asia/Ho_Chi_Minh", languages: ["vi-VN", "vi"] } });
  });

  it("refuses to open when a multi-zone country gives no zone (fail closed)", () => {
    const noZone: ProxyCheck = { ok: true, checkedAt: 1, countryCode: "US", country: "Hoa Kỳ", timezone: "Not/AZone" };
    const r = resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: noZone });
    expect(r).toMatchObject({ ok: false, field: "timezone" });
  });

  it("refuses when the proxy has not been checked successfully", () => {
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: { ok: false, checkedAt: 1, error: "x" } })).toMatchObject({ ok: false });
  });

  it("an unknown country falls back to US English, never blocks on language", () => {
    const xx: ProxyCheck = { ok: true, checkedAt: 1, countryCode: "ZZ", timezone: "Asia/Dubai" };
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: xx })).toEqual({ ok: true, value: { timezone: "Asia/Dubai", languages: ["en-US", "en"] } });
  });

  it("without a proxy, 'follow proxy' leaves the machine's time and Chrome's languages", () => {
    expect(resolveNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: false, check: null })).toEqual({ ok: true, value: { timezone: null, languages: null } });
  });

  it("fixed choices win over the proxy; 'system' leaves values untouched", () => {
    const p = prefs({ mode: "fixed", value: "America/New_York" }, { mode: "fixed", value: "vi-VN" });
    expect(resolveNetwork(p, { hasProxy: true, check: us })).toEqual({ ok: true, value: { timezone: "America/New_York", languages: ["vi-VN", "vi", "en-US", "en"] } });
    const s = prefs({ mode: "system", value: null }, { mode: "system", value: null });
    expect(resolveNetwork(s, { hasProxy: true, check: us })).toEqual({ ok: true, value: { timezone: null, languages: null } });
  });
});

describe("network prefs validation", () => {
  it("rejects an invalid fixed zone or a missing fixed language", () => {
    expect(validateNetworkPrefs(prefs({ mode: "fixed", value: "Mars/Olympus" }, { mode: "proxy", value: null }))).toHaveProperty("timezone");
    expect(validateNetworkPrefs(prefs({ mode: "proxy", value: null }, { mode: "fixed", value: null }))).toHaveProperty("language");
    expect(validateNetworkPrefs(DEFAULT_NETWORK_PREFS)).toEqual({});
  });

  it("sanitizes stored JSON and drops values of non-fixed modes", () => {
    expect(sanitizeNetworkPrefs(null)).toEqual(DEFAULT_NETWORK_PREFS);
    expect(sanitizeNetworkPrefs({ timezone: { mode: "weird" }, language: { mode: "system", value: "en-US" } })).toEqual(prefs({ mode: "proxy", value: null }, { mode: "system", value: null }));
  });

  it("derives base languages for a tag outside the presets", () => {
    expect(languagesForTag("nl-be")).toEqual(["nl-BE", "nl"]);
    expect(languagesForTag("!!")).toBeNull();
  });

  it("maps web languages to a Chrome display language that exists", () => {
    expect(chromeUiLocale("en-US")).toBe("en-US");
    expect(chromeUiLocale("en-AU")).toBe("en-GB");
    expect(chromeUiLocale("en-CA")).toBe("en-US");
    expect(chromeUiLocale("ja-JP")).toBe("ja");
    expect(chromeUiLocale("vi-VN")).toBe("vi");
    expect(chromeUiLocale("es-MX")).toBe("es-419");
    expect(chromeUiLocale("es-ES")).toBe("es");
    expect(chromeUiLocale("pt-BR")).toBe("pt-BR");
    expect(chromeUiLocale("zh-TW")).toBe("zh-TW");
    expect(chromeUiLocale("nb-NO")).toBe("nb");
    expect(chromeUiLocale("xx-YY")).toBeNull();
    expect(chromeUiLocale(null)).toBeNull();
  });

  it("describes the identity in Vietnamese", () => {
    const winter = Date.UTC(2026, 0, 15);
    expect(describeIdentity({ timezone: "America/Los_Angeles", languages: ["en-US", "en"] }, winter)).toBe("Giờ Los Angeles (UTC−8) · Tiếng Anh (Mỹ)");
    expect(describeIdentity({ timezone: null, languages: null })).toBe("Giờ của máy · ngôn ngữ của Chrome");
  });
});

describe("plain Chrome (sign-in without a control connection)", () => {
  const JAN = Date.UTC(2026, 0, 15);

  it("keeps the proxy country's languages but uses the machine's clock and reports the wanted zone", () => {
    const r = resolvePlainNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: us }, "Asia/Saigon");
    expect(r).toEqual({ ok: true, value: { timezone: "Asia/Saigon", languages: ["en-US", "en"], machineClock: true, wantedTimezone: "America/Los_Angeles" } });
  });

  it("does not block a plain launch when the proxy's zone is unknown (the clock is not changed there)", () => {
    const noZone: ProxyCheck = { ok: true, checkedAt: 1, ip: "203.0.113.8", countryCode: "US", country: "Hoa Kỳ" };
    const r = resolvePlainNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: noZone }, "Asia/Saigon");
    expect(r.ok && r.value).toEqual({ timezone: "Asia/Saigon", languages: ["en-US", "en"], machineClock: true });
  });

  it("still fails closed when the languages cannot be decided (no proxy check)", () => {
    const r = resolvePlainNetwork(DEFAULT_NETWORK_PREFS, { hasProxy: true, check: null }, "Asia/Saigon");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe("language");
  });

  it("reports no wanted zone when the profile follows the machine", () => {
    const r = resolvePlainNetwork(prefs({ mode: "system", value: null }, { mode: "fixed", value: "ja-JP" }), { hasProxy: false, check: null }, "Asia/Saigon");
    expect(r.ok && r.value).toEqual({ timezone: "Asia/Saigon", languages: ["ja-JP", "ja"], machineClock: true });
  });

  it("flags a US proxy on a UTC+7 machine, but not a same-offset neighbour", () => {
    expect(clockMismatch({ timezone: "Asia/Saigon", machineClock: true, wantedTimezone: "America/Los_Angeles" }, JAN)).toEqual({ machine: "UTC+7", wanted: "UTC−8" });
    expect(clockMismatch({ timezone: "Asia/Saigon", machineClock: true, wantedTimezone: "Asia/Bangkok" }, JAN)).toBeNull();
    expect(clockMismatch({ timezone: "America/Los_Angeles" }, JAN)).toBeNull();
  });

  it("describes the machine's clock as such", () => {
    expect(describeIdentity({ timezone: "Asia/Saigon", languages: ["en-US"], machineClock: true }, JAN)).toMatch(/^Giờ của máy \(UTC\+7\) · /);
  });
});

describe("countryDrift — warn when a rotating proxy lands in another country", () => {
  it("flags a check whose country differs from the one Chrome was opened with", () => {
    const drift = countryDrift({ countryCode: "US" }, { ok: true, checkedAt: 1, countryCode: "DE", country: "Đức" });
    expect(drift).toEqual({ from: "US", to: "DE", toName: "Đức" });
  });

  it("stays quiet for the same country, a failed check, or missing data", () => {
    expect(countryDrift({ countryCode: "US" }, { ok: true, checkedAt: 1, countryCode: "US" })).toBeNull();
    expect(countryDrift({ countryCode: "US" }, { ok: false, checkedAt: 1, error: "x" })).toBeNull();
    expect(countryDrift({ countryCode: "US" }, { ok: true, checkedAt: 1 })).toBeNull();
    expect(countryDrift(null, { ok: true, checkedAt: 1, countryCode: "DE" })).toBeNull();
    expect(countryDrift({ countryCode: "us" }, { ok: true, checkedAt: 1, countryCode: "Us" })).toBeNull();
  });
});
