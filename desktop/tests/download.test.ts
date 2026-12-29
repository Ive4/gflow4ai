import fs from "node:fs";
import http2 from "node:http2";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { downloadSigned, isAllowedMediaUrl, requestH2, saveMedia, type MediaAnswer } from "../src/main/flow/download";
import { fetchVoiceSample, saveVoiceSample } from "../src/main/flow/voice";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "fs-dl-"));
  dirs.push(d);
  return d;
};

const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from("ftypisom"), Buffer.alloc(200, 7)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1)]);

describe("isAllowedMediaUrl", () => {
  it("accepts only HTTPS Google media hosts on the default port", () => {
    expect(isAllowedMediaUrl("https://flow-content.google/video/abc?sig=1")).toBe(true);
    expect(isAllowedMediaUrl("https://lh3.googleusercontent.com/x=s0")).toBe(true);
    expect(isAllowedMediaUrl("https://storage.googleapis.com/bucket/o")).toBe(true);
    expect(isAllowedMediaUrl("http://flow-content.google/video/abc")).toBe(false);
    expect(isAllowedMediaUrl("https://flow-content.google.evil.com/x")).toBe(false);
    expect(isAllowedMediaUrl("https://evilgoogleusercontent.com/x")).toBe(false);
    expect(isAllowedMediaUrl("https://user:pw@storage.googleapis.com/x")).toBe(false);
    expect(isAllowedMediaUrl("https://storage.googleapis.com:8443/x")).toBe(false);
    expect(isAllowedMediaUrl("not a url")).toBe(false);
  });

  it("refuses to fetch anything else before opening a connection", async () => {
    await expect(downloadSigned("https://example.com/a.mp4", path.join(tmp(), "a"), { proxyPort: null, maxBytes: 10 })).rejects.toThrow(/không thuộc máy chủ của Google/);
  });
});

describe("saveMedia", () => {
  it("saves a video with the extension from its bytes and a streaming SHA-256", async () => {
    const dir = tmp();
    const r = await saveMedia(Readable.from([MP4.subarray(0, 10), MP4.subarray(10)]), path.join(dir, "2026-11-03", "meo"), { maxBytes: 1e6, declared: MP4.length });
    expect(r).toMatchObject({ kind: "video", ext: "mp4", bytes: MP4.length, file: path.join(dir, "2026-11-03", "meo.mp4") });
    expect(r.sha256).toBe(createHash("sha256").update(MP4).digest("hex"));
    expect(fs.readFileSync(r.file).equals(MP4)).toBe(true);
    expect(fs.existsSync(path.join(dir, "2026-11-03", "meo.part"))).toBe(false);
  });

  it("never overwrites an existing file", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "a.jpg"), "old");
    const r = await saveMedia(Readable.from([JPEG]), path.join(dir, "a"), { maxBytes: 1e6, declared: 0 });
    expect(r.file).toBe(path.join(dir, "a (2).jpg"));
    expect(fs.readFileSync(path.join(dir, "a.jpg"), "utf8")).toBe("old");
  });

  it("rejects an HTML error page and leaves no partial file", async () => {
    const dir = tmp();
    await expect(saveMedia(Readable.from([Buffer.from("<!doctype html><title>Error</title>")]), path.join(dir, "x"), { maxBytes: 1e6, declared: 0 })).rejects.toThrow(/không phải ảnh\/video/);
    expect(fs.readdirSync(dir)).toEqual([]);
  });

  it("stops at the size limit", async () => {
    const dir = tmp();
    await expect(saveMedia(Readable.from([MP4, MP4, MP4]), path.join(dir, "big"), { maxBytes: MP4.length * 2, declared: 0 })).rejects.toThrow(/lớn bất thường/);
    expect(fs.readdirSync(dir)).toEqual([]);
  });

  it("detects a truncated download", async () => {
    const dir = tmp();
    await expect(saveMedia(Readable.from([MP4]), path.join(dir, "short"), { maxBytes: 1e6, declared: MP4.length + 50 })).rejects.toThrow(/Tải thiếu/);
    expect(fs.readdirSync(dir)).toEqual([]);
  });
});

