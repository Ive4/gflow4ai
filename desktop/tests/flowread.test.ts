import fs from "node:fs";
import http2 from "node:http2";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { browserReadExpression, coversMedia, isReadOnlyRequest, lookupUrl, mediaLookup, readH2, statusFacts, wireHeaders, type ReadRequest } from "../src/main/flow/flowread";
import type { MediaState } from "../src/main/flow/protocol";
import { be, mediaEntry } from "./fakeFlow";

const M1 = "11111111-0000-4000-8000-000000000001";
const M2 = "11111111-0000-4000-8000-000000000002";
const I1 = "cccccccc-0000-4000-8000-000000000001";
const I2 = "cccccccc-0000-4000-8000-000000000002";
const P = "22222222-0000-4000-8000-000000000001";
const BE = (rpc: string) => `https://flow.google.com/_/AiSandboxAngularFrontend/data/batchexecute?rpcids=${rpc}&source-path=%2Fproject`;
const req = (rpc: string, payload: unknown, extra: Record<string, string> = {}): ReadRequest => ({
  url: BE(rpc),
  body: new URLSearchParams({ "f.req": JSON.stringify([[[rpc, JSON.stringify(payload), null, "generic"]]]), at: "synthetic-at" }).toString(),
  headers: { "user-agent": "synthetic", cookie: "SID=synthetic", "content-length": "99", connection: "keep-alive", host: "flow.google.com", ...extra },
});

describe("AC-DHT-02 only read RPCs pass", () => {
  it("status, lookup and credits reads are allowed", () => {
    expect(isReadOnlyRequest(req("jwpduf", [[M1]]))).toBe(true);
    expect(isReadOnlyRequest(req("as29s", [M1]))).toBe(true);
    expect(isReadOnlyRequest(req("nzlxg", []))).toBe(true);
  });
  it("generation, mixed batches and other hosts are refused", () => {
    for (const rpc of ["YhhmEf", "ogiZ0b", "MZZa6b", "fZytfe", "jIps6", "p0UkFb"]) expect(isReadOnlyRequest(req(rpc, []))).toBe(false);
    const mixed = req("jwpduf", [[M1]]);
    mixed.body = new URLSearchParams({ "f.req": JSON.stringify([[["jwpduf", "[]", null, "generic"], ["YhhmEf", "[]", null, "generic"]]]) }).toString();
    expect(isReadOnlyRequest(mixed)).toBe(false);
    expect(isReadOnlyRequest({ ...req("jwpduf", [[M1]]), url: BE("jwpduf,YhhmEf") })).toBe(false);
    expect(isReadOnlyRequest({ ...req("jwpduf", [[M1]]), url: BE("jwpduf").replace("flow.google.com", "flow.google.com.evil.test") })).toBe(false);
    expect(() => browserReadExpression(req("YhhmEf", []))).toThrow(/refused/);
  });
  it("a status template must ask about every media of the job", () => {
    expect(coversMedia(req("jwpduf", [[M1, M2]]), [M1, M2])).toBe(true);
    expect(coversMedia(req("jwpduf", [[M1]]), [M1, M2])).toBe(false);
    expect(coversMedia(req("as29s", [M1]), [M1])).toBe(false);
  });
  it("the media lookup keeps the page's URL and token, only the RPC changes", () => {
    const l = mediaLookup(req("jwpduf", [[M1]]), M2);
    expect(new URL(l.url).searchParams.get("rpcids")).toBe("as29s");
    expect(new URL(l.url).searchParams.get("source-path")).toBe("/project");
    const form = new URLSearchParams(l.body);
    expect(form.get("at")).toBe("synthetic-at");
    expect(JSON.parse(form.get("f.req")!)).toEqual([[["as29s", JSON.stringify([M2]), null, "generic"]]]);
    expect(isReadOnlyRequest(l)).toBe(true);
  });
  it("replays Chrome's wire headers minus framing ones (cookie kept, nothing invented)", () => {
    expect(wireHeaders(req("jwpduf", [[M1]], { ":authority": "x", "proxy-authorization": "secret" }))).toEqual({ "user-agent": "synthetic", cookie: "SID=synthetic" });
  });
});

