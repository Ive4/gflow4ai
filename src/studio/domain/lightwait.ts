/**
 * "Chờ nhẹ" (build 2.1, docs/build-2.1/spec.md): once Flow accepted a job, the app stops holding the heavy Flow
 * tab while the video is made. Rules shared by the desktop queue and the UI; no I/O here.
 *
 *   light    Chrome keeps one tiny same-origin tab and reads Flow's status itself (the browser's own session)
 *   closed   Chrome is closed; the app reads status over HTTP/2 through the profile's own network route
 *   browser  the normal full Flow tab (default, and every fallback)
 */
import { FLOW_MODELS, type FlowRefs, type JobMode, type JobSpec } from "./flow";

export type TrackingMode = "browser" | "light" | "closed";

export const TRACKING_LABEL: Record<TrackingMode, string> = {
  browser: "Chrome đầy đủ",
  light: "Chrome nghỉ nhẹ",
  closed: "Đã tắt Chrome",
};

export const TRACK = {
  /** Status reads after acceptance: 10 s, 20 s, 30 s, then every 60 s (±10 %). */
  pollMs: [10_000, 20_000, 30_000, 60_000] as readonly number[],
  jitter: 0.1,
  requestTimeoutMs: 20_000,
  /** Network errors / 5xx: two more reads, 5 s then 15 s apart, then back to the full Flow tab. */
  retryMs: [5_000, 15_000] as readonly number[],
  /** 429 without a usable Retry-After. */
  rateDefaultMs: 60_000,
  rateMaxMs: 5 * 60_000,
  /** The page's own status request must be seen this long after acceptance, else the full tab keeps the job. */
  captureMs: 25_000,
  /**
   * Chrome stays closed at most this long, then Flow's page takes the job over. Live 04/11/2026
   * (docs/build-2.1/p0a-live.md): a proxied profile's HTTP/2 reads were still accepted 30 min after Chrome exited.
   */
  detachedMaxMs: 15 * 60_000,
  /** Automatic light/closed watching ends 15 min after acceptance (spec §3); Flow's page then takes the job over. */
  deadlineMs: 15 * 60_000,
} as const;

/**
 * Job kinds the light watch may take: the result is the media Flow reports for the job. An extend is watched the
 * same way while Flow makes the new clip; the whole scene is then exported in Flow's page (Chrome reopens for that
 * only, `RECOVERY_NOTE.export`). Upscales stay in Flow's tab.
 */
const LIGHT_MODES = new Set<JobMode>(["video_text", "video_frames", "video_ingredients", "video_edit", "video_extend"]);

/** Job kinds the light watch may take at all (before Flow accepted anything). */
export function isLightMode(mode: JobMode): boolean {
  return LIGHT_MODES.has(mode);
}

/**
 * What has passed live Flow checks with Chrome closed (docs/build-2.1/evidence/ledger.md, AC-DHT-19). Spec §6: a
 * kind/model/count not on this list keeps waiting in the full Flow tab, whatever the wait-mode setting says.
 */
export const LIGHT_QUALIFIED: readonly { mode: JobMode; models: readonly string[]; maxCount: number }[] = [
  // 04/11/2026 P0a/P0b: 3 proxied accounts × 3 Omni ×1, 3 bench jobs, one Omni ×2 and one Lite ×1 (HTTP/2 media).
  // 04/11/2026 scope runs (docs/build-2.1/evidence/scope.md, 2 proxied + 1 direct account, Chrome closed while Flow
  // worked): Omni ×1/×4 at 360p and 720p; Lite ×2 (three runs) and ×4; Fast ×1 (two), ×2 (two) and ×4; Quality ×1.
  // Two ×2 runs lost one take inside Flow (refunded) and finish as k/N (AC-DHT-21).
  { mode: "video_text", models: ["omni-1.1-flash", "veo-3.1-lite", "veo-3.1-fast"], maxCount: 4 },
  { mode: "video_text", models: ["veo-3.1-quality"], maxCount: 1 },
  // Start frame (Omni ×1 twice and ×2, Lite) and start + end frames (Lite, Fast).
  { mode: "video_frames", models: ["omni-1.1-flash"], maxCount: 2 },
  { mode: "video_frames", models: ["veo-3.1-lite", "veo-3.1-fast"], maxCount: 1 },
  // Ingredients with Omni, Lite and Fast, one take each.
  { mode: "video_ingredients", models: ["omni-1.1-flash", "veo-3.1-lite", "veo-3.1-fast"], maxCount: 1 },
  // Omni edit of a clip Flow made (an uploaded video is not: see isLightQualified); a Lite extend (new clip watched
  // with Chrome closed, scene exported in Flow's page).
  { mode: "video_edit", models: ["omni-1.1-flash"], maxCount: 1 },
  { mode: "video_extend", models: ["veo-3.1-lite"], maxCount: 1 },
];

/** May this job (not yet sent) use "Chrome nghỉ nhẹ" / "Tắt Chrome" once Flow accepts it? */
export function isLightQualified(spec: Pick<JobSpec, "mode" | "model" | "count" | "editVideo">): boolean {
  // An uploaded video's edit: live 04/11/2026 Flow's second status answer had no status field for it, so the job
  // went back to Flow's page; it stays there until such an answer is understood.
  if (spec.mode === "video_edit" && spec.editVideo) return false;
  return isLightMode(spec.mode) && LIGHT_QUALIFIED.some((q) => q.mode === spec.mode && q.models.includes(spec.model) && spec.count <= q.maxCount);
}