describe("voice samples (AC-VOI-04)", () => {
  const WAV = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVEfmt "), Buffer.alloc(200, 3)]);

  it("saves a WAV atomically and replaces an older copy", async () => {
    const dir = tmp();
    const file = path.join(dir, "voices", "Sulafat.wav");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "old");
    const r = await saveVoiceSample(Readable.from([WAV.subarray(0, 6), WAV.subarray(6)]), file, { declared: WAV.length });
    expect(r).toEqual({ file, bytes: WAV.length });
    expect(fs.readFileSync(file).equals(WAV)).toBe(true);
    expect(fs.readdirSync(path.dirname(file))).toEqual(["Sulafat.wav"]);
  });

  it("never saves an error page, a short read or an oversized file", async () => {
    const dir = tmp();
    const file = path.join(dir, "Kore.wav");
    await expect(saveVoiceSample(Readable.from([Buffer.from("<!DOCTYPE html><html>403</html>")]), file, { declared: 0 })).rejects.toThrow(/không phải bản ghi âm WAV/);
    await expect(saveVoiceSample(Readable.from([WAV]), file, { declared: WAV.length + 1 })).rejects.toThrow(/Tải thiếu/);
    await expect(saveVoiceSample(Readable.from([WAV, WAV]), file, { declared: 0, maxBytes: WAV.length })).rejects.toThrow(/lớn bất thường/);
    expect(fs.existsSync(dir) ? fs.readdirSync(dir) : []).toEqual([]);
  });

  it("refuses anything that is not one of Flow's preset voices before opening a connection", async () => {
    await expect(fetchVoiceSample("../../x", tmp(), { proxyPort: null })).rejects.toThrow(/Không có bản nghe thử/);
  });
});

describe("signed download: HTTP/1.1 refused → one cookie-less HTTP/2 try (AC-DL-01, build 2.1)", () => {
  const answer = (status: number, body: Buffer | string = "", location: string | null = null): MediaAnswer => ({ status, location, length: typeof body === "string" ? Buffer.byteLength(body) : body.length, body: Readable.from([typeof body === "string" ? Buffer.from(body) : body]) });
  const U = "https://flow-content.google/video/abc?Signature=s1";

  it("saves the HTTP/2 answer when HTTP/1.1 is refused with 403 or 401", async () => {
    for (const refused of [403, 401]) {
      const calls: string[] = [];
      const r = await downloadSigned(U, path.join(tmp(), "v"), { proxyPort: 9, maxBytes: 1e6, transports: { h1: async (u) => (calls.push(`h1 ${u.host}`), answer(refused, "no")), h2: async (u) => (calls.push(`h2 ${u.host}`), answer(200, MP4)) } });
      expect(calls).toEqual(["h1 flow-content.google", "h2 flow-content.google"]);
      expect(r).toMatchObject({ kind: "video", bytes: MP4.length, via: "h2" });
    }
  });

  it("does not try HTTP/2 when HTTP/1.1 works or fails for another reason", async () => {
    const calls: string[] = [];
    const t = { h1: async () => (calls.push("h1"), answer(200, JPEG)), h2: async () => (calls.push("h2"), answer(200, MP4)) };
    expect((await downloadSigned(U, path.join(tmp(), "a"), { proxyPort: null, maxBytes: 1e6, transports: t })).kind).toBe("image");
    await expect(downloadSigned(U, path.join(tmp(), "b"), { proxyPort: null, maxBytes: 1e6, transports: { ...t, h1: async () => (calls.push("h1"), answer(500, "x")) } })).rejects.toThrow(/mã 500/);
    expect(calls).toEqual(["h1", "h1"]);
  });

  it("keeps the refusal (with its code, so the browser fallback runs) when HTTP/2 is refused or unreachable", async () => {
    await expect(downloadSigned(U, path.join(tmp(), "c"), { proxyPort: 9, maxBytes: 1e6, transports: { h1: async () => answer(403), h2: async () => answer(403) } })).rejects.toThrow(/\(403\)/);
    await expect(downloadSigned(U, path.join(tmp(), "d"), { proxyPort: 9, maxBytes: 1e6, transports: { h1: async () => answer(401), h2: async () => Promise.reject(new Error("no h2")) } })).rejects.toThrow(/\(401\)/);
  });

  it("an HTTP/2 redirect to a foreign host is never followed (the refusal stays), a Google one is", async () => {
    const asked: string[] = [];
    await expect(downloadSigned(U, path.join(tmp(), "e"), { proxyPort: 9, maxBytes: 1e6, transports: { h1: async () => answer(403), h2: async (u) => (asked.push(u.host), answer(302, "", "https://evil.example/x.mp4")) } })).rejects.toThrow(/\(403\)/);
    expect(asked).toEqual(["flow-content.google"]);
    const hosts: string[] = [];
    const r = await downloadSigned(U, path.join(tmp(), "f"), { proxyPort: 9, maxBytes: 1e6, transports: { h1: async () => answer(403), h2: async (u) => (hosts.push(u.host), u.host === "flow-content.google" ? answer(302, "", "https://storage.googleapis.com/b/o") : answer(200, MP4)) } });
    expect(hosts).toEqual(["flow-content.google", "storage.googleapis.com"]);
    expect(r.kind).toBe("video");
  });
});

