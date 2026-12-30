/**
 * "去除 Gemini 水印" (docs/build-2.1/spec.md §Logo): when the setting is on, each downloaded Flow video is cleaned
 * on this computer by the bundled engine and the untouched original is kept next to it. Pure rules shared by the
 * desktop main process and the UI; no I/O here.
 */

/** Where an output stands with the visible logo. Absent = the setting was off when it was saved. */
export type LogoState = "pending" | "removed" | "none" | "failed";

export const LOGO_STATE_LABEL: Record<LogoState, { zh: string; en: string }> = {
  pending: { zh: "正在去除水印", en: "Removing logo" },
  removed: { zh: "已去除水印", en: "Logo removed" },
  none: { zh: "未检测到水印", en: "No logo found" },
  failed: { zh: "未能去除水印", en: "Logo not removed" },
};

/** Folder (next to the cleaned video) that keeps the original file Flow gave, logo included. */
export const ORIGINALS_DIR = "含水印原文件";

/** Largest video the engine is given (it holds the whole file in memory); bigger ones keep their logo. */
export const LOGO_MAX_BYTES = 400 * 1024 * 1024;

export const REMOVE_LOGO_DEFAULT = true;

/** Unset preferences adopt the default; an explicit user's opt-out remains off. */
export function logoPreference(value: unknown): boolean {
  return typeof value === "boolean" ? value : REMOVE_LOGO_DEFAULT;
}

/** Both media types enter detection; uncertain/no-logo files are never replaced. */
export function shouldCleanLogo(input: { enabled: boolean; kind: "image" | "video"; bytes: number }): boolean {
  return input.enabled && input.bytes > 0 && input.bytes <= LOGO_MAX_BYTES;
}

export function acceptCleanedImage(input: { source: { width: number; height: number } | null; cleaned: { width: number; height: number } | null; cleanedBytes: number }): CleanCheck {
  if (!input.source || !input.cleaned || input.source.width <= 0 || input.source.height <= 0 || input.cleanedBytes <= 0) return { ok: false, reason: "去水印后的图片无法读取" };
  if (input.source.width !== input.cleaned.width || input.source.height !== input.cleaned.height) return { ok: false, reason: "去水印后的图片尺寸与原图不一致" };
  return { ok: true };
}

/**
 * Encoder target for the cleaned copy: never below the source (the first live run re-encoded 5.4 → 1.7 Mbps),
 * at least 8 Mbps, at most 40 Mbps. Megabits per second, one decimal.
 */
export function cleanBitrateMbps(input: { bytes: number; durationMs: number | null }): number {
  const ms = input.durationMs && input.durationMs > 0 ? input.durationMs : null;
  const source = ms ? (input.bytes * 8) / (ms / 1000) / 1_000_000 : 0;
  const target = Math.min(40, Math.max(8, source * 1.5));
  return Math.round(target * 10) / 10;
}

export type CleanCheck = { ok: true } | { ok: false; reason: string };

/**
 * A cleaned file replaces the original only when it is a real MP4 of the same length (±0.25 s) and not
 * suspiciously small; anything else keeps the original untouched.
 */
export function acceptCleaned(input: { sourceMs: number | null; cleanedMs: number | null; cleanedBytes: number; sourceBytes: number }): CleanCheck {
  if (input.cleanedMs === null) return { ok: false, reason: "去水印后的视频无法读取时长" };
  if (input.sourceMs !== null && Math.abs(input.cleanedMs - input.sourceMs) > 250) {
    return { ok: false, reason: `去水印后的视频时长为 ${(input.cleanedMs / 1000).toFixed(2)} 秒，与原视频 ${(input.sourceMs / 1000).toFixed(2)} 秒不一致` };
  }
  if (input.cleanedBytes < Math.max(10_000, input.sourceBytes * 0.1)) return { ok: false, reason: "去水印后的视频文件异常偏小" };
  return { ok: true };
}

/** The engine's own words (it reports in Chinese) → what the person sees. Low confidence = no logo to remove. */
export function logoFailure(message: string): { state: "none" | "failed"; note: string } {
  const m = message || "";
  if (/置信度偏低|low confidence|no watermark|未检测到/i.test(m)) return { state: "none", note: "未检测到明显水印 — 已保留原文件" };
  if (/WebCodecs|H\.264|AVC|编码/i.test(m)) return { state: "failed", note: "此电脑暂不支持 H.264 视频编码 — 已保留原文件" };
  if (/timeout|no progress|超时|耗时过长/i.test(m)) return { state: "failed", note: "去除水印耗时过长 — 已保留原文件" };
  return { state: "failed", note: "未能去除水印 — 已保留原文件" };
}
