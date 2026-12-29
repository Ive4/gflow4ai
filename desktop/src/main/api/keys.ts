/** API keys: `fsk_` + 32 base62 characters from the OS CSPRNG; only the SHA-256 is ever stored (AC-API-04). */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { API_KEY_PREFIX, API_KEY_RE, API_KEY_SECRET_LEN } from "../../../../src/studio/domain/apiRules";

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** Rejection sampling (bytes ≥ 248 are dropped) so every character is equally likely. */
export function newApiKey(random: (n: number) => Uint8Array = (n) => randomBytes(n)): string {
  let out = "";
  while (out.length < API_KEY_SECRET_LEN) {
    for (const b of random(48)) {
      if (b >= 248) continue;
      out += BASE62[b % 62];
      if (out.length === API_KEY_SECRET_LEN) break;
    }
  }
  return API_KEY_PREFIX + out;
}

export const hashApiKey = (key: string) => createHash("sha256").update(key, "utf8").digest("hex");

/** Bearer token from an Authorization header; null when absent or not shaped like a key. */
export function bearerKey(header: string | undefined): string | null {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return m && API_KEY_RE.test(m[1]!) ? m[1]! : null;
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}
