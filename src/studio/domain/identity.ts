/**
 * "Kiểm danh tính": what websites see from a profile's Chrome (IP, country, clock, language, WebRTC) compared with
 * what the profile is meant to present (proxy exit, applied time zone / language). Pure rules shared by the
 * desktop main process and the web preview; the probe itself runs in the profile's real Chrome.
 */
import type { ProxyCheck } from "../api";
import type { AppliedNetwork } from "./network";
import { languageLabel, zoneCity, zoneOffset } from "./network";

export type IdentityStatus = "ok" | "warn" | "fail" | "info";
export type IdentityKey = "ip" | "country" | "timezone" | "language" | "webrtc";

export interface IdentityRow {
  key: IdentityKey;
  label: string;
  /** What the page saw. */
  value: string;
  /** What the profile should present, when there is a target. */
  expected?: string | undefined;
  status: IdentityStatus;
  note: string;
}

export interface IdentityReport {
  profileId: string;
  at: number;
  overall: "ok" | "warn" | "fail";
  summary: string;
  rows: IdentityRow[];
}

/** Read inside the profile's Chrome, in a throw-away background tab on an IP-echo page. */
export interface IdentityProbe {
  /** Exit IP the IP-echo page reported (null = the page did not answer). */
  ip: string | null;
  countryCode: string | null;
  /** `Intl` zone of the page, and the profile's applied zone in the page's own ICU spelling (Asia/Ho_Chi_Minh → Asia/Saigon). */
  timezone: string;
  expectedTimezone: string | null;
  languages: string[];
  /** ICE candidates gathered with a public STUN server; null = WebRTC could not be tried. */
  candidates: string[] | null;
}

export interface IdentityExpectation {
  proxied: boolean;
  /** Fresh proxy check through the profile's forwarder (null when the profile has no proxy). */
  exit: ProxyCheck | null;
  applied: AppliedNetwork | null;
}

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f]*:[0-9a-f:.]+$/i;

/**
 * Addresses WebRTC exposes outside the proxy: server-reflexive / peer-reflexive / relay candidates and host
 * candidates with a literal IP (mDNS `*.local` names hide the LAN address). The proxy's own exit IP is not a leak.
 */
export function webrtcLeaks(candidates: string[], exitIp?: string | null): string[] {
  const out = new Set<string>();
  for (const raw of candidates) {
    const parts = raw.replace(/^a=/, "").trim().split(/\s+/);
    const typAt = parts.indexOf("typ");
    if (typAt < 0 || parts.length < 6) continue;
    const address = parts[4] ?? "";
    const type = parts[typAt + 1] ?? "";
    if (exitIp && address === exitIp) continue;
    const literal = IPV4.test(address) || IPV6.test(address);
    if ((type === "srflx" || type === "prflx" || type === "relay") && literal) out.add(address);
    else if (type === "host" && literal) out.add(address);
  }
  return [...out];
}

/** "203.0.113.***" / "2001:db8:…" — enough to tell addresses apart without printing them in full. */
export function maskIp(ip: string): string {
  if (IPV4.test(ip)) return ip.replace(/\.\d{1,3}$/, ".***");
  const head = ip.split(":").slice(0, 3).join(":");
  return `${head}:…`;
}

