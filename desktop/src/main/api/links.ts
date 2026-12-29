/**
 * Signed download links (docs/build-2.3 AC-RMT-09): `…/v1/outputs/{id}/content?k=<key id>&exp=<unix s>&sig=…`
 * opens without an Authorization header for one hour. The HMAC binds output, key and expiry; the key must still
 * be active (and allowed remotely on the remote address) when the link is opened.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { REMOTE_LINK_TTL_SEC } from "../../../../src/studio/domain/remote";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class LinkSigner {
  constructor(private readonly secret: Buffer) {}

  static random(): LinkSigner {
    return new LinkSigner(randomBytes(32));
  }

  private mac(outputId: string, keyId: string, exp: number): string {
    return createHmac("sha256", this.secret).update(`gflow-link.v1.${outputId}.${keyId}.${exp}`).digest("base64url");
  }

  /** Absolute link valid for REMOTE_LINK_TTL_SEC, rounded to the minute so repeated reads give the same URL. */
  link(base: string, outputId: string, keyId: string, nowMs: number): string {
    const exp = Math.ceil(nowMs / 60_000) * 60 + REMOTE_LINK_TTL_SEC;
    return `${base}/v1/outputs/${outputId}/content?k=${keyId}&exp=${exp}&sig=${this.mac(outputId, keyId, exp)}`;
  }

  /** The key id a link was made for, or why it is refused. */
  verify(outputId: string, q: URLSearchParams, nowMs: number): { ok: true; keyId: string } | { ok: false; reason: "bad" | "expired" } {
    const keyId = q.get("k") ?? "";
    const expRaw = q.get("exp") ?? "";
    const sig = q.get("sig") ?? "";
    if (!UUID.test(keyId) || !UUID.test(outputId) || !/^\d{9,11}$/.test(expRaw) || !/^[A-Za-z0-9_-]{43}$/.test(sig)) return { ok: false, reason: "bad" };
    const exp = Number(expRaw);
    const want = Buffer.from(this.mac(outputId, keyId, exp));
    const got = Buffer.from(sig);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return { ok: false, reason: "bad" };
    if (exp * 1000 < nowMs) return { ok: false, reason: "expired" };
    return { ok: true, keyId };
  }
}

/** True when a request carries a signed-link query (it is then never authenticated by header). */
export const hasLinkQuery = (q: URLSearchParams) => q.has("sig") || q.has("exp") || q.has("k");

/**
 * Adds `downloadUrl` next to every `contentUrl` of an output (`/v1/outputs/{id}/content`) in a result, so REST
 * and MCP give the same signed link (AC-RMT-09). Returns a new value; the input is not changed.
 */
export function decorateLinks(v: unknown, link: (outputId: string) => string): unknown {
  if (Array.isArray(v)) return v.map((x) => decorateLinks(x, link));
  if (!v || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(o)) out[k] = decorateLinks(x, link);
  const m = typeof o.contentUrl === "string" ? /^\/v1\/outputs\/([0-9a-f-]{36})\/content$/.exec(o.contentUrl) : null;
  if (m) out.downloadUrl = link(m[1]!);
  return out;
}
