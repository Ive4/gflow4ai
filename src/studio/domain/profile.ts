/** Profile rules — pure, shared by UI, demo API and desktop main (which re-validates every call). */
import type { ChromeMode, ChromeState, Profile, SessionState, Settings } from "../api";

export const PROFILE_NAME_MAX = 60;
export const PROFILE_NOTE_MAX = 200;
export const AVATAR_COUNT = 8;
export const MAX_RUNNING_LIMIT = 24;

export interface ProfileFields {
  name: string;
  note: string;
  avatar: number;
}

export type ProfileValidation = { ok: true; value: ProfileFields } | { ok: false; errors: Partial<Record<keyof ProfileFields, string>> };

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

export function normalizeName(name: string): string {
  return name.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** `otherNames` = names of the other profiles (for case-insensitive uniqueness). */
export function validateProfile(input: { name: unknown; note?: unknown; avatar?: unknown }, otherNames: string[] = []): ProfileValidation {
  const errors: Partial<Record<keyof ProfileFields, string>> = {};
  const name = typeof input.name === "string" ? normalizeName(input.name) : "";
  const note = typeof input.note === "string" ? input.note.normalize("NFC").trim() : "";
  const avatar = typeof input.avatar === "number" && Number.isInteger(input.avatar) ? input.avatar : -1;

  if (!name) errors.name = "Đặt tên cho hồ sơ";
  else if ([...name].length > PROFILE_NAME_MAX) errors.name = `Tên tối đa ${PROFILE_NAME_MAX} ký tự`;
  else if (CONTROL.test(name)) errors.name = "Tên có ký tự không hợp lệ";
  else if (otherNames.some((n) => normalizeName(n).toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi"))) errors.name = "Đã có hồ sơ cùng tên";

  if ([...note].length > PROFILE_NOTE_MAX) errors.note = `Ghi chú tối đa ${PROFILE_NOTE_MAX} ký tự`;
  if (avatar < 0 || avatar >= AVATAR_COUNT) errors.avatar = "Chọn một hình đại diện";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, note, avatar } };
}

export const canStart = (s: ChromeState) => s === "stopped" || s === "error";
export const canStop = (s: ChromeState) => s === "starting" || s === "running";
export const isLive = (s: ChromeState) => s === "running";
/** AC-PRF-06: a running profile cannot be deleted. */
export const canDelete = (s: ChromeState) => s === "stopped" || s === "error";

/** Legal Chrome state transitions; anything else is a bug in the caller. */
const TRANSITIONS: Record<ChromeState, ChromeState[]> = {
  stopped: ["starting"],
  starting: ["running", "stopping", "error", "stopped"],
  running: ["stopping", "stopped", "error"],
  stopping: ["stopped", "error"],
  error: ["starting", "stopped"],
};
export function canTransition(from: ChromeState, to: ChromeState): boolean {
  return TRANSITIONS[from].includes(to);
}

export interface CookieLike {
  name: string;
  domain: string;
}

/**
 * AC-PRF-08 — conservative session reading. Cookies present ≠ session valid for Flow;
 * the UI words it as "có vẻ đã đăng nhập".
 */
export function classifySession(cookies: CookieLike[] | null): SessionState {
  if (!cookies) return "unknown";
  const google = cookies.filter((c) => {
    const d = c.domain.replace(/^\./, "").toLowerCase();
    return d === "google.com" || d.endsWith(".google.com");
  });
  return google.some((c) => c.name === "SID" || c.name === "__Secure-1PSID") ? "signed_in" : "signed_out";
}

export type Tone = "ok" | "warn" | "bad" | "idle" | "live" | "brand";

export interface StatusChip {
  tone: Tone;
  label: string;
}

export function sessionChip(s: SessionState): StatusChip {
  if (s === "signed_in") return { tone: "ok", label: "Có vẻ đã đăng nhập" };
  if (s === "signed_out") return { tone: "warn", label: "Cần đăng nhập Google" };
  return { tone: "idle", label: "Chưa rõ phiên" };
}

export function chromeChip(s: ChromeState, mode: ChromeMode | null = null): StatusChip {
  switch (s) {
    case "running":
      return mode === "plain" ? { tone: "live", label: "Chrome thường đang mở" } : { tone: "live", label: "Chrome đang mở" };
    case "starting":
      return { tone: "brand", label: "Đang mở Chrome" };
    case "stopping":
      return { tone: "idle", label: "Đang đóng" };
    case "error":
      return { tone: "bad", label: "Chrome lỗi" };
    default:
      return { tone: "idle", label: "Chrome đã tắt" };
  }
}

/** One-line summary used in the sidebar and tooltips. */
export function profileSummary(p: Pick<Profile, "chrome" | "session" | "proxy">): StatusChip {
  if (p.chrome.state === "error") return { tone: "bad", label: p.chrome.error ? "Chrome lỗi" : "Lỗi" };
  if (p.proxy?.lastCheck && !p.proxy.lastCheck.ok) return { tone: "bad", label: "Proxy lỗi" };
  if (p.chrome.state === "starting") return { tone: "brand", label: "Đang mở…" };
  if (p.chrome.state === "running" && p.chrome.mode === "plain") return { tone: "brand", label: "Đang đăng nhập" };
  if (p.session.state === "signed_out") return { tone: "warn", label: "Cần đăng nhập" };
  if (p.chrome.state === "running") return { tone: "live", label: "Đang mở" };
  // "Tắt Chrome" wait mode: Chrome closed on purpose while Flow makes this profile's video.
  if (p.chrome.resting) return { tone: "idle", label: "Chrome nghỉ · Flow đang làm" };
  if (p.session.state === "signed_in") return { tone: "ok", label: "Sẵn sàng" };
  return { tone: "idle", label: "Đã tắt" };
}

/**
 * Which Chrome the "Đăng nhập Google" action opens: a plain Chrome when the setting is on (the Youtube Content
 * Clearer way — no control connection while a person types the password), otherwise the controlled one.
 */
export function signInMode(settings: Pick<Settings, "signInPlain">): ChromeMode {
  return settings.signInPlain ? "plain" : "control";
}

/** Signing in is the main action until the profile looks signed in. */
export function needsSignIn(p: Pick<Profile, "session">): boolean {
  return p.session.state !== "signed_in";
}

/** App-side actions that need the control connection (tabs, URLs, live screen, tiling). */
export function isControllable(p: Pick<Profile, "chrome">): boolean {
  return p.chrome.state === "running" && p.chrome.mode !== "plain";
}