export function countryName(code: string | null | undefined): string {
  if (!code) return "Không rõ";
  try {
    return new Intl.DisplayNames(["vi"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

function zoneLabel(tz: string, at: number): string {
  const off = zoneOffset(tz, at);
  return `${zoneCity(tz)}${off ? ` (${off})` : ""}`;
}

export function assessIdentity(profileId: string, expect: IdentityExpectation, probe: IdentityProbe, at: number = Date.now()): IdentityReport {
  const rows: IdentityRow[] = [];
  const { proxied, exit, applied } = expect;
  const exitOk = !!exit?.ok && !!exit.ip;

  // IP
  const pageIp = probe.ip ? maskIp(probe.ip) : "Không đọc được";
  if (!proxied) {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, status: "info", note: "Hồ sơ không dùng proxy — đây là IP của máy." });
  } else if (!exitOk) {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, status: "fail", note: `Không kiểm được proxy${exit?.error ? `: ${exit.error}` : ""}.` });
  } else if (!probe.ip) {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, expected: maskIp(exit!.ip!), status: "warn", note: "Trang kiểm IP không trả lời trong Chrome — thử lại sau." });
  } else if (probe.ip === exit!.ip) {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, expected: maskIp(exit!.ip!), status: "ok", note: "Web thấy đúng IP của proxy." });
  } else if (probe.countryCode && exit!.countryCode && probe.countryCode.toUpperCase() === exit!.countryCode.toUpperCase()) {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, expected: maskIp(exit!.ip!), status: "warn", note: "IP khác lần kiểm proxy nhưng cùng nước — proxy xoay IP theo kết nối." });
  } else {
    rows.push({ key: "ip", label: "IP web thấy", value: pageIp, expected: maskIp(exit!.ip!), status: "fail", note: "Web thấy IP khác IP proxy — Chrome có thể không đi qua proxy này." });
  }

  // Country
  const want = applied?.countryCode ?? (exitOk ? exit!.countryCode : undefined);
  if (!proxied) {
    rows.push({ key: "country", label: "Nước", value: countryName(probe.countryCode), status: "info", note: "Theo IP của máy." });
  } else if (!probe.countryCode || !want) {
    rows.push({ key: "country", label: "Nước", value: countryName(probe.countryCode), expected: want ? countryName(want) : undefined, status: "warn", note: "Chưa đủ dữ liệu để so nước." });
  } else if (probe.countryCode.toUpperCase() === want.toUpperCase()) {
    rows.push({ key: "country", label: "Nước", value: countryName(probe.countryCode), expected: countryName(want), status: "ok", note: "Khớp nước lúc mở Chrome." });
  } else {
    rows.push({ key: "country", label: "Nước", value: countryName(probe.countryCode), expected: countryName(want), status: "fail", note: "IP đã sang nước khác so với lúc mở Chrome — giờ/ngôn ngữ đang theo nước cũ. Đóng rồi mở lại Chrome." });
  }

  // Time zone
  const target = probe.expectedTimezone ?? applied?.timezone ?? null;
  if (!applied?.timezone || applied.machineClock) {
    rows.push({ key: "timezone", label: "Múi giờ", value: zoneLabel(probe.timezone, at), status: "info", note: "Hồ sơ để giờ theo máy." });
  } else if (target && probe.timezone === target) {
    rows.push({ key: "timezone", label: "Múi giờ", value: zoneLabel(probe.timezone, at), expected: zoneLabel(applied.timezone, at), status: "ok", note: "Trang thấy đúng giờ của hồ sơ." });
  } else {
    rows.push({ key: "timezone", label: "Múi giờ", value: zoneLabel(probe.timezone, at), expected: zoneLabel(applied.timezone, at), status: "fail", note: "Trang thấy giờ khác giờ hồ sơ — đóng rồi mở lại Chrome." });
  }

  // Language
  const lang = probe.languages[0] ?? "";
  const wantLang = applied?.languages?.[0] ?? null;
  if (!wantLang) {
    rows.push({ key: "language", label: "Ngôn ngữ", value: lang ? languageLabel(lang) : "Không rõ", status: "info", note: "Hồ sơ để ngôn ngữ theo Chrome." });
  } else if (lang.toLowerCase() === wantLang.toLowerCase()) {
    rows.push({ key: "language", label: "Ngôn ngữ", value: languageLabel(lang), expected: languageLabel(wantLang), status: "ok", note: "Trang thấy đúng ngôn ngữ của hồ sơ." });
  } else {
    rows.push({ key: "language", label: "Ngôn ngữ", value: lang ? languageLabel(lang) : "Không rõ", expected: languageLabel(wantLang), status: "fail", note: "Ngôn ngữ trang khác hồ sơ — đóng rồi mở lại Chrome." });
  }

  // WebRTC
  if (probe.candidates === null) {
    rows.push({ key: "webrtc", label: "WebRTC", value: "Không thử được", status: proxied ? "warn" : "info", note: "Trình duyệt không chạy được bài thử WebRTC." });
  } else {
    const leaks = webrtcLeaks(probe.candidates, exitOk ? exit!.ip : probe.ip);
    if (!proxied) rows.push({ key: "webrtc", label: "WebRTC", value: leaks.length ? `${leaks.length} địa chỉ` : "Không lộ địa chỉ", status: "info", note: "Không dùng proxy — WebRTC thấy mạng của máy." });
    else if (!leaks.length) rows.push({ key: "webrtc", label: "WebRTC", value: "Không lộ địa chỉ", status: "ok", note: "WebRTC không để lộ IP ngoài proxy." });
    else rows.push({ key: "webrtc", label: "WebRTC", value: `Lộ ${leaks.length} địa chỉ: ${leaks.slice(0, 3).map(maskIp).join(", ")}`, status: "fail", note: "WebRTC để lộ địa chỉ ngoài proxy — đóng rồi mở lại Chrome để áp chính sách WebRTC." });
  }

  const fails = rows.filter((r) => r.status === "fail").length;
  const warns = rows.filter((r) => r.status === "warn").length;
  const overall = fails ? "fail" : warns ? "warn" : "ok";
  const summary = fails
    ? `${fails} mục không khớp — xem từng dòng bên dưới.`
    : warns
      ? `Ổn, nhưng ${warns} mục cần xem lại.`
      : proxied
        ? "Web thấy đúng IP, nước, giờ và ngôn ngữ của hồ sơ."
        : "Hồ sơ không dùng proxy — web thấy mạng của máy.";
  return { profileId, at, overall, summary, rows };
}