/** One plain sentence for Settings: what the light wait applies to today (from LIGHT_QUALIFIED, so it cannot drift). */
export function lightScopeText(): string {
  const short = (id: string) => (FLOW_MODELS.find((m) => m.id === id)?.label ?? id).replace(" 3.1", "").replace(" 1.1 Flash", "");
  const segments = (Object.keys(LIGHT_SCOPE_KIND) as (keyof typeof LIGHT_SCOPE_KIND)[]).flatMap((mode) => {
    const rows = LIGHT_QUALIFIED.filter((q) => q.mode === mode);
    if (!rows.length) return [];
    const parts = rows.map((q) => `${q.models.map(short).join(", ")} (${q.maxCount === 1 ? "1 bản" : `1–${q.maxCount} bản`})`);
    return [`${LIGHT_SCOPE_KIND[mode]} ${parts.join(", ")}`];
  });
  return `Hiện áp dụng cho ${segments.join("; ")}. Việc khác vẫn giữ Flow mở cho chắc.`;
}

const LIGHT_SCOPE_KIND = {
  video_text: "video từ câu lệnh",
  video_frames: "khung đầu/cuối",
  video_ingredients: "thành phần",
  video_edit: "sửa video Flow đã làm",
  video_extend: "kéo dài video",
} as const;

/** May this accepted job be watched outside the full Flow tab? */
export function lightEligible(mode: JobMode, refs: FlowRefs | null, saved: ReadonlySet<string>): boolean {
  if (!LIGHT_MODES.has(mode) || !refs || !refs.outputs.length) return false;
  if (refs.outputs.some((o) => !o.mediaId)) return false;
  return refs.outputs.some((o) => !saved.has(o.mediaId));
}

/** Wait before status read `n` (0-based) with ±10 % jitter (`random` in [0, 1)). */
export function pollDelayMs(n: number, random: () => number = Math.random): number {
  const base = TRACK.pollMs[Math.min(Math.max(0, n), TRACK.pollMs.length - 1)]!;
  return Math.round(base * (1 - TRACK.jitter + 2 * TRACK.jitter * random()));
}

/** Retry-After (seconds or HTTP date) → ms to wait, kept within [1 s, 5 min]; missing/invalid → 60 s. */
export function retryAfterMs(header: string | null | undefined, now: number): number {
  const clamp = (ms: number) => Math.max(1_000, Math.min(TRACK.rateMaxMs, Math.round(ms)));
  if (!header) return TRACK.rateDefaultMs;
  const t = header.trim();
  if (/^\d+$/.test(t)) return clamp(Number(t) * 1000);
  const at = Date.parse(t);
  return Number.isFinite(at) ? clamp(at - now) : TRACK.rateDefaultMs;
}

/** What one status read says, from facts the reader extracted (body parsing stays with the protocol code). */
export interface ReadFacts {
  /** HTTP status; 0 = no answer (network/timeout). */
  code: number;
  /** HTML/sign-in page instead of Flow's answer. */
  html: boolean;
  /** Flow's PUBLIC_ERROR_* code if any. */
  publicError: string | null;
  /** A frame of the asked RPC came back with an error code instead of data. */
  rpcError: boolean;
  /** Per expected media: done/running/failed as Flow said, or "missing" when the answer did not mention it. */
  media: ("done" | "running" | "failed" | "missing")[];
}

export type ReadVerdict =
  /** Every output is done. */
  | "done"
  | "running"
  /** Flow says the generation failed (not an app/network problem). */
  | "failed"
  /** Not accepted as this session (401/403, sign-in page, unusual activity): leave HTTP at once. */
  | "auth"
  /** Network/timeout/5xx: retry within the limit. */
  | "retry"
  | "rate"
  /** 200 but not an answer about our media: never guessed, the full tab takes over. */
  | "unknown";

export function readVerdict(f: ReadFacts): ReadVerdict {
  if (f.publicError && /UNUSUAL/.test(f.publicError)) return "auth";
  if (f.code === 401 || f.code === 403 || f.html) return "auth";
  if (f.code === 429) return "rate";
  if (f.code === 0 || f.code >= 500) return "retry";
  if (f.code !== 200 || f.rpcError || f.publicError || !f.media.length || f.media.includes("missing")) return "unknown";
  // One take of a multi-output job can fail while the others finish (Veo ×2, seen live 04/11/2026): the job is
  // over once nothing is still running; it fails only when Flow made none of them (AC-DHT-21).
  if (f.media.every((m) => m === "failed")) return "failed";
  return f.media.includes("running") ? "running" : "done";
}

/** Why the light/closed watch handed the job back to the full Flow tab (shown in the job's detail). */
export const RECOVERY_NOTE: Record<"auth" | "unknown" | "retry" | "deadline" | "capture" | "control" | "download" | "user" | "off" | "export", string> = {
  export: "Flow đã làm xong đoạn mới — em mở lại Flow chỉ để ghép và tải cả cảnh (không tạo lại)",
  auth: "Flow không nhận phiên đọc nhẹ — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)",
  unknown: "Phản hồi của Flow khác dự kiến — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)",
  retry: "Mạng chập chờn khi đọc trạng thái — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)",
  deadline: "Flow tạo lâu — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)",
  capture: "Chưa thấy Flow báo trạng thái — em giữ Flow mở cho việc này",
  control: "Phép đọc thử chưa đạt — em giữ Flow mở cho việc này",
  download: "Không tải được bằng đường nhẹ — em mở lại Flow để tải việc này (không tạo lại)",
  user: "Anh mở Chrome của hồ sơ — em theo dõi việc này trong Flow",
  off: "Đã tắt chế độ chờ nhẹ — em theo dõi tiếp việc này trong Flow (không tạo lại)",
};
