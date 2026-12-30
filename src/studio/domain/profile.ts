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

  if (!name) errors.name = "请输入配置文件名称";
  else if ([...name].length > PROFILE_NAME_MAX) errors.name = `名称最多 ${PROFILE_NAME_MAX} 个字符`;
  else if (CONTROL.test(name)) errors.name = "名称包含不允许的字符";
  else if (otherNames.some((n) => normalizeName(n).toLocaleLowerCase("zh-CN") === name.toLocaleLowerCase("zh-CN"))) errors.name = "已存在同名配置文件";

  if ([...note].length > PROFILE_NOTE_MAX) errors.note = `备注最多 ${PROFILE_NOTE_MAX} 个字符`;
  if (avatar < 0 || avatar >= AVATAR_COUNT) errors.avatar = "请选择一个头像";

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
 * the UI words it as "可能已登录".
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
  if (s === "signed_in") return { tone: "ok", label: "可能已登录" };
  if (s === "signed_out") return { tone: "warn", label: "需要登录 Google" };
  return { tone: "idle", label: "会话状态未知" };
}

export function chromeChip(s: ChromeState, mode: ChromeMode | null = null): StatusChip {
  switch (s) {
    case "running":
      return mode === "plain" ? { tone: "live", label: "普通 Chrome 已打开" } : { tone: "live", label: "Chrome 已打开" };
    case "starting":
      return { tone: "brand", label: "正在打开 Chrome" };
    case "stopping":
      return { tone: "idle", label: "正在关闭" };
    case "error":
      return { tone: "bad", label: "Chrome 出错" };
    default:
      return { tone: "idle", label: "Chrome 已关闭" };
  }
}

/** One-line summary used in the sidebar and tooltips. */
export function profileSummary(p: Pick<Profile, "chrome" | "session" | "proxy">): StatusChip {
  if (p.chrome.state === "error") return { tone: "bad", label: p.chrome.error ? "Chrome 出错" : "出错" };
  if (p.proxy?.lastCheck && !p.proxy.lastCheck.ok) return { tone: "bad", label: "代理出错" };
  if (p.chrome.state === "starting") return { tone: "brand", label: "正在打开…" };
  if (p.chrome.state === "running" && p.chrome.mode === "plain") return { tone: "brand", label: "正在登录" };
  if (p.session.state === "signed_out") return { tone: "warn", label: "需要登录" };
  if (p.chrome.state === "running") return { tone: "live", label: "已打开" };
  // "已关闭 Chrome" wait mode: Chrome closed on purpose while Flow makes this profile's video.
  if (p.chrome.resting) return { tone: "idle", label: "Chrome 休眠 · Flow 运行中" };
  if (p.session.state === "signed_in") return { tone: "ok", label: "就绪" };
  return { tone: "idle", label: "已关闭" };
}

/**
 * Which Chrome the "登录 Google" action opens: a plain Chrome when the setting is on (the Youtube Content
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
