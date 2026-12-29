/**
 * Preset-voice samples (AC-VOI-04): Flow's own public WAV of a preset voice, fetched once through a profile's
 * network and kept on this machine, so later previews play from disk without any request and without Flow.
 */
import fs from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import { isWav, VOICE_PREVIEW_MAX_BYTES, voicePreviewUrl } from "../../../../src/studio/domain/character";
import { DownloadError, request } from "./download";

export interface VoiceSample {
  file: string;
  bytes: number;
}

/** Downloads the sample of `voiceId` (a preset id — anything else is refused) into `<dir>/<voiceId>.wav`. */
export async function fetchVoiceSample(voiceId: string, dir: string, opts: { proxyPort: number | null; timeoutMs?: number; signal?: AbortSignal }): Promise<VoiceSample> {
  const raw = voicePreviewUrl(voiceId);
  if (!raw) throw new DownloadError("Không có bản nghe thử cho giọng này");
  const res = await request(new URL(raw), { proxyPort: opts.proxyPort, timeoutMs: opts.timeoutMs ?? 20_000, ...(opts.signal ? { signal: opts.signal } : {}) });
  // No redirects: the sample lives at one fixed public address.
  if (res.statusCode !== 200) {
    res.resume();
    throw new DownloadError(`Máy chủ mẫu giọng trả mã ${res.statusCode}`);
  }
  const declared = Number(res.headers["content-length"] ?? 0);
  if (declared > VOICE_PREVIEW_MAX_BYTES) {
    res.resume();
    throw new DownloadError("Bản nghe thử lớn bất thường — em không tải");
  }
  return saveVoiceSample(res, path.join(dir, `${voiceId}.wav`), { declared });
}

/** Reads a sample (size-limited), checks it is a WAV and writes it via a temporary file; never saves an error page. */
export async function saveVoiceSample(src: Readable, file: string, opts: { declared: number; maxBytes?: number }): Promise<VoiceSample> {
  const max = opts.maxBytes ?? VOICE_PREVIEW_MAX_BYTES;
  const chunks: Buffer[] = [];
  let bytes = 0;
  await new Promise<void>((resolve, reject) => {
    src.on("data", (c: Buffer) => {
      bytes += c.length;
      if (bytes > max) {
        src.destroy(new DownloadError("Bản nghe thử lớn bất thường — em dừng tải"));
        return;
      }
      chunks.push(c);
    });
    src.once("end", () => resolve());
    src.once("error", reject);
    src.once("aborted", () => reject(new DownloadError("Kết nối bị ngắt giữa chừng")));
  });
  if (opts.declared && bytes !== opts.declared) throw new DownloadError(`Tải thiếu (${bytes}/${opts.declared} byte)`);
  const data = Buffer.concat(chunks);
  if (!isWav(new Uint8Array(data.subarray(0, 12)))) throw new DownloadError("Tệp tải về không phải bản ghi âm WAV");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const part = `${file}.part`;
  try {
    fs.writeFileSync(part, data);
    fs.renameSync(part, file);
  } catch (e) {
    fs.rmSync(part, { force: true });
    throw new DownloadError(`Không lưu được bản nghe thử (${e instanceof Error ? e.message : String(e)})`);
  }
  return { file, bytes };
}
