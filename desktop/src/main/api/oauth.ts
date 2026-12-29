/**
 * OAuth 2.1 authorization server for remote MCP clients (docs/build-2.3 AC-OAU-01…09): metadata documents,
 * dynamic registration of public clients, authorization code + PKCE S256, rotating refresh tokens and
 * revocation. The approval gate is an API key with "Dùng từ xa" pasted on the consent page: a connection acts
 * as that key (owner, scopes ≤ key, daily cap) and dies with it. Codes, tokens and keys are stored as SHA-256.
 */
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type http from "node:http";
import type { ApiScope } from "../../../../src/studio/api";
import { API_KEY_RE, API_SCOPES } from "../../../../src/studio/domain/apiRules";
import {
  cleanClientName,
  grantScopes,
  OAUTH_ACCESS_TTL_SEC,
  OAUTH_CLIENT_STALE_MS,
  OAUTH_CLIENTS_MAX,
  OAUTH_CODE_TTL_SEC,
  OAUTH_CONSENT_TRIES,
  OAUTH_CONSENT_TTL_SEC,
  OAUTH_REDIRECTS_MAX,
  OAUTH_REFRESH_GRACE_SEC,
  OAUTH_REFRESH_TTL_SEC,
  redirectHost,
  remoteMcpUrl,
  resourceAllowed,
  validRedirectUri,
} from "../../../../src/studio/domain/remote";
import type { ApiKeyRecord, OAuthGrantRecord, Store } from "../store";
import { consentHeaders, consentHtml, consentLocale, messageHtml, type ConsentLocale } from "./consent";
import { readBody, sendEmpty, sendJson, sendText } from "./http";
import { hashApiKey } from "./keys";

export const ACCESS_PREFIX = "fso_";
export const REFRESH_PREFIX = "fsr_";
const TOKEN_RE = /^fs[or]_[A-Za-z0-9_-]{43}$/;
const OAUTH_BODY_MAX = 64 * 1024;
export const OAUTH_DOCS_URL = "https://gflow4ai.andrewbabo.com/docs/remote-access";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const token = (prefix: string) => prefix + randomBytes(32).toString("base64url");

/** RFC 7636 S256: base64url(SHA-256(verifier)) with a 43–128 character unreserved verifier. */
export function pkceS256(verifier: string): string | null {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return null;
  return createHash("sha256").update(verifier, "ascii").digest("base64url");
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Bearer value shaped like an OAuth access token (an `fsk_` key is handled by the API key path). */
export function bearerAccess(header: string | undefined): string | null {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return m && m[1]!.startsWith(ACCESS_PREFIX) && TOKEN_RE.test(m[1]!) ? m[1]! : null;
}

export function protectedResourceMetadata(base: string) {
  return {
    resource: remoteMcpUrl(base),
    authorization_servers: [base],
    bearer_methods_supported: ["header"],
    scopes_supported: [...API_SCOPES],
    resource_name: "GFlow4AI",
    resource_documentation: OAUTH_DOCS_URL,
  };
}

export function authorizationServerMetadata(base: string) {
  return {
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    scopes_supported: [...API_SCOPES],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    authorization_response_iss_parameter_supported: true,
    service_documentation: OAUTH_DOCS_URL,
  };
}

export const resourceMetadataUrl = (base: string) => `${base}/.well-known/oauth-protected-resource/mcp`;
export const bearerChallenge = (base: string, error?: "invalid_token") => `Bearer realm="gflow4ai"${error ? `, error="${error}"` : ""}, resource_metadata="${resourceMetadataUrl(base)}"`;

/** CORS for the OAuth/metadata routes only (AC-RMT-11): any origin, no credentials. */
const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, mcp-protocol-version",
  "access-control-max-age": "600",
};

class OAuthFail extends Error {
  constructor(
    readonly status: number,
    readonly error: string,
    readonly description: string,
  ) {
    super(description);
  }
}

