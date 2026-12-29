import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_FORMATS, EncodedPacketSink, FilePathSource, Input } from "mediabunny";
import { concatenateVideos } from "../src/main/media/concat";

const fixtures = [path.join(__dirname, "fixtures", "concat-a.mp4"), path.join(__dirname, "fixtures", "concat-b.mp4")] as const;
async function packets(file: string, kind: "video" | "audio") {
  const input = new Input({ source: new FilePathSource(file), formats: ALL_FORMATS });
  try {
    const track = kind === "video" ? await input.getPrimaryVideoTrack() : await input.getPrimaryAudioTrack();
    if (!track) throw new Error("missing fixture track");
    const data: Buffer[] = [];
    for await (const p of new EncodedPacketSink(track).packets()) data.push(Buffer.from(p.data));
    return { data, seconds: await track.computeDuration() };
  } finally { input.dispose(); }
}
describe("lossless extension output", () => {
  it("joins 1+2 seconds and retains every encoded picture and audio packet", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "concat-"));
    try {
      const out = path.join(dir, "joined.mp4");
      const originals = fixtures.map((f) => fs.readFileSync(f));
      await concatenateVideos(fixtures, out);
      for (const kind of ["video", "audio"] as const) {
        const a = await packets(fixtures[0], kind), b = await packets(fixtures[1], kind), joined = await packets(out, kind);
        expect(joined.seconds).toBeGreaterThanOrEqual(3);
        expect(joined.seconds).toBeLessThan(3.15);
        expect(joined.data).toEqual([...a.data, ...b.data]);
      }
      fixtures.forEach((file, i) => expect(fs.readFileSync(file)).toEqual(originals[i]));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("refuses a malformed source and leaves no partial output", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "concat-"));
    try {
      const bad = path.join(dir, "bad.mp4"), out = path.join(dir, "out.mp4");
      fs.writeFileSync(bad, "not video");
      await expect(concatenateVideos([fixtures[0], bad], out)).rejects.toThrow();
      expect(fs.existsSync(out)).toBe(false);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
});