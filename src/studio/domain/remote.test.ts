/** Remote access rules (docs/build-2.3/spec.md AC-RMT-*, AC-OAU-*). */
import { describe, expect, it } from "vitest";
import { translateZh } from "../ui/i18n";
import {
  checkRemotePort,
  cleanClientName,
  grantScopes,
  guardRemote,
  isOAuthPath,
  maskIp,
  parseTunnelToken,
  REMOTE_MODE_HINT,
  REMOTE_MODE_LABEL,
  REMOTE_PORT_DEFAULT,
  REMOTE_STATE_LABEL,
  remoteClientSnippets,
  resourceAllowed,
  TUNNEL_MSG,
  TUNNEL_RESTART_DELAYS_SEC,
  validateHostname,
  validRedirectUri,
} from "./remote";

const tok = (o: unknown) => btoa(JSON.stringify(o));
const GOOD = tok({ a: "0123abcd", t: "6FF42AE2-765D-4ADF-8112-31C55C1551EF", s: "c2VjcmV0" });

describe("hostname (AC-RMT-15)", () => {
  it("accepts a domain or a pasted URL and lowercases it", () => {
    expect(validateHostname("Flow.Example.com")).toEqual({ ok: true, value: "flow.example.com" });
    expect(validateHostname(" https://flow.example.com/ ")).toEqual({ ok: true, value: "flow.example.com" });
    expect(validateHostname("a-b.c.example.co.uk")).toEqual({ ok: true, value: "a-b.c.example.co.uk" });
  });
  it("refuses IPs, ports, paths, single labels and quick-link addresses", () => {
    for (const bad of ["", "localhost", "1.2.3.4", "flow.example.com:8443", "flow.example.com/mcp", "-a.example.com", "a..example.com", "x.trycloudflare.com", "user@flow.example.com", "flow.example.123"]) expect(validateHostname(bad).ok, bad).toBe(false);
    expect(validateHostname("x.trycloudflare.com")).toMatchObject({ error: "trycloudflare.com 地址属于临时链接 — 请选择 Cloudflare 临时链接模式" });
  });
});

describe("tunnel token (AC-RMT-03/15)", () => {
  it("reads the token, or the whole command copied from Cloudflare", () => {
    expect(parseTunnelToken(GOOD)).toEqual({ ok: true, token: GOOD, tunnelId: "6ff42ae2-765d-4adf-8112-31c55c1551ef" });
    expect(parseTunnelToken(`cloudflared.exe tunnel run --token ${GOOD}`)).toMatchObject({ ok: true, token: GOOD });
    expect(parseTunnelToken(`sudo cloudflared service install ${GOOD}`).ok).toBe(false);
    expect(parseTunnelToken(`"${GOOD}"`)).toMatchObject({ ok: true, token: GOOD });
  });
  it("refuses anything that is not a connector token", () => {
    expect(parseTunnelToken("")).toMatchObject({ ok: false, error: "请粘贴来自 Cloudflare 的隧道令牌" });
    for (const bad of ["abc", tok({ a: "x", t: "not-a-uuid", s: "y" }), tok({ a: "x", t: "6ff42ae2-765d-4adf-8112-31c55c1551ef" }), "eyJ<script>", "x".repeat(5000)]) expect(parseTunnelToken(bad).ok, bad.slice(0, 20)).toBe(false);
  });
});

describe("ports and timings", () => {
  it("the receiving port defaults to 47832 and never equals the API port", () => {
    expect(REMOTE_PORT_DEFAULT).toBe(47832);
    expect(checkRemotePort(47832, 47831)).toBeNull();
    expect(checkRemotePort(47831, 47831)).toBe("远程接收端口必须与 API 端口不同");
    expect(checkRemotePort(80, 47831)).not.toBeNull();
  });
  it("restarts back off 2/5/15/30/60 s, five attempts (AC-RMT-05)", () => {
    expect([...TUNNEL_RESTART_DELAYS_SEC]).toEqual([2, 5, 15, 30, 60]);
  });
});

describe("ingress guard (AC-RMT-06/11)", () => {
  const H = "flow.example.com";
  it("needs a known public hostname and the matching Host header", () => {
    expect(guardRemote({ host: H }, null, "api")).toMatchObject({ status: 503, code: "remote_offline" });
    expect(guardRemote({ host: "evil.example" }, H, "api")).toMatchObject({ status: 421, code: "host_mismatch" });
    expect(guardRemote({ host: "FLOW.example.com:443" }, H, "api")).toBeNull();
    expect(guardRemote({}, H, "oauth")).toMatchObject({ status: 421 });
  });
  it("refuses Origin on API routes, allows it on OAuth routes", () => {
    expect(guardRemote({ host: H, origin: "https://claude.ai" }, H, "api")).toMatchObject({ status: 403, code: "origin_forbidden" });
    expect(guardRemote({ host: H, origin: "https://claude.ai" }, H, "oauth")).toBeNull();
  });
  it("knows which paths belong to OAuth", () => {
    for (const p of ["/oauth/token", "/oauth/register", "/.well-known/oauth-authorization-server", "/.well-known/oauth-protected-resource/mcp", "/.well-known/openid-configuration"]) expect(isOAuthPath(p), p).toBe(true);
    for (const p of ["/mcp", "/v1/status", "/.well-known/security.txt"]) expect(isOAuthPath(p), p).toBe(false);
  });
});

