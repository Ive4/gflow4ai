import { describe, expect, it } from "vitest";
import {
  API_KEY_LENGTH,
  API_KEY_RE,
  capAdmission,
  canonicalJson,
  checkPort,
  decodeCursor,
  encodeCursor,
  guardRequest,
  keyIdOfOwner,
  keyVisiblePrefix,
  localPathProblem,
  mcpClaudeCodeStdioCommand,
  mcpClientConfig,
  mcpStdioConfig,
  ownerOfKey,
  RateLimiter,
  routeTemplate,
  validateKeyDraft,
  waitSeconds,
} from "./apiRules";

describe("guardRequest (AC-API-02, AC-MCP-04)", () => {
  it("refuses any Origin with 403, even a loopback one", () => {
    expect(guardRequest({ origin: "https://evil.example", host: "127.0.0.1:47831" }, 47831)).toMatchObject({ status: 403, code: "origin_forbidden" });
    expect(guardRequest({ origin: "http://127.0.0.1:47831", host: "127.0.0.1:47831" }, 47831)?.status).toBe(403);
    expect(guardRequest({ origin: "null", host: "127.0.0.1:47831" }, 47831)?.status).toBe(403);
  });

  it("refuses a Host that is not 127.0.0.1/localhost with our port with 421", () => {
    expect(guardRequest({ host: "192.168.1.5:47831" }, 47831)).toMatchObject({ status: 421, code: "host_mismatch" });
    expect(guardRequest({ host: "127.0.0.1:9999" }, 47831)?.status).toBe(421);
    expect(guardRequest({ host: "evil.example" }, 47831)?.status).toBe(421);
    expect(guardRequest({}, 47831)?.status).toBe(421);
  });

  it("lets plain local calls through", () => {
    expect(guardRequest({ host: "127.0.0.1:47831" }, 47831)).toBeNull();
    expect(guardRequest({ host: "LOCALHOST:47831" }, 47831)).toBeNull();
  });
});

describe("keys", () => {
  it("are fsk_ + 32 base62 characters (36 in total) and show 8 characters afterwards", () => {
    expect(API_KEY_LENGTH).toBe(36);
    expect(API_KEY_RE.test(`fsk_${"aZ09".repeat(8)}`)).toBe(true);
    expect(API_KEY_RE.test(`fsk_${"a".repeat(31)}`)).toBe(false);
    expect(API_KEY_RE.test(`fsk_${"a".repeat(31)}-`)).toBe(false);
    expect(keyVisiblePrefix(`fsk_7Qx2${"a".repeat(28)}`)).toBe("fsk_7Qx2");
    expect(ownerOfKey("k1")).toBe("key:k1");
    expect(keyIdOfOwner("key:k1")).toBe("k1");
    expect(keyIdOfOwner("ui")).toBeNull();
  });

  it("need a unique name, at least one known scope and a daily cap 0–100000", () => {
    expect(validateKeyDraft({ name: "  n8n  ", scopes: ["generate", "read", "read"], dailyCap: 200 })).toEqual({ ok: true, value: { name: "n8n", scopes: ["read", "generate"], dailyCap: 200, remote: false } });
    // Remote use is off unless asked for explicitly (docs/build-2.3 AC-RMT-07).
    expect(validateKeyDraft({ name: "cloud", scopes: ["read"], dailyCap: 0, remote: true })).toMatchObject({ ok: true, value: { remote: true } });
    expect(validateKeyDraft({ name: "cloud2", scopes: ["read"], dailyCap: 0, remote: "yes" as unknown as boolean })).toMatchObject({ ok: true, value: { remote: false } });
    const bad = validateKeyDraft({ name: "N8N", scopes: [], dailyCap: -1 }, ["n8n"]);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["dailyCap", "name", "scopes"]);
    expect(validateKeyDraft({ name: "x", scopes: ["admin"], dailyCap: 0 }).ok).toBe(false);
    expect(validateKeyDraft({ name: "x", scopes: ["read"], dailyCap: 100_001 }).ok).toBe(false);
  });
});

describe("capAdmission (AC-API-09)", () => {
  it("refuses a 10-credit job when 95 of 100 are used, allows it at 90, and 0 means no cap", () => {
    expect(capAdmission(100, 95, 10)).toEqual({ spent: 95, cap: 100, need: 10 });
    expect(capAdmission(100, 90, 10)).toBeNull();
    expect(capAdmission(0, 99_999, 100)).toBeNull();
  });
});

describe("RateLimiter (AC-API-10)", () => {
  it("allows 60 calls a minute per key; the 61st gets Retry-After until the oldest leaves the window", () => {
    const rl = new RateLimiter(60, 60_000);
    for (let i = 0; i < 60; i++) expect(rl.take("k", 1000 + i * 100).ok).toBe(true);
    const r = rl.take("k", 7000);
    expect(r).toEqual({ ok: false, retryAfterSec: 54 });
    expect(rl.take("other", 7000).ok).toBe(true);
    expect(rl.take("k", 61_001).ok).toBe(true);
  });
});

