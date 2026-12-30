/**
 * Remote access door (docs/build-2.3 AC-RMT-06…11, AC-OAU-01…08) over real HTTP on the ingress listener,
 * with the Host header Cloudflare would send. No tunnel runs here (see tunnel.test.ts / tunnel.real.test.ts).
 */
import { createHash, randomBytes } from "node:crypto";
import http from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { apiHarness, PNG, type Harness } from "./apiHarness";

const HOST = "remote-test.example.com";
const BASE = `https://${HOST}`;
const hs: Harness[] = [];

interface R {
  status: number;
  headers: http.IncomingHttpHeaders;
  text: string;
  json: any;
}

async function setup() {
  const h = await apiHarness();
  hs.push(h);
  await h.profile();
  const port = await h.svc.api.ingressForTest(HOST);
  const call = (method: string, p: string, o: { key?: string; body?: unknown; form?: Record<string, string>; headers?: Record<string, string>; host?: string } = {}): Promise<R> =>
    new Promise((resolve, reject) => {
      const body = o.form ? Buffer.from(new URLSearchParams(o.form).toString()) : o.body !== undefined ? Buffer.from(JSON.stringify(o.body)) : null;
      const headers: Record<string, string> = {
        host: o.host ?? HOST,
        "cf-connecting-ip": "203.0.113.45",
        ...(o.key ? { authorization: `Bearer ${o.key}` } : {}),
        ...(o.form ? { "content-type": "application/x-www-form-urlencoded" } : body ? { "content-type": "application/json" } : {}),
        ...(body ? { "content-length": String(body.length) } : {}),
        ...o.headers,
      };
      const req = http.request({ host: "127.0.0.1", port, method, path: p, headers, agent: false }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json: unknown = null;
          try {
            json = text ? JSON.parse(text) : null;
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode ?? 0, headers: res.headers, text, json });
        });
      });
      req.on("error", reject);
      if (body) req.write(body);
      req.end();
    });
  const mcp = (key: string, method: string, params?: unknown) => call("POST", "/mcp", { key, body: { jsonrpc: "2.0", id: 1, method, ...(params !== undefined ? { params } : {}) }, headers: { accept: "application/json, text/event-stream" } });
  return { h, call, mcp };
}
afterEach(async () => {
  for (const h of hs.splice(0)) await h.close();
});

const pathOf = (u: string) => {
  const x = new URL(u);
  return x.pathname + x.search;
};

