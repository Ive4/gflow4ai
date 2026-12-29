/**
 * Length of a video picked for "Sửa video" (AC-EDT-02), read from the container header without decoding:
 * MP4/MOV `mvhd`, AVI `avih`, WMV/ASF File Properties. Only the first and last few MB are read, so a 1 GB file
 * costs nothing. Unknown or damaged headers give null (the screen then refuses the file).
 */
import fs from "node:fs/promises";

const HEAD = 4 * 1024 * 1024;
const TAIL = 8 * 1024 * 1024;

/** MP4/MOV: walk the top-level boxes to `moov`, then `mvhd` inside it. */
export function mp4Duration(buf: Uint8Array, base = 0, fileSize = buf.length): number | null {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const box = (at: number): { type: string; size: number; header: number } | null => {
    if (at + 8 > buf.length) return null;
    let size = v.getUint32(at);
    const type = String.fromCharCode(buf[at + 4]!, buf[at + 5]!, buf[at + 6]!, buf[at + 7]!);
    let header = 8;
    if (size === 1) {
      if (at + 16 > buf.length) return null;
      size = Number(v.getBigUint64(at + 8));
      header = 16;
    } else if (size === 0) size = fileSize - (base + at);
    if (size < header) return null;
    return { type, size, header };
  };
  const mvhd = (at: number, end: number): number | null => {
    for (let p = at; p < end; ) {
      const b = box(p);
      if (!b) return null;
      if (b.type === "mvhd") {
        const s = p + b.header;
        if (s + 32 > buf.length) return null;
        const version = buf[s]!;
        const scale = version === 1 ? v.getUint32(s + 20) : v.getUint32(s + 12);
        const dur = version === 1 ? Number(v.getBigUint64(s + 24)) : v.getUint32(s + 16);
        return scale > 0 ? Math.round((dur / scale) * 1000) : null;
      }
      p += b.size;
    }
    return null;
  };
  for (let p = 0; p < buf.length; ) {
    const b = box(p);
    if (!b) return null;
    if (b.type === "moov") return mvhd(p + b.header, Math.min(buf.length, p + b.size));
    p += b.size;
  }
  return null;
}

/** AVI: RIFF 'AVI ' → LIST 'hdrl' → 'avih' (µs per frame × total frames). */
export function aviDuration(buf: Uint8Array): number | null {
  const ascii = (at: number) => String.fromCharCode(buf[at]!, buf[at + 1]!, buf[at + 2]!, buf[at + 3]!);
  if (buf.length < 64 || ascii(0) !== "RIFF" || ascii(8) !== "AVI ") return null;
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const at = 12;
  if (ascii(at) !== "LIST" || ascii(at + 8) !== "hdrl" || ascii(at + 12) !== "avih") return null;
  const s = at + 20;
  if (s + 20 > buf.length) return null;
  const usPerFrame = v.getUint32(s, true);
  const frames = v.getUint32(s + 16, true);
  return usPerFrame && frames ? Math.round((usPerFrame * frames) / 1000) : null;
}

/** ASF/WMV: Header Object → File Properties Object (play duration in 100 ns, minus preroll in ms). */
export function asfDuration(buf: Uint8Array): number | null {
  const HEADER = [0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11, 0xa6, 0xd9, 0x00, 0xaa, 0x00, 0x62, 0xce, 0x6c];
  const FILE_PROPS = [0xa1, 0xdc, 0xab, 0x8c, 0x47, 0xa9, 0xcf, 0x11, 0x8e, 0xe4, 0x00, 0xc0, 0x0c, 0x20, 0x53, 0x65];
  const is = (at: number, g: number[]) => g.every((b, i) => buf[at + i] === b);
  if (buf.length < 30 || !is(0, HEADER)) return null;
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const count = v.getUint32(24, true);
  let p = 30;
  for (let i = 0; i < count && p + 24 <= buf.length; i++) {
    const size = Number(v.getBigUint64(p + 16, true));
    if (size < 24) return null;
    if (is(p, FILE_PROPS)) {
      if (p + 88 > buf.length) return null;
      const play = Number(v.getBigUint64(p + 64, true));
      const preroll = Number(v.getBigUint64(p + 80, true));
      const ms = Math.round(play / 10_000) - preroll;
      return ms > 0 ? ms : null;
    }
    p += size;
  }
  return null;
}

/** Duration in ms of a video file on disk, or null when its header cannot be read. */
export async function probeVideoDuration(file: string): Promise<number | null> {
  const fh = await fs.open(file, "r");
  try {
    const { size } = await fh.stat();
    const head = new Uint8Array(Math.min(HEAD, size));
    await fh.read(head, 0, head.length, 0);
    const ext = file.toLowerCase().split(".").pop();
    if (ext === "avi") return aviDuration(head);
    if (ext === "wmv") return asfDuration(head);
    const fromHead = mp4Duration(head, 0, size);
    if (fromHead !== null) return fromHead;
    // `moov` at the end (common for camera files): find it from the top-level box sizes, then read it.
    const v = new DataView(head.buffer);
    let p = 0;
    while (p + 8 <= size) {
      const hdr = new Uint8Array(16);
      await fh.read(hdr, 0, 16, p);
      const hv = new DataView(hdr.buffer);
      let len = hv.getUint32(0);
      const type = String.fromCharCode(hdr[4]!, hdr[5]!, hdr[6]!, hdr[7]!);
      if (len === 1) len = Number(hv.getBigUint64(8));
      else if (len === 0) len = size - p;
      if (len < 8) return null;
      if (type === "moov") {
        const n = Math.min(len, TAIL);
        const moov = new Uint8Array(n);
        await fh.read(moov, 0, n, p);
        return mp4Duration(moov, p, size);
      }
      p += len;
    }
    void v;
    return null;
  } finally {
    await fh.close();
  }
}