describe("AC-DHT-03/08 status answers become facts", () => {
  const running = be("jwpduf", [null, 900, [mediaEntry(M1, P, I1, 2)]]);
  const done = be("jwpduf", [null, 900, [mediaEntry(M1, P, I1, 3), mediaEntry(M2, P, I2, 3)]]);
  it("reads progress, done and missing media", () => {
    const known = new Map<string, MediaState>();
    expect(statusFacts({ code: 200, body: running }, [M1], "video", known).media).toEqual(["running"]);
    expect(statusFacts({ code: 200, body: done }, [M1, M2], "video", known).media).toEqual(["done", "done"]);
    expect(known.get(M2)?.urls.video).toMatch(/^https:\/\/flow-content\.google\/video\//);
    expect(statusFacts({ code: 200, body: running }, [M1, M2], "video", new Map()).media).toEqual(["running", "missing"]);
  });
  it("sign-in pages, error frames and failed media are recognised", () => {
    expect(statusFacts({ code: 200, body: "<!DOCTYPE html><html>" }, [M1], "video", new Map()).html).toBe(true);
    const errFrame = `)]}'\n\n${JSON.stringify([["wrb.fr", "jwpduf", null, null, null, [5], "generic"]])}\n`;
    expect(statusFacts({ code: 200, body: errFrame }, [M1], "video", new Map()).rpcError).toBe(true);
    expect(statusFacts({ code: 200, body: be("jwpduf", [null, 1, [mediaEntry(M1, P, I1, 7)]]) }, [M1], "video", new Map()).media).toEqual(["failed"]);
  });
  it("a lookup answer yields the signed URL of the asked media only", () => {
    const ans = { code: 200, body: be("as29s", [mediaEntry(M1, P, I1, 3)]) };
    expect(lookupUrl(ans, M1, "video")).toMatch(/flow-content\.google\/video\/11111111/);
    expect(lookupUrl(ans, M2, "video")).toBeNull();
    expect(lookupUrl({ code: 401, body: ans.body }, M1, "video")).toBeNull();
  });
});

describe("AC-DHT-05/06 HTTP/2 read through the profile's route", () => {
  const cert = fs.readFileSync(path.join(__dirname, "fixtures/flow-check.invalid.cert.pem"), "utf8");
  const key = fs.readFileSync(path.join(__dirname, "fixtures/flow-check.invalid.key.pem"), "utf8");

  async function withProxy(targetPort: number, run: (port: number, seen: string[]) => Promise<void>) {
    const seen: string[] = [];
    const sockets = new Set<net.Socket>();
    const proxy = net.createServer((client) => {
      sockets.add(client);
      client.on("error", () => {});
      client.once("data", (b) => {
        seen.push(b.toString().split("\r\n")[0] ?? "");
        const upstream = net.connect(targetPort, "127.0.0.1", () => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          client.pipe(upstream).pipe(client);
        });
        sockets.add(upstream);
        upstream.on("error", () => client.destroy());
      });
    });
    await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
    try {
      await run((proxy.address() as net.AddressInfo).port, seen);
    } finally {
      for (const s of sockets) s.destroy();
      await new Promise<void>((r) => proxy.close(() => r()));
    }
  }

  it("sends the read as HTTP/2 through the CONNECT tunnel with verified TLS and returns status, body, Retry-After", async () => {
    const got: { method?: string; path?: string; cookie?: string; body: string }[] = [];
    const target = http2.createSecureServer({ cert, key, allowHTTP1: false }, (rq, rs) => {
      let body = "";
      rq.on("data", (c) => (body += c));
      rq.on("end", () => {
        got.push({ method: rq.method, path: rq.url, cookie: String(rq.headers["cookie"] ?? ""), body });
        rs.setHeader("retry-after", "7");
        rs.statusCode = 429;
        rs.end("slow down");
      });
    });
    await new Promise<void>((r) => target.listen(0, "127.0.0.1", r));
    try {
      await withProxy((target.address() as net.AddressInfo).port, async (port, seen) => {
        const r = req("jwpduf", [[M1]]);
        const ans = await readH2(r, { kind: "proxied", port }, new AbortController().signal, { test: { host: "flow-check.invalid", ca: cert } });
        expect(ans).toEqual({ code: 429, body: "slow down", retryAfter: "7", via: "h2" });
        expect(seen).toEqual(["CONNECT flow-check.invalid:443 HTTP/1.1"]);
        expect(got).toEqual([{ method: "POST", path: new URL(r.url).pathname + new URL(r.url).search, cookie: "SID=synthetic", body: r.body }]);
      });
    } finally {
      await new Promise<void>((r) => target.close(() => r()));
    }
  });

  it("an HTTP/1.1-only server is no answer (never counted as a read)", async () => {
    const target = https.createServer({ cert, key }, (_rq, rs) => rs.end("h1"));
    await new Promise<void>((r) => target.listen(0, "127.0.0.1", r));
    try {
      await withProxy((target.address() as net.AddressInfo).port, async (port) => {
        const ans = await readH2(req("jwpduf", [[M1]]), { kind: "proxied", port }, new AbortController().signal, { test: { host: "flow-check.invalid", ca: cert } });
        expect(ans).toMatchObject({ code: 0, via: "none" });
      });
    } finally {
      await new Promise<void>((r) => target.close(() => r()));
    }
  });

  it("an untrusted certificate is no answer", async () => {
    const target = http2.createSecureServer({ cert, key }, (_rq, rs) => rs.end("x"));
    await new Promise<void>((r) => target.listen(0, "127.0.0.1", r));
    try {
      await withProxy((target.address() as net.AddressInfo).port, async (port) => {
        const ans = await readH2(req("jwpduf", [[M1]]), { kind: "proxied", port }, new AbortController().signal, { test: { host: "flow-check.invalid", ca: "-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n" } }).catch(() => ({ code: 0, via: "none" }));
        expect(ans).toMatchObject({ code: 0, via: "none" });
      });
    } finally {
      await new Promise<void>((r) => target.close(() => r()));
    }
  });

  it("a proxied profile without its route is refused, never sent direct; non-read requests never leave", async () => {
    await expect(readH2(req("jwpduf", [[M1]]), { kind: "proxied", port: 0 }, new AbortController().signal)).rejects.toThrow(/missing proxy/);
    await expect(readH2(req("YhhmEf", []), { kind: "direct" }, new AbortController().signal)).rejects.toThrow(/refused/);
  });
});