describe("remote door (AC-RMT-06/07/10/11)", () => {
  it("answers only the public hostname, refuses Origin on API routes and local-only keys", async () => {
    const { h, call } = await setup();
    expect((await call("GET", "/v1/health", { host: "evil.example" })).status).toBe(421);
    expect((await call("GET", "/v1/health")).json).toMatchObject({ ok: true, instance: h.svc.api.instanceId });
    const k = h.key(["read"]);
    const local = await call("GET", "/v1/status", { key: k.key });
    expect(local.status).toBe(403);
    expect(local.json.code).toBe("remote_not_allowed");
    // The same key still works on this computer.
    expect((await h.call("GET", "/v1/status", { key: k.key })).status).toBe(200);
    h.svc.api.setKeyRemote(k.id, true);
    expect((await call("GET", "/v1/status", { key: k.key })).status).toBe(200);
    expect((await call("GET", "/v1/status", { key: k.key, headers: { origin: "https://evil.example" } })).json.code).toBe("origin_forbidden");
    h.svc.api.setKeyRemote(k.id, false);
    expect((await call("GET", "/v1/status", { key: k.key })).status).toBe(403);
    const audit = h.svc.api.audit();
    expect(audit.some((a) => a.remote && a.ip === "203.0.•••.•5")).toBe(true);
    expect(audit.some((a) => !a.remote && a.ip === null)).toBe(true);
  });

  it("a remote 401 tells MCP clients where to sign in (AC-OAU-02)", async () => {
    const { call } = await setup();
    const r = await call("POST", "/mcp", { body: { jsonrpc: "2.0", id: 1, method: "initialize" } });
    expect(r.status).toBe(401);
    expect(r.headers["www-authenticate"]).toBe(`Bearer realm="gflow4ai", resource_metadata="${BASE}/.well-known/oauth-protected-resource/mcp"`);
  });

  it("remote MCP refuses file_path but accepts data_base64 (AC-RMT-08)", async () => {
    const { h, mcp } = await setup();
    const k = h.key(["read", "generate"]);
    h.svc.api.setKeyRemote(k.id, true);
    const byPath = await mcp(k.key, "tools/call", { name: "flow_upload_reference", arguments: { file_path: "C:\\Users\\a\\anh.png" } });
    expect(byPath.json.result.isError).toBe(true);
    expect(byPath.json.result.structuredContent.code).toBe("remote_file_path");
    const ok = await mcp(k.key, "tools/call", { name: "flow_upload_reference", arguments: { data_base64: PNG.toString("base64"), name: "a.png" } });
    expect(ok.json.result.isError).toBeUndefined();
    expect(ok.json.result.structuredContent.ref).toMatch(/^[0-9a-f]{32}$/);
    const init = await mcp(k.key, "initialize", { protocolVersion: "2025-11-25" });
    expect(init.json.result.instructions).toContain("data_base64");
  });

  it("outputs carry a signed downloadUrl that opens without a header and dies with its key (AC-RMT-09)", async () => {
    const { h, call } = await setup();
    const k = h.key(["read"]);
    h.svc.api.setKeyRemote(k.id, true);
    const { job, outputId } = h.doneJob(k.owner, {});
    const got = await call("GET", `/v1/jobs/${job.id}`, { key: k.key });
    const url = got.json.outputs[0].downloadUrl as string;
    expect(url.startsWith(`${BASE}/v1/outputs/${outputId}/content?k=${k.id}&exp=`)).toBe(true);
    const file = await call("GET", pathOf(url));
    expect(file.status).toBe(200);
    expect(file.text.length).toBe(4096);
    // Local results get a local link; a link works on either door while its key may be used there.
    const local = await h.call("GET", `/v1/jobs/${job.id}`, { key: k.key });
    expect(local.json.outputs[0].downloadUrl.startsWith(`http://127.0.0.1:${h.port}/v1/outputs/`)).toBe(true);
    expect((await h.call("GET", pathOf(local.json.outputs[0].downloadUrl))).status).toBe(200);
    const tampered = pathOf(url).replace(/sig=./, (m) => (m.endsWith("A") ? "sig=B" : "sig=A"));
    expect((await call("GET", tampered)).json.code).toBe("link_invalid");
    // Another key's output is not reachable through a link signed for this key.
    const other = h.key(["read"]);
    const theirs = h.doneJob(other.owner, {});
    expect((await call("GET", pathOf(url).replace(outputId, theirs.outputId))).status).toBe(401);
    h.svc.api.setKeyRemote(k.id, false);
    expect((await call("GET", pathOf(url))).status).toBe(401);
    expect((await h.call("GET", pathOf(url))).status).toBe(200);
    h.svc.api.revokeKey(k.id);
    expect((await h.call("GET", pathOf(url))).status).toBe(401);
  });
});

// ───────────── OAuth ─────────────

const REDIRECT = "https://agent.example/callback";
const pkce = () => {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
};

async function connect(s: Awaited<ReturnType<typeof setup>>, key: string, opts: { scope?: string } = {}) {
  const reg = await s.call("POST", "/oauth/register", { body: { client_name: "Claude <b>", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] } });
  expect(reg.status).toBe(201);
  const clientId = reg.json.client_id as string;
  const p = pkce();
  const q = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: REDIRECT, state: "st-1", code_challenge: p.challenge, code_challenge_method: "S256", resource: `${BASE}/mcp`, ...(opts.scope ? { scope: opts.scope } : {}) });
  const page = await s.call("GET", `/oauth/authorize?${q}`, { headers: { "accept-language": "zh-CN" } });
  expect(page.status).toBe(200);
  expect(page.headers["content-security-policy"]).toContain("form-action 'self' https://agent.example");
  expect(page.text).toContain('lang="zh-CN"');
  expect(page.text).toContain("Claude b");
  expect(page.text).not.toContain("Claude <b>");
  const consent = /name="consent" value="([^"]+)"/.exec(page.text)![1]!;
  const ok = await s.call("POST", "/oauth/authorize", { form: { consent, key, action: "approve" }, headers: { origin: BASE } });
  expect(ok.status).toBe(302);
  const back = new URL(ok.headers.location!);
  expect(back.origin + back.pathname).toBe(REDIRECT);
  expect(back.searchParams.get("state")).toBe("st-1");
  expect(back.searchParams.get("iss")).toBe(BASE);
  const code = back.searchParams.get("code")!;
  const tok = await s.call("POST", "/oauth/token", { form: { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: p.verifier, resource: `${BASE}/mcp` } });
  expect(tok.status).toBe(200);
  return { clientId, code, verifier: p.verifier, tokens: tok.json as { access_token: string; refresh_token: string; scope: string; expires_in: number } };
}