describe("audit IP masking (AC-RMT-10)", () => {
  it("keeps only enough to recognise a caller", () => {
    expect(maskIp("203.0.113.45")).toBe("203.0.•••.•5");
    expect(maskIp("::ffff:198.51.100.7")).toBe("198.51.•••.•7");
    expect(maskIp("2001:db8:85a3::8a2e:370:7334")).toBe("2001:db8:•••");
    expect(maskIp("")).toBeNull();
    expect(maskIp("garbage")).toBeNull();
  });
});

describe("OAuth rules (AC-OAU-03/05/07)", () => {
  it("redirects must be https, or http back to this machine, without fragments or credentials", () => {
    for (const ok of ["https://claude.ai/api/mcp/auth_callback", "https://chatgpt.com/connector_platform_oauth_redirect", "http://127.0.0.1:33418/callback", "http://localhost:6274/oauth/callback"]) expect(validRedirectUri(ok), ok).toBe(true);
    for (const bad of ["http://evil.example/cb", "https://a.example/cb#x", "https://u:p@a.example/cb", "javascript:alert(1)", "ftp://a.example", "https://a.example/" + "x".repeat(600), 'https://a.example/"x']) expect(validRedirectUri(bad), bad.slice(0, 30)).toBe(false);
  });
  it("scopes are the key's ∩ requested; unknown scopes narrow nothing", () => {
    expect(grantScopes(null, ["read", "generate"])).toEqual(["read", "generate"]);
    expect(grantScopes("read", ["read", "generate"])).toEqual(["read"]);
    expect(grantScopes("openid mcp offline_access", ["read"])).toEqual(["read"]);
    expect(grantScopes("characters", ["read", "generate"])).toEqual([]);
    expect(grantScopes("read,generate characters", ["read", "generate", "characters"])).toEqual(["read", "generate", "characters"]);
  });
  it("the resource indicator must be this server or its MCP endpoint", () => {
    const B = "https://flow.example.com";
    expect(resourceAllowed(undefined, B)).toBe(true);
    expect(resourceAllowed(`${B}/mcp`, B)).toBe(true);
    expect(resourceAllowed(`${B}/`, B)).toBe(true);
    expect(resourceAllowed("https://other.example/mcp", B)).toBe(false);
  });
  it("client names are one plain line", () => {
    expect(cleanClientName('Claude <img src=x onerror="a">')).toBe("Claude img src=x onerror= a");
    expect(cleanClientName("")).toBe("Agent 应用");
    expect(cleanClientName("x".repeat(100))).toHaveLength(60);
  });
});

describe("snippets", () => {
  it("carry the MCP address and the key header", () => {
    const s = remoteClientSnippets("https://flow.example.com", "fsk_X");
    expect(s.mcpUrl).toBe("https://flow.example.com/mcp");
    expect(JSON.parse(s.json)).toEqual({ mcpServers: { gflow4ai: { url: "https://flow.example.com/mcp", headers: { Authorization: "Bearer fsk_X" } } } });
    expect(s.claudeCode).toContain("--transport http gflow4ai https://flow.example.com/mcp");
  });
});

describe("English for every remote message", () => {
  it("translates labels and tunnel messages", () => {
    const all = [...Object.values(REMOTE_STATE_LABEL), ...Object.values(REMOTE_MODE_LABEL), ...Object.values(REMOTE_MODE_HINT), ...Object.values(TUNNEL_MSG)];
    for (const zh of all) expect(translateZh(zh), zh).not.toBe(zh);
    expect(translateZh(`${TUNNEL_MSG.gaveUp} (${TUNNEL_MSG.noEdge})`)).toBe("The connection stopped 5 times in a row — click Try again (Could not reach Cloudflare — the network may block outgoing connections (port 7844))");
    expect(translateZh(`${TUNNEL_MSG.portBusy} (47832)`)).toBe("The remote receiving port is busy — choose another port (47832)");
    expect(translateZh(TUNNEL_MSG.verify.replace("<接收端口>", "47832"))).toBe("The tunnel is running but the public address does not answer as this app — check that the Public Hostname points to http://127.0.0.1:47832");
  });
});
