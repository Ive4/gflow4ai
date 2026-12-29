import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { asfDuration, aviDuration, mp4Duration, probeVideoDuration } from "../src/main/media/probe";

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const le32 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const le64 = (n: number) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, BigInt(n), true);
  return [...b];
};
const tag = (s: string) => [...s].map((c) => c.charCodeAt(0));
const box = (type: string, body: number[]) => [...u32(8 + body.length), ...tag(type), ...body];
const mvhd = (scale: number, dur: number) => box("mvhd", [0, 0, 0, 0, ...u32(0), ...u32(0), ...u32(scale), ...u32(dur), ...new Array(80).fill(0)]);
const mp4 = (sec: number, mdat = 0) => {
  const ftyp = box("ftyp", [...tag("isom"), ...u32(512)]);
  const moov = box("moov", mvhd(600, sec * 600));
  const data = mdat ? [...u32(8 + mdat), ...tag("mdat"), ...new Array(mdat).fill(0)] : [];
  return new Uint8Array(mdat ? [...ftyp, ...data, ...moov] : [...ftyp, ...moov]);
};

describe("video length for “Sửa video” (AC-EDT-02)", () => {
  it("reads MP4/MOV mvhd: 45 giây and 75 giây", () => {
    expect(mp4Duration(mp4(45))).toBe(45_000);
    expect(mp4Duration(mp4(75))).toBe(75_000);
  });

  it("reads AVI avih: 1.875 frames at 25 fps = 75 giây", () => {
    const avih = [...le32(40_000), ...le32(0), ...le32(0), ...le32(0), ...le32(1875), ...new Array(36).fill(0)];
    const hdrl = [...tag("hdrl"), ...tag("avih"), ...le32(56), ...avih];
    const buf = new Uint8Array([...tag("RIFF"), ...le32(4 + 8 + hdrl.length), ...tag("AVI "), ...tag("LIST"), ...le32(hdrl.length), ...hdrl]);
    expect(aviDuration(buf)).toBe(75_000);
  });

  it("reads WMV/ASF file properties: play duration minus preroll", () => {
    const header = [0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11, 0xa6, 0xd9, 0x00, 0xaa, 0x00, 0x62, 0xce, 0x6c];
    const props = [0xa1, 0xdc, 0xab, 0x8c, 0x47, 0xa9, 0xcf, 0x11, 0x8e, 0xe4, 0x00, 0xc0, 0x0c, 0x20, 0x53, 0x65];
    const obj = [...props, ...le64(104), ...new Array(16).fill(0), ...le64(0), ...le64(0), ...le64(0), ...le64(23_000 * 10_000), ...le64(0), ...le64(3000), ...new Array(16).fill(0)];
    const buf = new Uint8Array([...header, ...le64(30 + obj.length), ...le32(1), 1, 2, ...obj]);
    expect(asfDuration(buf)).toBe(20_000);
  });

  it("garbage or unknown containers give null (the screen refuses them)", () => {
    expect(mp4Duration(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]))).toBeNull();
    expect(aviDuration(new Uint8Array(80))).toBeNull();
    expect(asfDuration(new Uint8Array(80))).toBeNull();
  });

  it("finds moov after a large mdat on disk (camera files)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "probe-"));
    const file = path.join(dir, "clip.mp4");
    fs.writeFileSync(file, mp4(30, 5 * 1024 * 1024));
    try {
      expect(await probeVideoDuration(file)).toBe(30_000);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