interface Consent {
  id: string;
  clientId: string;
  clientName: string;
  redirectUri: string;
  state: string | null;
  challenge: string;
  scope: string | null;
  resource: string | null;
  tries: number;
  expires: number;
  locale: ConsentLocale;
}

interface Code {
  clientId: string;
  keyId: string;
  scopes: ApiScope[];
  redirectUri: string;
  challenge: string;
  expires: number;
  used: boolean;
  grantId: string | null;
}

/** What a valid access token resolves to (the controller turns it into a Caller). */
export interface OAuthCaller {
  grant: OAuthGrantRecord;
  key: ApiKeyRecord;
  clientName: string;
  scopes: ApiScope[];
}

export interface OAuthDeps {
  store: Store;
  now(): number;
  log(level: "info" | "warn" | "error", msg: string, data?: Record<string, unknown>): void;
  changed(): void;
}

const MSG: Record<string, { vi: string; en: string }> = {
  badKey: { vi: "Khoá không đúng, đã thu hồi, hoặc chưa bật “Dùng từ xa”.", en: "The key is wrong, revoked, or does not have “Remote use” turned on." },
  noScope: { vi: "Khoá này không có quyền mà ứng dụng xin.", en: "This key does not have the permissions the app asked for." },
  expired: { vi: "Trang cho phép đã hết hạn — quay lại ứng dụng và bấm kết nối lại.", en: "This approval page expired — go back to the app and connect again." },
  tooMany: { vi: "Sai quá nhiều lần — quay lại ứng dụng và bấm kết nối lại.", en: "Too many wrong attempts — go back to the app and connect again." },
  badClient: { vi: "Ứng dụng này chưa đăng ký với GFlow4AI hoặc địa chỉ quay về không khớp.", en: "This app is not registered with GFlow4AI, or its return address does not match." },
  badRequest: { vi: "Yêu cầu kết nối thiếu thông tin (cần PKCE S256).", en: "The connection request is incomplete (PKCE S256 is required)." },
  origin: { vi: "Biểu mẫu phải gửi từ chính trang này.", en: "The form must be sent from this page." },
};
const msg = (k: keyof typeof MSG, l: ConsentLocale) => MSG[k]![l];

export class OAuthServer {
  private readonly consents = new Map<string, Consent>();
  private readonly codes = new Map<string, Code>();

  constructor(private readonly d: OAuthDeps) {}

  private sweep(now: number) {
    for (const [k, c] of this.consents) if (c.expires < now) this.consents.delete(k);
    for (const [k, c] of this.codes) if (c.expires + 60_000 < now) this.codes.delete(k);
  }

  // ───────────── access tokens (resource side) ─────────────

  /** A live access token → its grant + key; null when unknown, expired, revoked or the key lost remote use (AC-OAU-06). */
  resolve(accessToken: string): OAuthCaller | null {
    const g = this.d.store.grantByAccess(sha(accessToken));
    const now = this.d.now();
    if (!g || g.revokedAt !== null || g.accessExpires <= now) return null;
    const key = this.d.store.getApiKey(g.keyId);
    if (!key || key.revokedAt !== null || !key.remote) return null;
    const client = this.d.store.getOAuthClient(g.clientId);
    if (!client) return null;
    if (now - (g.lastUsedAt ?? 0) > 30_000) this.d.store.touchOAuthGrant(g.id, now);
    return { grant: g, key, clientName: client.name, scopes: g.scopes.filter((s) => key.scopes.includes(s)) };
  }

  // ───────────── HTTP ─────────────

