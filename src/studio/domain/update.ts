/** Update notice rules: the website publishes /update.json, the app compares and only *offers* the new version. */
export const UPDATE_MANIFEST_URL = "https://gflow4ai.andrewbabo.com/update.json";
export const UPDATE_PAGE_HOSTS = ["gflow4ai.andrewbabo.com", "gflow4ai.lovable.app"];
export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export interface UpdateInfo {
  version: string;
  date: string;
  /** Download page on our website (opened in the user's browser). */
  page: string;
  setup: { url: string; sha256: string; bytes: number };
}

function parts(v: string): number[] | null {
  const m = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(v.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** >0 when a is newer than b; null when either is not x.y.z. */
export function compareVersions(a: string, b: string): number | null {
  const pa = parts(a), pb = parts(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i]! - pb[i]!;
  return 0;
}

const https = (u: unknown): u is string => {
  if (typeof u !== "string" || u.length > 2048) return false;
  try { return new URL(u).protocol === "https:"; } catch { return false; }
};

/** Fails closed: anything malformed or pointing off our website is ignored (no notice). */
export function parseUpdateManifest(raw: unknown): UpdateInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { version?: unknown; date?: unknown; page?: unknown; setup?: unknown };
  const s = r.setup as { url?: unknown; sha256?: unknown; bytes?: unknown } | undefined;
  if (typeof r.version !== "string" || !parts(r.version)) return null;
  if (!https(r.page) || !UPDATE_PAGE_HOSTS.includes(new URL(r.page).hostname)) return null;
  if (!s || !https(s.url) || typeof s.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(s.sha256)) return null;
  if (typeof s.bytes !== "number" || !Number.isInteger(s.bytes) || s.bytes <= 0) return null;
  return { version: r.version, date: typeof r.date === "string" ? r.date.slice(0, 10) : "", page: r.page, setup: { url: s.url, sha256: s.sha256, bytes: s.bytes } };
}

/** Show the notice only for a strictly newer version the user has not dismissed with "Để sau". */
export function shouldOfferUpdate(current: string, info: UpdateInfo | null, dismissed: string | null): boolean {
  if (!info) return false;
  const c = compareVersions(info.version, current);
  return c !== null && c > 0 && info.version !== dismissed;
}
