import { describe, expect, it } from "vitest";
import { assessIdentity, maskIp, parseIdentityProbe, webrtcLeaks, type IdentityProbe } from "./identity";

const AT = Date.UTC(2026, 10, 3, 6, 0);
const exit = { ok: true, checkedAt: AT, ip: "203.0.113.7", countryCode: "US", country: "Mỹ" };
const applied = { at: AT, timezone: "America/Los_Angeles", languages: ["en-US", "en"], countryCode: "US" };
const good: IdentityProbe = { ip: "203.0.113.7", countryCode: "US", timezone: "America/Los_Angeles", expectedTimezone: "America/Los_Angeles", languages: ["en-US", "en"], candidates: [] };
const row = (r: ReturnType<typeof assessIdentity>, k: string) => r.rows.find((x) => x.key === k)!;

describe("identity check (Kiểm danh tính)", () => {
  it("all green when the page sees the proxy's IP, country, zone and language and WebRTC shows nothing", () => {
    const r = assessIdentity("p", { proxied: true, exit, applied }, good, AT);
    expect(r.overall).toBe("ok");
    expect(r.rows.map((x) => x.status)).toEqual(["ok", "ok", "ok", "ok", "ok"]);
  });

  it("fails when websites see another IP in another country than the proxy", () => {
    const r = assessIdentity("p", { proxied: true, exit, applied }, { ...good, ip: "198.51.100.9", countryCode: "VN" }, AT);
    expect(row(r, "ip").status).toBe("fail");
    expect(row(r, "country").status).toBe("fail");
    expect(r.overall).toBe("fail");
  });

  it("only warns for a rotating proxy: another IP, same country", () => {
    const r = assessIdentity("p", { proxied: true, exit, applied }, { ...good, ip: "203.0.113.99" }, AT);
    expect(row(r, "ip").status).toBe("warn");
    expect(r.overall).toBe("warn");
  });

  it("fails the IP row when the proxy check itself failed", () => {
    const r = assessIdentity("p", { proxied: true, exit: { ok: false, checkedAt: AT, error: "Proxy không phản hồi kịp" }, applied }, good, AT);
    expect(row(r, "ip").status).toBe("fail");
    expect(row(r, "ip").note).toContain("Proxy không phản hồi kịp");
  });

  it("compares the zone in the page's own ICU spelling (Asia/Ho_Chi_Minh is Asia/Saigon in Chrome)", () => {
    const vn = { ...applied, timezone: "Asia/Ho_Chi_Minh", languages: ["vi-VN", "vi"], countryCode: "VN" };
    const page = { ...good, countryCode: "VN", timezone: "Asia/Saigon", expectedTimezone: "Asia/Saigon", languages: ["vi-VN", "vi"] };
    const r = assessIdentity("p", { proxied: true, exit: { ...exit, countryCode: "VN" }, applied: vn }, page, AT);
    expect(row(r, "timezone").status).toBe("ok");
    expect(assessIdentity("p", { proxied: true, exit: { ...exit, countryCode: "VN" }, applied: vn }, { ...page, timezone: "Asia/Bangkok" }, AT).rows.find((x) => x.key === "timezone")!.status).toBe("fail");
  });

  it("fails a language that does not follow the profile", () => {
    expect(row(assessIdentity("p", { proxied: true, exit, applied }, { ...good, languages: ["vi-VN"] }, AT), "language").status).toBe("fail");
  });

  it("machine clock / Chrome language / no proxy are reported as information, never as failures", () => {
    const r = assessIdentity("p", { proxied: false, exit: null, applied: { at: AT, timezone: null, languages: null } }, { ...good, candidates: ["candidate:1 1 udp 1 192.168.1.4 5000 typ host"] }, AT);
    expect(r.rows.map((x) => x.status)).toEqual(["info", "info", "info", "info", "info"]);
    expect(r.overall).toBe("ok");
  });

  it("WebRTC: reflexive and literal host addresses leak, mDNS names and the proxy's own IP do not", () => {
    const c = [
      "candidate:1 1 udp 2122260223 4f1c2a10-0d3e-4c1b-9f55-1a2b3c4d5e6f.local 54321 typ host generation 0",
      "candidate:2 1 udp 1686052607 198.51.100.20 54321 typ srflx raddr 0.0.0.0 rport 0",
      "candidate:3 1 udp 2122260223 10.0.0.5 54000 typ host",
      "candidate:4 1 udp 1686052607 203.0.113.7 54321 typ srflx raddr 0.0.0.0 rport 0",
    ];
    expect(webrtcLeaks(c, "203.0.113.7")).toEqual(["198.51.100.20", "10.0.0.5"]);
    const r = assessIdentity("p", { proxied: true, exit, applied }, { ...good, candidates: c }, AT);
    expect(row(r, "webrtc").status).toBe("fail");
    expect(row(r, "webrtc").value).not.toContain("198.51.100.20");
  });

  it("never prints a full IP", () => {
    expect(maskIp("203.0.113.7")).toBe("203.0.113.***");
    expect(maskIp("2001:db8:85a3::8a2e:370:7334")).toBe("2001:db8:85a3:…");
  });

  it("parses the probe page: JSON inside Chrome's viewer text, and a non-answer", () => {
    const parse = (t: string) => {
      const o = JSON.parse(t) as { ip?: string; country_code?: string };
      return o.ip ? { ip: o.ip, countryCode: o.country_code } : null;
    };
    const raw = JSON.stringify({ text: 'Pretty-print\n{"ip":"203.0.113.7","country_code":"US"}', timezone: "UTC", expected: null, languages: ["en"], candidates: [] });
    expect(parseIdentityProbe(raw, parse)).toMatchObject({ ip: "203.0.113.7", countryCode: "US", timezone: "UTC", candidates: [] });
    expect(parseIdentityProbe(JSON.stringify({ text: "<html>blocked</html>", timezone: "UTC", languages: [], candidates: null }), parse)).toMatchObject({ ip: null, candidates: null });
    expect(parseIdentityProbe("nope", parse)).toBeNull();
  });
});
