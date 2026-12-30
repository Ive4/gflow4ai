/**
 * Simplified Chinese → English dictionary for text the UI does not write itself: labels returned by domain rules,
 * validation errors, and messages coming from the desktop main process. UI copy uses `t(zh, en)` instead.
 * Each area keeps its own part so entries stay next to the rules they translate.
 */
import { EXACT as PROFILES_EXACT, FALLBACK as NAME_FALLBACK, PATTERNS as PROFILES_PATTERNS } from "./profiles";
import { EXACT as CREATE_EXACT, PATTERNS as CREATE_PATTERNS } from "./create";
import { EXACT as SETTINGS_EXACT, PATTERNS as SETTINGS_PATTERNS } from "./settings";
import { EXACT as MAIN_EXACT, PATTERNS as MAIN_PATTERNS } from "./main";
import { EXACT as REMOTE_EXACT, PATTERNS as REMOTE_PATTERNS } from "./remote";
import type { Pattern } from "./types";

export type { Pattern } from "./types";

const EXACT: Record<string, string> = { ...MAIN_EXACT, ...PROFILES_EXACT, ...CREATE_EXACT, ...SETTINGS_EXACT, ...REMOTE_EXACT };
/** "3,188 积分" / "≈ 12 积分" → "3,188 credits" / "≈ 12 credits". */
const AMOUNTS: Pattern[] = [[/^(≈ |~)?(\d{1,3}(?:,\d{3})*|\d+)\s*积分$/, (pre, n) => `${pre}${n} ${n === "1" ? "credit" : "credits"}`]];
const PATTERNS: Pattern[] = [...AMOUNTS, ...PROFILES_PATTERNS, ...CREATE_PATTERNS, ...SETTINGS_PATTERNS, ...MAIN_PATTERNS, ...REMOTE_PATTERNS];

/** Translate Simplified Chinese app text to English; unknown text is returned unchanged. */
export function translateZh(zh: string): string {
  const exact = EXACT[zh];
  if (exact !== undefined) return exact;
  const trimmed = zh.trim();
  if (trimmed !== zh) {
    const t = EXACT[trimmed];
    if (t !== undefined) return zh.replace(trimmed, t);
  }
  for (const [re, fn] of PATTERNS) {
    const m = re.exec(zh);
    if (m) return fn(...m.slice(1).map((x) => x ?? ""));
  }
  return NAME_FALLBACK(zh);
}

/** True when the dictionary knows this text (tests use it to prove coverage). */
export function hasTranslation(zh: string): boolean {
  return translateZh(zh) !== zh || EXACT[zh] === zh;
}
