import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Server } from "proxy-chain";
import { startForwarder, upstreamUrl, type Forwarder } from "../src/main/proxy/forwarder";
import { checkThroughForwarder } from "../src/main/proxy/check";

const cleanups: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!().catch(() => {});
});

async function target() {
  let hits = 0;
  const srv = http.createServer((_req, res) => {
    hits++;
    res.end("hello");
  });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  cleanups.push(() => new Promise((r) => srv.close(r)));
  return { port: (srv.address() as net.AddressInfo).port, hits: () => hits };
}

async function upstream(user: string, pass: string) {
  const seen: string[] = [];
  const srv = new Server({
    port: 0,
    host: "127.0.0.1",
    verbose: false,
    prepareRequestFunction: ({ username, password }) => {
      seen.push(`${username}:${password}`);
      return username === user && password === pass ? {} : { requestAuthentication: true, failMsg: "bad" };
    },
  });
  await srv.listen();
  cleanups.push(() => srv.close(true));
  return { port: srv.port, seen, close: () => srv.close(true) };
}

function viaProxy(proxyPort: number, url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: proxyPort, method: "GET", path: url, headers: { Host: new URL(url).host } }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

async function fwd(p: Parameters<typeof startForwarder>[0]): Promise<Forwarder> {
  const f = await startForwarder(p);
  cleanups.push(() => f.close());
  return f;
}

describe("loopback forwarder", () => {
  it("binds to loopback only and injects the upstream credentials", async () => {
    const t = await target();
    const up = await upstream("u1", "p@ss:w/rd");
    const f = await fwd({ scheme: "http", host: "127.0.0.1", port: up.port, username: "u1", password: "p@ss:w/rd" });
    expect(f.address).toBe(`127.0.0.1:${f.port}`);
    const r = await viaProxy(f.port, `http://127.0.0.1:${t.port}/x`);
    expect(r).toEqual({ status: 200, body: "hello" });
    expect(up.seen).toContain("u1:p@ss:w/rd");
    expect(t.hits()).toBe(1);
  });

  it("fails closed: no direct connection when the upstream is down", async () => {
    const t = await target();
    const up = await upstream("u", "p");
    const f = await fwd({ scheme: "http", host: "127.0.0.1", port: up.port, username: "u", password: "p" });
    await up.close();
    const r = await viaProxy(f.port, `http://127.0.0.1:${t.port}/x`);
    expect(r.status).toBeGreaterThanOrEqual(500);
    expect(t.hits()).toBe(0);
  });

  it("reports wrong credentials and unreachable proxies in plain language", async () => {
    const up = await upstream("u", "right");
    const bad = await fwd({ scheme: "http", host: "127.0.0.1", port: up.port, username: "u", password: "wrong" });
    const r1 = await checkThroughForwarder(bad.port, { timeoutMs: 5000 });
    expect(r1.ok).toBe(false);
    expect(r1.error).toContain("407");

    const dead = await fwd({ scheme: "http", host: "127.0.0.1", port: 9 });
    const r2 = await checkThroughForwarder(dead.port, { timeoutMs: 5000 });
    expect(r2.ok).toBe(false);
    expect(r2.error).toMatch(/từ chối kết nối|Không nối được/);
  });

  it("reads IP / country / time zone from inside the proxy tunnel, never from this machine's own connection", async () => {
    const fx = (n: string) => fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8");
    const cert = fx("flow-check.invalid.cert.pem");
    // The "IP service" answers only through the tunnel: its name is unresolvable (.invalid), so a direct
    // connection from this machine cannot reach it.
    const ipService = https.createServer({ cert, key: fx("flow-check.invalid.key.pem") }, (_req, res) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ ip: "198.51.100.7", country_code: "JP", city: "Tokyo", timezone: "Asia/Tokyo" }));
    });
    await new Promise<void>((r) => ipService.listen(0, "127.0.0.1", () => r()));
    cleanups.push(() => new Promise((r) => ipService.close(r)));
    const tunnels: string[] = [];
    const upstreamProxy = net.createServer((client) => {
      client.once("data", (b: Buffer) => {
        tunnels.push(b.toString().split("\r\n")[0]!);
        const target = net.connect((ipService.address() as net.AddressInfo).port, "127.0.0.1", () => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          client.pipe(target).pipe(client);
        });
        target.on("error", () => client.destroy());
      });
      client.on("error", () => {});
    });
    await new Promise<void>((r) => upstreamProxy.listen(0, "127.0.0.1", () => r()));
    cleanups.push(() => new Promise((r) => upstreamProxy.close(r)));
    const f = await fwd({ scheme: "http", host: "127.0.0.1", port: (upstreamProxy.address() as net.AddressInfo).port });
    const endpoint = { host: "flow-check.invalid", path: "/", parse: (j: unknown) => { const o = j as { ip: string; country_code: string; city: string; timezone: string }; return { ip: o.ip, countryCode: o.country_code, city: o.city, timezone: o.timezone }; } };
    const r = await checkThroughForwarder(f.port, { endpoints: [endpoint], timeoutMs: 5000, ca: cert });
    expect(r).toMatchObject({ ok: true, ip: "198.51.100.7", countryCode: "JP", timezone: "Asia/Tokyo" });
    expect(tunnels).toEqual(["CONNECT flow-check.invalid:443 HTTP/1.1"]);
  });

  it("lets a SOCKS5 proxy resolve host names — no lookup on this machine (no DNS leak)", async () => {
    const asked: { atyp: number; host: string }[] = [];
    const socks = net.createServer((sock) => {
      let stage = 0;
      sock.on("data", (b: Buffer) => {
        if (stage === 0) {
          stage = 1;
          sock.write(Buffer.from([5, 0])); // no authentication
          return;
        }
        const atyp = b[3]!;
        const host = atyp === 3 ? b.subarray(5, 5 + b[4]!).toString() : [...b.subarray(4, 8)].join(".");
        asked.push({ atyp, host });
        sock.end(Buffer.from([5, 1, 0, 1, 0, 0, 0, 0, 0, 0])); // general failure, after we saw the name
      });
      sock.on("error", () => {});
    });
    await new Promise<void>((r) => socks.listen(0, "127.0.0.1", () => r()));
    cleanups.push(() => new Promise((r) => socks.close(r)));
    const f = await fwd({ scheme: "socks5", host: "127.0.0.1", port: (socks.address() as net.AddressInfo).port });
    const r = await viaProxy(f.port, "http://flow-studio-dns-check.invalid/x");
    expect(r.status).toBeGreaterThanOrEqual(500);
    // The name reached the proxy as a domain (ATYP 3); a local lookup of ".invalid" would have failed before that.
    expect(asked).toEqual([{ atyp: 3, host: "flow-studio-dns-check.invalid" }]);
  });

  it("encodes credentials in the upstream URL", () => {
    expect(upstreamUrl({ scheme: "socks5", host: "10.0.0.1", port: 1080, username: "a b", password: "c:d@e" })).toBe("socks5h://a%20b:c%3Ad%40e@10.0.0.1:1080");
    expect(upstreamUrl({ scheme: "http", host: "::1", port: 8080 })).toBe("http://[::1]:8080");
  });
});
