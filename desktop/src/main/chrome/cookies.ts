/**
 * Cookie names + host names from a profile's Chrome cookie store on disk — for profiles whose Chrome is
 * closed or plain (no control connection to ask). Values are never selected: they stay encrypted in Chrome's
 * file and never enter Flow Studio. Read-only; Chrome on Windows locks the file while it runs, so this only
 * succeeds once that profile's Chrome has exited (callers keep the previous state when it throws).
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { CookieLike } from "../../../../src/studio/domain/profile";

/** Chrome stores times as microseconds since 1601-01-01 UTC. */
export const chromeTime = (ms: number) => BigInt(Math.round(ms + 11_644_473_600_000)) * 1000n;

/** Where Chrome keeps the default profile's cookies (newer builds: Network/Cookies). */
export function cookieFiles(userDataDir: string): string[] {
  const d = path.join(userDataDir, "Default");
  return [path.join(d, "Network", "Cookies"), path.join(d, "Cookies")];
}

/** null = no cookie store yet (Chrome never ran or never stored a cookie for this profile). */
export function readCookieNames(userDataDir: string, now: number = Date.now()): CookieLike[] | null {
  const file = cookieFiles(userDataDir).find((f) => fs.existsSync(f));
  if (!file) return null;
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare("SELECT host_key AS domain, name FROM cookies WHERE expires_utc = 0 OR expires_utc > ?").all(chromeTime(now)) as { domain: unknown; name: unknown }[];
    return rows.flatMap((r) => (typeof r.domain === "string" && typeof r.name === "string" ? [{ domain: r.domain, name: r.name }] : []));
  } finally {
    db.close();
  }
}
