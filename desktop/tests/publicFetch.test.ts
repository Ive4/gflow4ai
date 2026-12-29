// The tunnel's public probe: its own name resolution, but TLS always verified for the requested name.
import fs from "node:fs";
import type { RequestListener } from "node:http";
import https from "node:https";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { publicFetch } from "../src/main/api/publicFetch";

const fx = (f: string) => fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8");
const cert = fx("flow-check.invalid.cert.pem");
const key = fx("flow-check.invalid.key.pem");
const servers: https.Server[] = [];
afterEach(() => {
  for (const s of servers.splice(0)) s.close();
});

async function serve(handler: RequestListener): Promise<number> {
  const s = https.createServer({ cert, key }, handler);
  servers.push(s);
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", () => r()));
  return (s.address() as AddressInfo).port;
}
const toLocal = async () => ({ address: "127.0.0.1", family: 4 as const });

describe("publicFetch", () => {
  it("connects where its resolver says, sends the name as SNI/Host and returns a Response", async () => {
    let seen: { host?: string; probe?: string } = {};
    const port = await serve((rq, rs) => {
      seen = { host: rq.headers.host, probe: String(rq.headers["x-probe"]) };
      rs.setHeader("content-type", "application/json");
      rs.end(JSON.stringify({ ok: true, instance: "inst-9" }));
    });
    const r = await publicFetch(`https://flow-check.invalid:${port}/v1/health`, { lookup: toLocal, ca: cert, headers: { "x-probe": "1" } });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, instance: "inst-9" });
    expect(seen).toEqual({ host: `flow-check.invalid:${port}`, probe: "1" });
  });

  it("keeps certificate checks: an untrusted or wrong-name certificate is refused", async () => {
    const port = await serve((_rq, rs) => rs.end("x"));
    await expect(publicFetch(`https://flow-check.invalid:${port}/`, { lookup: toLocal })).rejects.toThrow();
    await expect(publicFetch(`https://other-name.invalid:${port}/`, { lookup: toLocal, ca: cert })).rejects.toThrow();
  });

  it("does not follow redirects and refuses plain http", async () => {
    const port = await serve((_rq, rs) => {
      rs.writeHead(302, { location: "https://example.com/" });
      rs.end();
    });
    const r = await publicFetch(`https://flow-check.invalid:${port}/x`, { lookup: toLocal, ca: cert });
    expect(r.status).toBe(302);
    await expect(publicFetch("http://flow-check.invalid/")).rejects.toThrow(/https only/);
  });
});