describe("requestH2 through a CONNECT tunnel (verified TLS, no cookie)", () => {
  const cert = fs.readFileSync(path.join(__dirname, "fixtures/flow-check.invalid.cert.pem"), "utf8");
  const key = fs.readFileSync(path.join(__dirname, "fixtures/flow-check.invalid.key.pem"), "utf8");

  async function withTunnel(serve: http2.Http2SecureServer | https.Server, run: (port: number, seen: string[]) => Promise<void>) {
    await new Promise<void>((r) => serve.listen(0, "127.0.0.1", r));
    const target = (serve.address() as net.AddressInfo).port;
    const seen: string[] = [];
    const sockets = new Set<net.Socket>();
    const proxy = net.createServer((client) => {
      sockets.add(client);
      client.on("error", () => {});
      client.once("data", (b) => {
        seen.push(b.toString().split("\r\n")[0] ?? "");
        const up = net.connect(target, "127.0.0.1", () => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          client.pipe(up).pipe(client);
        });
        sockets.add(up);
        up.on("error", () => client.destroy());
      });
    });
    await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
    try {
      await run((proxy.address() as net.AddressInfo).port, seen);
    } finally {
      for (const s of sockets) s.destroy();
      await new Promise<void>((r) => proxy.close(() => r()));
      await new Promise<void>((r) => serve.close(() => r()));
    }
  }

  it("streams the body over HTTP/2 and sends no cookie", async () => {
    const got: { path?: string; cookie?: string; v: string }[] = [];
    const serve = http2.createSecureServer({ cert, key, allowHTTP1: false }, (rq, rs) => {
      got.push({ path: rq.url, cookie: rq.headers.cookie as string | undefined, v: rq.httpVersion });
      rs.setHeader("content-length", String(MP4.length));
      rs.end(MP4);
    });
    await withTunnel(serve, async (port, seen) => {
      const a = await requestH2(new URL("https://flow-check.invalid/v.mp4?Signature=s1"), { proxyPort: port, ca: cert, timeoutMs: 5000 });
      const chunks: Buffer[] = [];
      for await (const c of a.body) chunks.push(c as Buffer);
      expect(a.status).toBe(200);
      expect(a.length).toBe(MP4.length);
      expect(Buffer.concat(chunks).equals(MP4)).toBe(true);
      expect(seen).toEqual(["CONNECT flow-check.invalid:443 HTTP/1.1"]);
      expect(got).toEqual([{ path: "/v.mp4?Signature=s1", cookie: undefined, v: "2.0" }]);
    });
  });

  it("a refused HTTP/2 answer whose stream is then reset never escapes as an uncaught error (live 04/11/2026)", async () => {
    const serve = http2.createSecureServer({ cert, key, allowHTTP1: false }, (_rq, rs) => {
      rs.writeHead(403, { "content-type": "text/html" });
      rs.write("denied");
      setTimeout(() => rs.stream.close(http2.constants.NGHTTP2_INTERNAL_ERROR), 30);
    });
    const escaped: unknown[] = [];
    const onUncaught = (e: unknown) => escaped.push(e);
    process.on("uncaughtException", onUncaught);
    try {
      await withTunnel(serve, async (port) => {
        const h2 = () => requestH2(new URL("https://flow-check.invalid/v.mp4?Signature=s1"), { proxyPort: port, ca: cert, timeoutMs: 5000 });
        const refused: MediaAnswer = { status: 403, location: null, length: 0, body: Readable.from([Buffer.from("no")]) };
        await expect(downloadSigned("https://flow-content.google/video/abc?Signature=s1", path.join(tmp(), "r"), { proxyPort: port, maxBytes: 1e6, transports: { h1: async () => refused, h2 } })).rejects.toThrow(/\(403\)/);
        await new Promise((r) => setTimeout(r, 200));
      });
    } finally {
      process.off("uncaughtException", onUncaught);
    }
    expect(escaped).toEqual([]);
  });

  it("refuses a server that does not speak HTTP/2 and an untrusted certificate", async () => {
    await withTunnel(https.createServer({ cert, key }, (_rq, rs) => rs.end("h1")), async (port) => {
      await expect(requestH2(new URL("https://flow-check.invalid/v"), { proxyPort: port, ca: cert, timeoutMs: 5000 })).rejects.toThrow(/HTTP\/2|no application protocol/);
    });
    await withTunnel(http2.createSecureServer({ cert, key }, (_rq, rs) => rs.end("x")), async (port) => {
      await expect(requestH2(new URL("https://flow-check.invalid/v"), { proxyPort: port, timeoutMs: 5000 })).rejects.toThrow(/Không kết nối được/);
    });
  });
});