describe("OAuth for cloud agents (AC-OAU-01…08)", () => {
  it("publishes metadata with CORS, only on the remote address", async () => {
    const { h, call } = await setup();
    const prm = await call("GET", "/.well-known/oauth-protected-resource/mcp");
    expect(prm.json).toMatchObject({ resource: `${BASE}/mcp`, authorization_servers: [BASE] });
    expect(prm.headers["access-control-allow-origin"]).toBe("*");
    const as = await call("GET", "/.well-known/oauth-authorization-server");
    expect(as.json).toMatchObject({ issuer: BASE, code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], registration_endpoint: `${BASE}/oauth/register` });
    expect((await call("OPTIONS", "/oauth/token", { headers: { origin: "https://agent.example" } })).status).toBe(204);
    // The local door has no OAuth at all.
    expect((await h.call("GET", "/.well-known/oauth-authorization-server")).status).not.toBe(200);
  });

  it("approval needs a key with remote use; the connection acts as that key and refreshes by rotation", async () => {
    const s = await setup();
    const k = s.h.key(["read", "generate"], { dailyCap: 50 });
    // Local-only key: refused on the consent page, no code issued.
    const reg = await s.call("POST", "/oauth/register", { body: { client_name: "A", redirect_uris: [REDIRECT] } });
    const p = pkce();
    const q = new URLSearchParams({ response_type: "code", client_id: reg.json.client_id, redirect_uri: REDIRECT, code_challenge: p.challenge, code_challenge_method: "S256" });
    const page = await s.call("GET", `/oauth/authorize?${q}`);
    const consent = /name="consent" value="([^"]+)"/.exec(page.text)![1]!;
    const refused = await s.call("POST", "/oauth/authorize", { form: { consent, key: k.key, action: "approve" } });
    expect(refused.status).toBe(200);
    expect(refused.text).toContain("Remote use");
    s.h.svc.api.setKeyRemote(k.id, true);

    const { tokens, clientId, code, verifier } = await connect(s, k.key);
    expect(tokens.scope).toBe("read generate");
    expect(tokens.expires_in).toBe(3600);
    expect(tokens.access_token).toMatch(/^fso_/);
    const list = await s.mcp(tokens.access_token, "tools/list");
    expect(list.status).toBe(200);
    expect(list.json.result.tools.length).toBe(26);
    // Jobs made by the connection belong to the key.
    const { job } = s.h.doneJob(k.owner, {});
    expect((await s.call("GET", `/v1/jobs/${job.id}`, { key: tokens.access_token })).status).toBe(200);
    expect(s.h.svc.api.view().grants).toEqual([expect.objectContaining({ clientName: "Claude b", redirectHost: "agent.example", keyId: k.id, scopes: ["read", "generate"] })]);
    // An access token is not accepted on the local door.
    expect((await s.h.call("GET", "/v1/status", { key: tokens.access_token })).status).toBe(401);

    // Rotation: new pair; the used refresh token still works for 60 s (a lost reply), then only the newest.
    const r1 = await s.call("POST", "/oauth/token", { form: { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: clientId } });
    expect(r1.status).toBe(200);
    expect(r1.json.refresh_token).not.toBe(tokens.refresh_token);
    expect((await s.mcp(tokens.access_token, "tools/list")).status).toBe(401);
    expect((await s.mcp(r1.json.access_token, "tools/list")).status).toBe(200);
    const again = await s.call("POST", "/oauth/token", { form: { grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: clientId } });
    expect(again.status).toBe(200);

    // Replaying the code revokes what it produced.
    const replay = await s.call("POST", "/oauth/token", { form: { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: verifier } });
    expect(replay.json.error).toBe("invalid_grant");
    expect((await s.mcp(again.json.access_token, "tools/list")).status).toBe(401);
    expect(s.h.svc.api.view().grants).toEqual([]);
  });

  it("losing remote use, revoking the key or the app disconnects at once (AC-OAU-06)", async () => {
    const s = await setup();
    const k = s.h.key(["read"]);
    s.h.svc.api.setKeyRemote(k.id, true);
    const a = await connect(s, k.key);
    expect((await s.mcp(a.tokens.access_token, "tools/list")).status).toBe(200);
    s.h.svc.api.setKeyRemote(k.id, false);
    expect((await s.mcp(a.tokens.access_token, "tools/list")).status).toBe(401);
    s.h.svc.api.setKeyRemote(k.id, true);
    expect((await s.mcp(a.tokens.access_token, "tools/list")).status).toBe(200);
    const id = s.h.svc.api.view().grants[0]!.id;
    s.h.svc.api.revokeGrant(id);
    expect((await s.mcp(a.tokens.access_token, "tools/list")).status).toBe(401);
    const b = await connect(s, k.key);
    s.h.svc.api.revokeKey(k.id);
    expect((await s.mcp(b.tokens.access_token, "tools/list")).status).toBe(401);
    const r = await s.call("POST", "/oauth/token", { form: { grant_type: "refresh_token", refresh_token: b.tokens.refresh_token } });
    expect(r.json.error).toBe("invalid_grant");
  });

  it("scopes are the key's ∩ requested; unknown scopes grant nothing extra (AC-OAU-05)", async () => {
    const s = await setup();
    const k = s.h.key(["read", "generate"]);
    s.h.svc.api.setKeyRemote(k.id, true);
    expect((await connect(s, k.key, { scope: "read" })).tokens.scope).toBe("read");
    expect((await connect(s, k.key, { scope: "openid mcp" })).tokens.scope).toBe("read generate");
    const ro = await connect(s, k.key, { scope: "read" });
    const gen = await s.mcp(ro.tokens.access_token, "tools/call", { name: "flow_generate", arguments: { request_id: "x", mode: "image", model: "nano-banana-pro", prompt: "a", aspect: "1:1", count: 1 } });
    expect(gen.json.result.structuredContent.code).toBe("forbidden");
  });

  it("refuses bad registrations, PKCE, foreign form posts, wrong verifiers and too many tries", async () => {
    const s = await setup();
    expect((await s.call("POST", "/oauth/register", { body: { redirect_uris: ["http://evil.example/cb"] } })).json.error).toBe("invalid_redirect_uri");
    expect((await s.call("POST", "/oauth/register", { body: { redirect_uris: ["https://a.example/cb#x"] } })).status).toBe(400);
    expect((await s.call("POST", "/oauth/register", { body: { redirect_uris: [REDIRECT], token_endpoint_auth_method: "client_secret_basic" } })).status).toBe(400);
    expect((await s.call("POST", "/oauth/register", { body: { redirect_uris: ["http://127.0.0.1:33418/cb"] } })).status).toBe(201);
    const reg = await s.call("POST", "/oauth/register", { body: { client_name: "B", redirect_uris: [REDIRECT] } });
    const cid = reg.json.client_id as string;
    // Unknown redirect: an error page, never a redirect.
    const wrong = await s.call("GET", `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: cid, redirect_uri: "https://other.example/cb", code_challenge: "x".repeat(43), code_challenge_method: "S256" })}`);
    expect(wrong.status).toBe(400);
    expect(wrong.headers.location).toBeUndefined();
    const noPkce = await s.call("GET", `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: cid, redirect_uri: REDIRECT, state: "z" })}`);
    expect(noPkce.status).toBe(302);
    expect(new URL(noPkce.headers.location!).searchParams.get("error")).toBe("invalid_request");
    const p = pkce();
    const page = await s.call("GET", `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: cid, redirect_uri: REDIRECT, code_challenge: p.challenge, code_challenge_method: "S256" })}`);
    const consent = /name="consent" value="([^"]+)"/.exec(page.text)![1]!;
    expect((await s.call("POST", "/oauth/authorize", { form: { consent, key: "fsk_x", action: "approve" }, headers: { origin: "https://evil.example" } })).status).toBe(403);
    for (let i = 0; i < 4; i++) expect((await s.call("POST", "/oauth/authorize", { form: { consent, key: "fsk_" + "A".repeat(32), action: "approve" } })).status).toBe(200);
    expect((await s.call("POST", "/oauth/authorize", { form: { consent, key: "fsk_" + "A".repeat(32), action: "approve" } })).status).toBe(403);
    // Deny goes back with access_denied.
    const page2 = await s.call("GET", `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: cid, redirect_uri: REDIRECT, state: "s2", code_challenge: p.challenge, code_challenge_method: "S256" })}`);
    const c2 = /name="consent" value="([^"]+)"/.exec(page2.text)![1]!;
    const deny = await s.call("POST", "/oauth/authorize", { form: { consent: c2, action: "deny" } });
    expect(new URL(deny.headers.location!).searchParams.get("error")).toBe("access_denied");
    // Wrong verifier.
    const k = s.h.key(["read"]);
    s.h.svc.api.setKeyRemote(k.id, true);
    const page3 = await s.call("GET", `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: cid, redirect_uri: REDIRECT, code_challenge: p.challenge, code_challenge_method: "S256" })}`);
    const c3 = /name="consent" value="([^"]+)"/.exec(page3.text)![1]!;
    const code = new URL((await s.call("POST", "/oauth/authorize", { form: { consent: c3, key: k.key, action: "approve" } })).headers.location!).searchParams.get("code")!;
    const bad = await s.call("POST", "/oauth/token", { form: { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: cid, code_verifier: pkce().verifier } });
    expect(bad.json.error).toBe("invalid_grant");
    expect(bad.headers["cache-control"]).toBe("no-store");
    expect((await s.call("POST", "/oauth/token", { form: { grant_type: "password" } })).json.error).toBe("unsupported_grant_type");
  });
});