  /** Handles one OAuth/metadata request on the remote address; resolves to the route label for the call log. */
  async handle(req: http.IncomingMessage, res: http.ServerResponse, url: URL, base: string): Promise<string> {
    const method = (req.method ?? "GET").toUpperCase();
    const p = url.pathname.replace(/\/+$/, "");
    if (method === "OPTIONS") {
      req.resume();
      sendEmpty(res, 204, CORS);
      return p;
    }
    try {
      switch (p) {
        case "/.well-known/oauth-protected-resource":
        case "/.well-known/oauth-protected-resource/mcp":
          this.only(method, "GET", req);
          sendJson(res, 200, protectedResourceMetadata(base), CORS);
          return p;
        case "/.well-known/oauth-authorization-server":
        case "/.well-known/openid-configuration":
          this.only(method, "GET", req);
          sendJson(res, 200, authorizationServerMetadata(base), CORS);
          return p;
        case "/oauth/register":
          this.only(method, "POST", req);
          await this.register(req, res);
          return p;
        case "/oauth/authorize":
          if (method === "GET") this.authorizePage(req, res, url, base);
          else if (method === "POST") await this.authorizeSubmit(req, res, base);
          else this.only(method, "GET", req);
          return p;
        case "/oauth/token":
          this.only(method, "POST", req);
          await this.tokenEndpoint(req, res, base);
          return p;
        case "/oauth/revoke":
          this.only(method, "POST", req);
          await this.revoke(req, res);
          return p;
        default:
          req.resume();
          sendJson(res, 404, { error: "not_found", error_description: "Unknown OAuth endpoint" }, CORS);
          return "(khác)";
      }
    } catch (e) {
      if (e instanceof OAuthFail) {
        if (!res.headersSent) sendJson(res, e.status, { error: e.error, error_description: e.description }, { ...CORS, "cache-control": "no-store", pragma: "no-cache" });
        return p;
      }
      throw e;
    }
  }

  private only(method: string, want: string, req: http.IncomingMessage) {
    if (method !== want) {
      req.resume();
      throw new OAuthFail(405, "invalid_request", `Use ${want}`);
    }
  }

  private async params(req: http.IncomingMessage): Promise<Record<string, string>> {
    const raw = (await readBody(req, OAUTH_BODY_MAX)).toString("utf8");
    const type = String(req.headers["content-type"] ?? "");
    if (/application\/json/i.test(type)) {
      try {
        const o = JSON.parse(raw) as Record<string, unknown>;
        return Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
      } catch {
        throw new OAuthFail(400, "invalid_request", "Body is not valid JSON");
      }
    }
    return Object.fromEntries(new URLSearchParams(raw));
  }