describe("helpers", () => {
  it("hash the same body the same way whatever the key order", () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: undefined } })).toBe('{"a":{"d":[1,{"x":1,"y":2}]},"b":1}');
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
  });

  it("round-trip list cursors and reject junk", () => {
    const id = "0b7c1d2e-3f40-4a5b-8c6d-7e8f9a0b1c2d";
    expect(decodeCursor(encodeCursor(1_762_000_000_000, id))).toEqual({ createdAt: 1_762_000_000_000, id });
    expect(decodeCursor("abc")).toBeNull();
    expect(decodeCursor("zz.' OR 1=1")).toBeNull();
  });

  it("cap long-polls at 50 s (AC-API-08)", () => {
    expect(waitSeconds("120")).toBe(50);
    expect(waitSeconds(90)).toBe(50);
    expect(waitSeconds("5")).toBe(5);
    expect(waitSeconds("-3")).toBe(0);
    expect(waitSeconds(undefined)).toBe(30);
  });

  it("log route templates, never ids", () => {
    expect(routeTemplate("/v1/jobs/0b7c1d2e-3f40-4a5b-8c6d-7e8f9a0b1c2d/wait")).toBe("/v1/jobs/{id}/wait");
    expect(routeTemplate("/v1/jobs/0b7c1d2e-3f40-4a5b-8c6d-7e8f9a0b1c2d/retry")).toBe("/v1/jobs/{id}/retry");
    expect(routeTemplate("/v1/profiles")).toBe("/v1/profiles");
    expect(routeTemplate("/v1/outputs")).toBe("/v1/outputs");
    expect(routeTemplate("/v1/outputs/abc")).toBe("/v1/outputs/{id}");
    expect(routeTemplate("/v1/outputs/abc/extend/")).toBe("/v1/outputs/{id}/extend");
    expect(routeTemplate("/v1/outputs/abc/reference")).toBe("/v1/outputs/{id}/reference");
    expect(routeTemplate("/v1/outputs/abc/redownload")).toBe("/v1/outputs/{id}/redownload");
    expect(routeTemplate("/v1/outputs/abc/clean-logo")).toBe("/v1/outputs/{id}/clean-logo");
    expect(routeTemplate("/v1/characters/sync")).toBe("/v1/characters/sync");
    expect(routeTemplate("/v1/characters/sync/")).toBe("/v1/characters/sync");
    expect(routeTemplate("/v1/characters/c-123")).toBe("/v1/characters/{id}");
    expect(routeTemplate("/v1/characters/sync2")).toBe("/v1/characters/{id}");
    expect(routeTemplate("/etc/passwd")).toBe("(其他)");
  });

  it("check ports and build the MCP client configs (HTTP and stdio)", () => {
    expect(checkPort(47831)).toBeNull();
    expect(checkPort(80)).not.toBeNull();
    expect(checkPort(70000)).not.toBeNull();
    expect(checkPort(4.5)).not.toBeNull();
    const cfg = JSON.parse(mcpClientConfig(47831));
    expect(cfg.mcpServers["flow-studio"]).toEqual({ type: "http", url: "http://127.0.0.1:47831/mcp", headers: { Authorization: "Bearer fsk_…" } });

    const stdioDefault = JSON.parse(mcpStdioConfig({ port: 47831 }));
    expect(stdioDefault.mcpServers["flow-studio"]).toEqual({
      command: "node",
      args: ["<path-to>/mcp-stdio.mjs"],
      env: { GFLOW_API_URL: "http://127.0.0.1:47831", GFLOW_API_KEY: "fsk_…" },
    });

    const stdioCustom = JSON.parse(mcpStdioConfig({ port: 49000, scriptPath: "C:\\Program Files\\GFlow4AI\\mcp-stdio.mjs", key: "fsk_secret123" }));
    expect(stdioCustom.mcpServers["flow-studio"]).toEqual({
      command: "node",
      args: ["C:\\Program Files\\GFlow4AI\\mcp-stdio.mjs"],
      env: { GFLOW_API_URL: "http://127.0.0.1:49000", GFLOW_API_KEY: "fsk_secret123" },
    });
    expect(stdioCustom.mcpServers["flow-studio"].args.join(" ")).not.toContain("fsk_secret123");

    const cli = mcpClaudeCodeStdioCommand({ port: 47831, scriptPath: "C:\\Program Files\\GFlow4AI\\mcp-stdio.mjs", key: "fsk_abc" });
    expect(cli).toBe('claude mcp add flow-studio -e GFLOW_API_URL=http://127.0.0.1:47831 -e GFLOW_API_KEY=fsk_abc -- node "C:\\Program Files\\GFlow4AI\\mcp-stdio.mjs"');
  });
});

describe("localPathProblem (TECH-02: MCP file_path never reaches the network)", () => {
  it("Windows: only drive-absolute paths; UNC, device namespaces, ADS and NUL are refused before any file access", () => {
    expect(localPathProblem("C:\\Users\\an\\image.png", "win32")).toBeNull();
    expect(localPathProblem("d:/media/clip.mp4", "win32")).toBeNull();
    for (const bad of ["\\\\attacker\\share\\a.png", "//attacker/share/a.png", "\\\\?\\UNC\\host\\s\\a.png", "\\\\?\\C:\\a.png", "\\\\.\\pipe\\x", "/\\host\\a.png"]) {
      expect(localPathProblem(bad, "win32")).toMatch(/网络路径或设备路径/);
    }
    expect(localPathProblem("image.png", "win32")).toMatch(/绝对路径/);
    expect(localPathProblem("C:image.png", "win32")).toMatch(/绝对路径/);
    expect(localPathProblem("\\Users\\a.png", "win32")).toMatch(/绝对路径/);
    expect(localPathProblem("C:\\a.png:secret", "win32")).toMatch(/备用数据流/);
    expect(localPathProblem("C:\\a.png::$DATA", "win32")).toMatch(/备用数据流/);
    expect(localPathProblem("C:\\a\0.png", "win32")).toBe("路径无效");
  });
  it("POSIX: absolute only, no //host", () => {
    expect(localPathProblem("/home/an/a.png", "linux")).toBeNull();
    expect(localPathProblem("a.png", "linux")).toMatch(/绝对路径/);
    expect(localPathProblem("//host/a.png", "linux")).toMatch(/绝对路径/);
  });
});