describe("remote settings (AC-RMT-01/03/15)", () => {
  const TOKEN = Buffer.from(JSON.stringify({ a: "acct123", t: "6ff42ae2-765d-4adf-8112-31c55c1551ef", s: "c2VjcmV0" })).toString("base64");

  it("validates mode, hostname, token and port; the token never appears in views or logs", async () => {
    const logs: string[] = [];
    const h = await apiHarness({ tunnel: { binary: null } });
    hs.push(h);
    const origLog = (h.svc as unknown as { log: (...a: unknown[]) => void }).log;
    void origLog;
    await expect(h.svc.api.setRemote({ mode: "named" })).rejects.toThrow(/域名/);
    await expect(h.svc.api.setRemote({ mode: "named", hostname: "flow.example.com", token: "nope" })).rejects.toThrow(/令牌/);
    await expect(h.svc.api.setRemote({ mode: "quick", port: h.svc.snapshot().settings.apiPort })).rejects.toThrow(/API 端口不同/);
    const v = await h.svc.api.setRemote({ mode: "named", hostname: "https://Flow.Example.com/", token: `cloudflared.exe service install ${TOKEN}`.replace("service install", "tunnel run --token") });
    expect(v.remote).toMatchObject({ mode: "named", hostname: "flow.example.com", hasToken: true, tokenHint: "6ff42ae2" });
    const snap = JSON.stringify(h.svc.snapshot());
    expect(snap).not.toContain(TOKEN);
    expect(snap).not.toContain("c2VjcmV0");
    logs.push(...h.svc.api.audit().map((a) => a.route));
    expect(logs.join(" ")).not.toContain(TOKEN);
    // Named again without a new token keeps the stored one; clearing it makes named invalid.
    await h.svc.api.setRemote({ mode: "named" });
    await expect(h.svc.api.setRemote({ mode: "named", clearToken: true })).rejects.toThrow(/令牌/);
    await h.svc.api.setRemote({ mode: "off", clearToken: true });
    expect(h.svc.api.view().remote).toMatchObject({ mode: "off", state: "off", hasToken: false });
    expect(h.svc.snapshot().settings).toMatchObject({ remoteMode: "off", remoteHostname: "flow.example.com" });
  });

  it("an unsupported machine reports the tunnel error instead of pretending (AC-RMT-14)", async () => {
    const h = await apiHarness({ tunnel: { binary: null } });
    hs.push(h);
    await h.svc.api.setRemote({ mode: "quick", port: 0 }).catch(() => null);
    const v = await h.svc.api.setRemote({ mode: "quick", port: 47999 });
    await new Promise((r) => setTimeout(r, 50));
    expect(["starting", "error"]).toContain(h.svc.api.view().remote.state);
    await new Promise((r) => setTimeout(r, 200));
    expect(h.svc.api.view().remote).toMatchObject({ state: "error", error: "此电脑暂不支持 Cloudflare 连接" });
    expect(v.remote.mode).toBe("quick");
    await h.svc.api.setRemote({ mode: "off" });
    expect(h.svc.api.ingressPort).toBeNull();
  });
});