  // RFC 7591 (AC-OAU-03)
  private async register(req: http.IncomingMessage, res: http.ServerResponse) {
    const raw = (await readBody(req, OAUTH_BODY_MAX)).toString("utf8");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      throw new OAuthFail(400, "invalid_client_metadata", "Registration body must be JSON");
    }
    const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    if (!uris.length || uris.length > OAUTH_REDIRECTS_MAX || !uris.every(validRedirectUri)) throw new OAuthFail(400, "invalid_redirect_uri", `1–${OAUTH_REDIRECTS_MAX} redirect_uris, https or http://127.0.0.1/localhost, no fragment`);
    const auth = body.token_endpoint_auth_method;
    if (auth !== undefined && auth !== "none") throw new OAuthFail(400, "invalid_client_metadata", "Only public clients (token_endpoint_auth_method none) with PKCE are supported");
    const grants = Array.isArray(body.grant_types) ? body.grant_types : ["authorization_code"];
    if (!grants.every((g) => g === "authorization_code" || g === "refresh_token")) throw new OAuthFail(400, "invalid_client_metadata", "grant_types: authorization_code, refresh_token");
    const types = Array.isArray(body.response_types) ? body.response_types : ["code"];
    if (!types.every((t) => t === "code")) throw new OAuthFail(400, "invalid_client_metadata", "response_types: code");
    const now = this.d.now();
    if (this.d.store.countOAuthClients() >= OAUTH_CLIENTS_MAX) this.d.store.pruneOAuthClients(now - OAUTH_CLIENT_STALE_MS);
    if (this.d.store.countOAuthClients() >= OAUTH_CLIENTS_MAX) throw new OAuthFail(429, "temporarily_unavailable", "Too many registered apps — revoke unused connections in GFlow4AI Settings");
    const client = { id: randomUUID(), name: cleanClientName(body.client_name), redirectUris: uris as string[], createdAt: now, grantedAt: null };
    this.d.store.addOAuthClient(client);
    this.d.log("info", "oauth client registered", { client: client.id });
    sendJson(
      res,
      201,
      {
        client_id: client.id,
        client_id_issued_at: Math.floor(now / 1000),
        client_name: client.name,
        redirect_uris: client.redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      },
      { ...CORS, "cache-control": "no-store" },
    );
  }

  // AC-OAU-04 — GET shows the consent page; errors before the client is trusted never redirect.
  private authorizePage(req: http.IncomingMessage, res: http.ServerResponse, url: URL, base: string) {
    const locale = consentLocale(String(req.headers["accept-language"] ?? ""));
    const q = url.searchParams;
    const clientId = q.get("client_id") ?? "";
    const redirectUri = q.get("redirect_uri") ?? "";
    const client = /^[0-9a-f-]{36}$/.test(clientId) ? this.d.store.getOAuthClient(clientId) : null;
    const redirect = client ? (redirectUri || (client.redirectUris.length === 1 ? client.redirectUris[0]! : "")) : "";
    if (!client || !redirect || !client.redirectUris.includes(redirect)) {
      sendText(res, 400, messageHtml(locale, "error", msg("badClient", locale)), "text/html; charset=utf-8", consentHeaders(null));
      return;
    }
    const state = q.get("state");
    const back = (error: string, description: string) => {
      const u = new URL(redirect);
      u.searchParams.set("error", error);
      u.searchParams.set("error_description", description);
      if (state !== null) u.searchParams.set("state", state);
      u.searchParams.set("iss", base);
      res.writeHead(302, { location: u.toString(), "cache-control": "no-store", "referrer-policy": "no-referrer" });
      res.end();
    };
    if (q.get("response_type") !== "code") return back("unsupported_response_type", "response_type must be code");
    const challenge = q.get("code_challenge") ?? "";
    if (q.get("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) return back("invalid_request", "PKCE with code_challenge_method=S256 is required");
    const resource = q.get("resource");
    if (!resourceAllowed(resource, base)) return back("invalid_target", `resource must be ${remoteMcpUrl(base)}`);
    const scope = q.get("scope");
    const now = this.d.now();
    this.sweep(now);
    const consent: Consent = { id: randomBytes(24).toString("base64url"), clientId, clientName: client.name, redirectUri: redirect, state, challenge, scope, resource, tries: 0, expires: now + OAUTH_CONSENT_TTL_SEC * 1000, locale };
    this.consents.set(consent.id, consent);
    const requested = scope ? grantScopes(scope, API_SCOPES) : [...API_SCOPES];
    sendText(res, 200, consentHtml({ locale, consentId: consent.id, clientName: client.name, redirectHost: redirectHost(redirect), scopes: requested.length ? requested : [...API_SCOPES] }), "text/html; charset=utf-8", consentHeaders(new URL(redirect).origin));
  }

  private async authorizeSubmit(req: http.IncomingMessage, res: http.ServerResponse, base: string) {
    const origin = req.headers.origin;
    const locale = consentLocale(String(req.headers["accept-language"] ?? ""));
    const form = Object.fromEntries(new URLSearchParams((await readBody(req, OAUTH_BODY_MAX)).toString("utf8")));
    // AC-RMT-11 — only this page may post the form (browsers send Origin on form posts; "null" or another site is refused).
    if (origin !== undefined && origin !== new URL(base).origin) {
      sendText(res, 403, messageHtml(locale, "error", msg("origin", locale)), "text/html; charset=utf-8", consentHeaders(null));
      return;
    }
    const now = this.d.now();
    this.sweep(now);
    const c = this.consents.get(form.consent ?? "");
    if (!c) {
      sendText(res, 400, messageHtml(locale, "error", msg("expired", locale)), "text/html; charset=utf-8", consentHeaders(null));
      return;
    }
    const finish = (params: Record<string, string>) => {
      this.consents.delete(c.id);
      const u = new URL(c.redirectUri);
      for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
      if (c.state !== null) u.searchParams.set("state", c.state);
      u.searchParams.set("iss", base);
      res.writeHead(302, { location: u.toString(), "cache-control": "no-store", "referrer-policy": "no-referrer" });
      res.end();
    };
    if (form.action === "deny") {
      this.d.log("info", "oauth consent denied", { client: c.clientId });
      return finish({ error: "access_denied", error_description: "The user denied the request" });
    }
    const keyText = (form.key ?? "").trim();
    const rec = API_KEY_RE.test(keyText) ? this.d.store.apiKeyByHash(hashApiKey(keyText)) : null;
    const scopes = rec ? grantScopes(c.scope, rec.scopes) : [];
    const problem = !rec || rec.revokedAt !== null || !rec.remote ? "badKey" : !scopes.length ? "noScope" : null;
    if (problem) {
      c.tries++;
      this.d.log("warn", "oauth consent refused", { client: c.clientId, tries: c.tries, reason: problem });
      if (c.tries >= OAUTH_CONSENT_TRIES) {
        this.consents.delete(c.id);
        sendText(res, 403, messageHtml(locale, "error", msg("tooMany", locale)), "text/html; charset=utf-8", consentHeaders(null));
        return;
      }
      sendText(res, 200, consentHtml({ locale, consentId: c.id, clientName: c.clientName, redirectHost: redirectHost(c.redirectUri), scopes: c.scope ? grantScopes(c.scope, API_SCOPES) : [...API_SCOPES], error: msg(problem, locale) }), "text/html; charset=utf-8", consentHeaders(new URL(c.redirectUri).origin));
      return;
    }
    const code = randomBytes(32).toString("base64url");
    this.codes.set(sha(code), { clientId: c.clientId, keyId: rec!.id, scopes, redirectUri: c.redirectUri, challenge: c.challenge, expires: now + OAUTH_CODE_TTL_SEC * 1000, used: false, grantId: null });
    this.d.log("info", "oauth consent approved", { client: c.clientId, key: rec!.id, scopes: scopes.join(",") });
    finish({ code });
  }

  // AC-OAU-05/08
  private async tokenEndpoint(req: http.IncomingMessage, res: http.ServerResponse, base: string) {
    const f = await this.params(req);
    const now = this.d.now();
    this.sweep(now);
    const noStore = { ...CORS, "cache-control": "no-store", pragma: "no-cache" };
    if (f.grant_type === "authorization_code") {
      const code = f.code ?? "";
      const entry = this.codes.get(sha(code));
      if (!entry || entry.expires < now) throw new OAuthFail(400, "invalid_grant", "Authorization code is invalid or expired");
      if (entry.used) {
        // A replayed code: whatever it produced is no longer trusted (RFC 6749 §4.1.2).
        if (entry.grantId) this.d.store.revokeOAuthGrant(entry.grantId, now);
        this.codes.delete(sha(code));
        this.d.log("warn", "oauth code replayed — grant revoked", { client: entry.clientId });
        this.d.changed();
        throw new OAuthFail(400, "invalid_grant", "Authorization code was already used");
      }
      if (f.client_id !== entry.clientId) throw new OAuthFail(400, "invalid_grant", "client_id does not match the code");
      if ((f.redirect_uri ?? entry.redirectUri) !== entry.redirectUri) throw new OAuthFail(400, "invalid_grant", "redirect_uri does not match");
      const expect = pkceS256(f.code_verifier ?? "");
      if (!expect || !same(expect, entry.challenge)) throw new OAuthFail(400, "invalid_grant", "PKCE verification failed");
      if (!resourceAllowed(f.resource, base)) throw new OAuthFail(400, "invalid_target", `resource must be ${remoteMcpUrl(base)}`);
      const key = this.d.store.getApiKey(entry.keyId);
      if (!key || key.revokedAt !== null || !key.remote) throw new OAuthFail(400, "invalid_grant", "The approving key was revoked or lost remote use");
      entry.used = true;
      const access = token(ACCESS_PREFIX);
      const refresh = token(REFRESH_PREFIX);
      const grant: OAuthGrantRecord = {
        id: randomUUID(),
        clientId: entry.clientId,
        keyId: entry.keyId,
        scopes: entry.scopes,
        redirectUri: entry.redirectUri,
        accessSha256: sha(access),
        accessExpires: now + OAUTH_ACCESS_TTL_SEC * 1000,
        refreshSha256: sha(refresh),
        refreshExpires: now + OAUTH_REFRESH_TTL_SEC * 1000,
        prevRefreshSha256: null,
        prevRefreshUntil: null,
        createdAt: now,
        lastUsedAt: now,
        revokedAt: null,
      };
      this.d.store.addOAuthGrant(grant);
      this.d.store.markOAuthClientGranted(entry.clientId, now);
      entry.grantId = grant.id;
      this.d.log("info", "oauth grant issued", { client: entry.clientId, key: entry.keyId });
      this.d.changed();
      sendJson(res, 200, { access_token: access, token_type: "Bearer", expires_in: OAUTH_ACCESS_TTL_SEC, refresh_token: refresh, scope: entry.scopes.join(" ") }, noStore);
      return;
    }
    if (f.grant_type === "refresh_token") {
      const rt = f.refresh_token ?? "";
      const hit = TOKEN_RE.test(rt) && rt.startsWith(REFRESH_PREFIX) ? this.d.store.grantByRefresh(sha(rt)) : null;
      const g = hit?.grant;
      const inGrace = hit?.previous ? (g!.prevRefreshUntil ?? 0) >= now : true;
      if (!g || g.revokedAt !== null || g.refreshExpires <= now || !inGrace) throw new OAuthFail(400, "invalid_grant", "Refresh token is invalid, expired or revoked");
      if (f.client_id !== undefined && f.client_id !== g.clientId) throw new OAuthFail(400, "invalid_grant", "client_id does not match the token");
      const key = this.d.store.getApiKey(g.keyId);
      if (!key || key.revokedAt !== null || !key.remote) throw new OAuthFail(400, "invalid_grant", "The approving key was revoked or lost remote use");
      const access = token(ACCESS_PREFIX);
      const refresh = token(REFRESH_PREFIX);
      // The token just used stays valid briefly (a client that retried a lost reply), then only the new one works.
      this.d.store.rotateOAuthGrant(g.id, {
        accessSha256: sha(access),
        accessExpires: now + OAUTH_ACCESS_TTL_SEC * 1000,
        refreshSha256: sha(refresh),
        refreshExpires: now + OAUTH_REFRESH_TTL_SEC * 1000,
        prevRefreshSha256: sha(rt),
        prevRefreshUntil: now + OAUTH_REFRESH_GRACE_SEC * 1000,
        at: now,
      });
      const scopes = g.scopes.filter((s) => key.scopes.includes(s));
      sendJson(res, 200, { access_token: access, token_type: "Bearer", expires_in: OAUTH_ACCESS_TTL_SEC, refresh_token: refresh, scope: scopes.join(" ") }, noStore);
      return;
    }
    throw new OAuthFail(400, "unsupported_grant_type", "grant_type must be authorization_code or refresh_token");
  }

  // RFC 7009: always 200, even for unknown tokens.
  private async revoke(req: http.IncomingMessage, res: http.ServerResponse) {
    const f = await this.params(req);
    const t = f.token ?? "";
    if (TOKEN_RE.test(t)) {
      const g = t.startsWith(ACCESS_PREFIX) ? this.d.store.grantByAccess(sha(t)) : this.d.store.grantByRefresh(sha(t))?.grant;
      if (g && g.revokedAt === null) {
        this.d.store.revokeOAuthGrant(g.id, this.d.now());
        this.d.log("info", "oauth grant revoked by client", { client: g.clientId });
        this.d.changed();
      }
    }
    sendEmpty(res, 200, CORS);
  }
}