/** Expression run in the probe tab's isolated world; `expectedTz` is spelled in the page's own ICU. */
export function identityProbeScript(expectedTz: string | null): string {
  return `(async () => {
  const pre = document.querySelector("pre");
  const text = (pre ? pre.innerText : document.body ? document.body.innerText : "").slice(0, 4000);
  const ro = Intl.DateTimeFormat().resolvedOptions();
  let expected = null;
  try { if (${JSON.stringify(expectedTz)}) expected = new Intl.DateTimeFormat("en-US", { timeZone: ${JSON.stringify(expectedTz)} }).resolvedOptions().timeZone; } catch (e) {}
  let candidates = null;
  try {
    candidates = await new Promise((resolve) => {
      const found = [];
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      const done = () => { try { pc.close(); } catch (e) {} resolve(found); };
      pc.onicecandidate = (e) => { if (e.candidate) found.push(e.candidate.candidate); else done(); };
      pc.createDataChannel("x");
      pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(done);
      setTimeout(done, 5000);
    });
  } catch (e) { candidates = null; }
  return JSON.stringify({ text, timezone: ro.timeZone, expected, languages: Array.from(navigator.languages || []), candidates });
})()`;
}

/** Parses the probe script's JSON; `parseIp` turns the echo page's text into an IP/country (null = not an answer). */
export function parseIdentityProbe(raw: unknown, parseIp: (text: string) => { ip: string; countryCode?: string | undefined } | null): IdentityProbe | null {
  if (typeof raw !== "string") return null;
  let o: { text?: unknown; timezone?: unknown; expected?: unknown; languages?: unknown; candidates?: unknown };
  try {
    o = JSON.parse(raw) as typeof o;
  } catch {
    return null;
  }
  if (typeof o.timezone !== "string") return null;
  const text = typeof o.text === "string" ? o.text : "";
  let ip: { ip: string; countryCode?: string | undefined } | null = null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      ip = parseIp(text.slice(start, end + 1));
    } catch {
      ip = null;
    }
  }
  return {
    ip: ip?.ip ?? null,
    countryCode: ip?.countryCode ?? null,
    timezone: o.timezone,
    expectedTimezone: typeof o.expected === "string" ? o.expected : null,
    languages: Array.isArray(o.languages) ? o.languages.filter((x): x is string => typeof x === "string") : [],
    candidates: Array.isArray(o.candidates) ? o.candidates.filter((x): x is string => typeof x === "string") : null,
  };
}
