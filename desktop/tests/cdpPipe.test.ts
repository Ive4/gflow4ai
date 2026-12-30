import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { CdpPipe, type CdpEvent } from "../src/main/chrome/cdpPipe";

function setup(timeout = 1000) {
  const toChrome = new PassThrough();
  const fromChrome = new PassThrough();
  const sent: { id: number; method: string; sessionId?: string }[] = [];
  let pending = "";
  toChrome.on("data", (c: Buffer) => {
    pending += c.toString();
    let i = pending.indexOf("\0");
    while (i >= 0) {
      sent.push(JSON.parse(pending.slice(0, i)));
      pending = pending.slice(i + 1);
      i = pending.indexOf("\0");
    }
  });
  const pipe = new CdpPipe(toChrome, fromChrome, timeout);
  const reply = (raw: string) => fromChrome.write(raw);
  return { pipe, sent, reply, fromChrome };
}

const tick = () => new Promise((r) => setTimeout(r, 10));

describe("CdpPipe", () => {
  it("frames commands with NUL and resolves replies split across chunks", async () => {
    const { pipe, sent, reply } = setup();
    const p = pipe.send("Browser.getVersion");
    await tick();
    expect(sent[0]).toMatchObject({ id: 1, method: "Browser.getVersion" });
    const msg = JSON.stringify({ id: 1, result: { product: "Chrome/140" } });
    reply(msg.slice(0, 10));
    reply(`${msg.slice(10)}\0`);
    await expect(p).resolves.toEqual({ product: "Chrome/140" });
  });

  it("handles several messages in one chunk and emits events with sessionId", async () => {
    const { pipe, reply } = setup();
    const events: CdpEvent[] = [];
    pipe.on("event", (e: CdpEvent) => events.push(e));
    const a = pipe.send("A");
    const b = pipe.send("B", {}, "S1");
    await tick();
    reply(`${JSON.stringify({ id: 2, result: { v: 2 } })}\0${JSON.stringify({ method: "Target.targetCreated", params: { x: 1 }, sessionId: "S1" })}\0${JSON.stringify({ id: 1, result: { v: 1 } })}\0`);
    await expect(a).resolves.toEqual({ v: 1 });
    await expect(b).resolves.toEqual({ v: 2 });
    expect(events).toEqual([{ method: "Target.targetCreated", params: { x: 1 }, sessionId: "S1" }]);
  });

  it("rejects protocol errors, timeouts and pending calls when Chrome closes", async () => {
    const { pipe, reply, fromChrome } = setup(50);
    const bad = pipe.send("Nope");
    await tick();
    reply(`${JSON.stringify({ id: 1, error: { code: -32601, message: "not found" } })}\0`);
    await expect(bad).rejects.toThrow("not found");
    await expect(pipe.send("Slow")).rejects.toThrow("未及时响应");
    const hanging = pipe.send("Hang", {}, undefined, 5000);
    fromChrome.destroy();
    await expect(hanging).rejects.toThrow();
    expect(pipe.closed).toBe(true);
    await expect(pipe.send("After")).rejects.toThrow();
  });
});
