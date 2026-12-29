/** Bulk "add many profiles" planning — pure, so the preview the user sees is exactly what gets created. */
import { AVATAR_COUNT, normalizeName, PROFILE_NAME_MAX } from "./profile";
import { maskProxy, parseProxyList } from "./proxy";

export const BULK_MAX = 50;

export interface BulkRow {
  /** 1-based line in the pasted list (null when no proxy list is used). */
  line: number | null;
  name: string;
  avatar: number;
  /** Raw proxy text to send to the main process; null = no proxy. */
  raw: string | null;
  /** Masked display form, never the password. */
  display: string;
  error: string | null;
}

export interface BulkPlanInput {
  prefix: string;
  existingNames: string[];
  usedAvatars: number[];
  /** Pasted proxy list (one per line). Ignored when `count` is given. */
  proxies?: string | undefined;
  /** Number of profiles without proxy. */
  count?: number | undefined;
}

export interface BulkPlan {
  rows: BulkRow[];
  valid: number;
  invalid: number;
  /** Rows beyond BULK_MAX that were dropped. */
  truncated: number;
}

/** Masks anything that could be a password in a line we could not parse. */
export function maskRawProxy(raw: string): string {
  const noScheme = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const scheme = raw.slice(0, raw.length - noScheme.length);
  const at = noScheme.lastIndexOf("@");
  if (at >= 0) {
    const cred = noScheme.slice(0, at);
    const c = cred.indexOf(":");
    return `${scheme}${c < 0 ? cred : `${cred.slice(0, c)}:••••`}@${noScheme.slice(at + 1)}`;
  }
  const parts = noScheme.split(":");
  return parts.length >= 4 ? `${scheme}${parts.slice(0, 3).join(":")}:••••` : raw;
}

function nameFactory(prefix: string, existing: string[]) {
  const base = normalizeName(prefix) || "Tài khoản";
  const taken = new Set(existing.map((n) => normalizeName(n).toLocaleLowerCase("vi")));
  let n = 1;
  return () => {
    for (;;) {
      const candidate = `${base} ${n++}`;
      const key = candidate.toLocaleLowerCase("vi");
      if (!taken.has(key) && [...candidate].length <= PROFILE_NAME_MAX) {
        taken.add(key);
        return candidate;
      }
    }
  };
}

function avatarFactory(used: number[]) {
  const counts = Array.from({ length: AVATAR_COUNT }, (_, i) => used.filter((u) => u === i).length);
  return () => {
    // Least-used avatar first, so a new batch looks varied next to existing profiles.
    let best = 0;
    for (let i = 1; i < AVATAR_COUNT; i++) if ((counts[i] ?? 0) < (counts[best] ?? 0)) best = i;
    counts[best] = (counts[best] ?? 0) + 1;
    return best;
  };
}

export function planBulkProfiles(input: BulkPlanInput): BulkPlan {
  const nextName = nameFactory(input.prefix, input.existingNames);
  const nextAvatar = avatarFactory(input.usedAvatars);
  const rows: BulkRow[] = [];
  let truncated = 0;

  if (input.count !== undefined) {
    const n = Math.max(0, Math.floor(input.count));
    for (let i = 0; i < Math.min(n, BULK_MAX); i++) rows.push({ line: null, name: nextName(), avatar: nextAvatar(), raw: null, display: "Không proxy · IP máy", error: null });
    truncated = Math.max(0, n - BULK_MAX);
  } else {
    const lines = parseProxyList(input.proxies ?? "");
    const seen = new Set<string>();
    for (const l of lines) {
      if (rows.length >= BULK_MAX) {
        truncated++;
        continue;
      }
      if (!l.result.ok) {
        rows.push({ line: l.line, name: "", avatar: 0, raw: null, display: maskRawProxy(l.raw), error: l.result.error });
        continue;
      }
      const v = l.result.value;
      const key = `${v.scheme}://${v.username ?? ""}@${v.host}:${v.port}`;
      if (seen.has(key)) {
        rows.push({ line: l.line, name: "", avatar: 0, raw: null, display: maskProxy(v), error: "Trùng proxy với dòng phía trên" });
        continue;
      }
      seen.add(key);
      rows.push({ line: l.line, name: nextName(), avatar: nextAvatar(), raw: l.raw, display: maskProxy(v), error: null });
    }
  }
  const invalid = rows.filter((r) => r.error).length;
  return { rows, valid: rows.length - invalid, invalid, truncated };
}
