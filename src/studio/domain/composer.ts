/**
 * Studio composer — pure rules for the chat-style prompt box (docs/build-2.0/spec.md §3 F1–F4, AC-STU-02…12,
 * AC-CRD-01, AC-EDT-02/03, AC-EXT-01, AC-UPS-01). The screen only renders what these functions decide, so the
 * web preview and the Windows app send exactly the same jobs.
 */
import { parseMentions } from "./character";
import {
  aspectsFor,
  BATCH_MAX,
  checkEditVideo,
  CREDITS_FRESH_MS,
  EDIT_MODEL,
  estimateCredits,
  durationDefault,
  EXTEND_MODEL,
  sourceShape,
  ingredientError,
  isOmni,
  MAX_REF_IMAGES,
  modelById,
  normalizeSpec,
  splitPrompts,
  STAGE_LABEL,
  unitPrice,
  type Aspect,
  type Distribute,
  type Duration,
  type FlowKind,
  type FlowModelId,
  type FollowUps,
  type JobBase,
  type JobMode,
  type JobStage,
  type JobStatus,
  type OutputCount,
  type Resolution,
} from "./flow";

// ───────────────────────── saved settings (AC-STU-12) ─────────────────────────

/** How a video starts: from the prompt only, from frames, or from ingredients (images and characters). */
export type VideoWay = "text" | "frames" | "ingredients";

/** Composer settings kept across restarts: kind, way, models, aspect, quality, length, outputs, profiles. */
export interface ComposerPrefs {
  kind: FlowKind;
  way: VideoWay;
  imageModel: FlowModelId;
  videoModel: FlowModelId;
  imageAspect: Aspect;
  videoAspect: Aspect;
  resolution: Resolution;
  durationSec: Duration;
  count: OutputCount;
  /** "auto" = any signed-in profile; otherwise the profiles picked by hand. */
  profiles: "auto" | string[];
  distribute: Distribute;
  /** "Nhiều câu lệnh": one prompt per line. */
  multi: boolean;
}

export const DEFAULT_PREFS: ComposerPrefs = {
  kind: "video",
  way: "text",
  imageModel: "nano-banana-2.1",
  videoModel: "omni-1.1-flash",
  imageAspect: "16:9",
  videoAspect: "16:9",
  resolution: "360p",
  durationSec: 4,
  count: 1,
  profiles: "auto",
  distribute: "spread",
  multi: false,
};

export const PREFS_KEY = "flow-studio.composer.v1";

const oneOf = <T>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);

/** Reads saved composer settings; anything missing or invalid falls back to the default for that field. */
export function parsePrefs(raw: unknown): ComposerPrefs {
  let o: Record<string, unknown> = {};
  if (typeof raw === "string") {
    try {
      const v: unknown = JSON.parse(raw);
      if (v && typeof v === "object") o = v as Record<string, unknown>;
    } catch {
      o = {};
    }
  } else if (raw && typeof raw === "object") o = raw as Record<string, unknown>;
  const d = DEFAULT_PREFS;
  const imageModel = modelById(String(o["imageModel"]))?.kind === "image" ? (o["imageModel"] as FlowModelId) : d.imageModel;
  const videoModel = modelById(String(o["videoModel"]))?.kind === "video" ? (o["videoModel"] as FlowModelId) : d.videoModel;
  const ids = Array.isArray(o["profiles"]) ? (o["profiles"] as unknown[]).filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 64).slice(0, 200) : null;
  return {
    kind: oneOf(o["kind"], ["image", "video"] as const, d.kind),
    way: oneOf(o["way"], ["text", "frames", "ingredients"] as const, d.way),
    imageModel,
    videoModel,
    imageAspect: oneOf(o["imageAspect"], aspectsFor("image"), d.imageAspect),
    videoAspect: oneOf(o["videoAspect"], aspectsFor("video_text"), d.videoAspect),
    resolution: oneOf(o["resolution"], ["360p", "720p"] as const, d.resolution),
    durationSec: oneOf(o["durationSec"], modelById(videoModel)?.durations ?? [4, 6, 8, 10], durationDefault(videoModel)),
    count: oneOf(o["count"], [1, 2, 3, 4] as const, d.count),
    profiles: ids && ids.length ? ids : "auto",
    distribute: oneOf(o["distribute"], ["spread", "each"] as const, d.distribute),
    multi: o["multi"] === true,
  };
}

// ───────────────────────── draft and plan ─────────────────────────

export interface ComposerAsset {
  token: string;
  name: string;
  url: string;
}

export interface ComposerVideo extends ComposerAsset {
  bytes: number;
  durationMs: number | null;
  /** "Tôi có quyền dùng video này" ticked (AC-EDT-03). */
  rights: boolean;
}

/** A follow-up on a finished Flow video: the box carries "Tiếp từ …" and Flow's model is locked. */
export interface ComposerContext {
  kind: "extend" | "edit";
  jobId: string;
  index: number;
  /** Prompt of the source, for the chip. */
  sourcePrompt: string;
  /** Thumbnail of the source. */
  poster?: string | undefined;
  model?: FlowModelId | undefined;
  resolution?: Resolution | undefined;
  durationSec?: Duration | undefined;
}

export interface ComposerDraft {
  text: string;
  start: ComposerAsset | null;
  end: ComposerAsset | null;
  refs: ComposerAsset[];
  editVideo: ComposerVideo | null;
  context: ComposerContext | null;
}

export const EMPTY_DRAFT: ComposerDraft = { text: "", start: null, end: null, refs: [], editVideo: null, context: null };

export interface ComposerProfile {
  id: string;
  name: string;
  session: { state: "signed_in" | "signed_out" | "unknown" };
  chrome: { state: string; mode: "control" | "plain" | null };
  flow: { credits: number | null; creditsAt: number | null };
}

/** Whether the queue can give this profile work (signed out / signing in by hand cannot). */
export function readyForJobs(p: Pick<ComposerProfile, "session" | "chrome">): { ok: boolean; label: string } {
  if (p.session.state === "signed_out") return { ok: false, label: "Chưa đăng nhập Google" };
  if (p.chrome.state === "running" && p.chrome.mode === "plain") return { ok: false, label: "Đang đăng nhập (Chrome thường)" };
  if (p.chrome.state === "running") return { ok: true, label: "Chrome đang mở" };
  return { ok: true, label: p.session.state === "signed_in" ? "Sẵn sàng — app tự mở Chrome" : "Chưa rõ phiên — app sẽ kiểm khi chạy" };
}

export type ComposerSubmit =
  | { kind: "batch"; base: JobBase; prompts: string[]; profileIds: string[]; distribute: Distribute }
  | { kind: "followUp"; jobId: string; index: number; followUp: "extend" | "edit"; prompt: string };

export interface ComposerPlan {
  /** Why "Gửi" is off; null = it can send. */
  reason: string | null;
  submit: ComposerSubmit | null;
  mode: JobMode;
  model: FlowModelId;
  /** The model is fixed by Flow (extend and edit: Omni 1.2 Flash). */
  modelLocked: boolean;
  prompts: string[];
  jobCount: number;
  perJob: number;
  total: number;
  /** Characters mentioned with @. */
  characters: string[];
  /** Informational line under the box (Flow uses 30 s, price above the cap…). */
  note: string | null;
}

export interface PlanInput {
  prefs: ComposerPrefs;
  draft: ComposerDraft;
  profiles: readonly ComposerProfile[];
  characters: readonly { id: string; name: string }[];
  jobCreditCap: number;
}

/** "≈ 24 credit" / "0 credit" (AC-STU-06). */
export const creditLabel = (n: number) => (n === 0 ? "0 credit" : `≈ ${n.toLocaleString("vi-VN")} credit`);

/** The first 40 characters of a prompt for "Tiếp từ: …" (AC-STU-08). */
export const contextLabel = (prompt: string) => {
  const t = prompt.trim().replace(/\s+/g, " ");
  return [...t].length > 40 ? `${[...t].slice(0, 40).join("")}…` : t;
};

export function modeOf(prefs: Pick<ComposerPrefs, "kind" | "way">, draft: Pick<ComposerDraft, "editVideo" | "context">, hasCharacters: boolean): JobMode {
  if (draft.context) return draft.context.kind === "extend" ? "video_extend" : "video_edit";
  if (prefs.kind === "image") return "image";
  if (draft.editVideo) return "video_edit";
  if (prefs.way === "frames") return "video_frames";
  if (prefs.way === "ingredients" || hasCharacters) return "video_ingredients";
  return "video_text";
}

/**
 * Everything "Gửi" needs: the jobs it would add, their estimate and, when it cannot send, the one reason shown
 * on the disabled button. Never throws; the main process validates again.
 */
export function planComposer(input: PlanInput): ComposerPlan {
  const { prefs, draft } = input;
  const ctx = draft.context;
  const multi = prefs.multi && !ctx && !draft.editVideo;
  const prompts = multi ? splitPrompts(draft.text) : draft.text.trim() ? [draft.text.trim()] : [];
  const mentioned = new Set<string>();
  for (const p of prompts) for (const id of parseMentions(p, input.characters).ids) mentioned.add(id);
  const characters = ctx || draft.editVideo ? [] : [...mentioned];
  const mode = modeOf(prefs, draft, characters.length > 0);
  const model: FlowModelId = mode === "video_extend" ? EXTEND_MODEL : mode === "video_edit" ? EDIT_MODEL : prefs.kind === "image" ? prefs.imageModel : prefs.videoModel;
  const out = (reason: string | null, submit: ComposerSubmit | null, perJob: number, jobCount: number, note: string | null = null): ComposerPlan => ({
    reason,
    submit: reason ? null : submit,
    mode,
    model,
    modelLocked: mode === "video_extend" || mode === "video_edit",
    prompts,
    jobCount,
    perJob,
    total: perJob * jobCount,
    characters,
    note,
  });

  // Follow-up on a Flow video: one prompt, the profile that made the video, Flow's fixed model.
  if (ctx) {
    const shape = sourceShape({ model: ctx.model ?? "veo-3.1-lite", resolution: ctx.resolution, durationSec: ctx.durationSec });
    const perJob = unitPrice({ mode, model, resolution: shape.resolution, durationSec: ctx.kind === "extend" ? 4 : shape.durationSec, source: { jobId: ctx.jobId, index: ctx.index, mediaId: "", itemId: "", projectId: "" } });
    if (!prompts.length) return out(ctx.kind === "extend" ? "Nhập điều xảy ra tiếp theo" : "Mô tả cách sửa video", null, perJob, 1);
    return out(null, { kind: "followUp", jobId: ctx.jobId, index: ctx.index, followUp: ctx.kind, prompt: prompts[0]! }, perJob, 1, ctx.kind === "extend" ? "Flow kéo dài bằng Omni 1.2 Flash, thêm 4 giây" : "Flow sửa video bằng Omni 1.2 Flash; đọc lại giá trước khi tạo");
  }

  const aspect = prefs.kind === "image" ? prefs.imageAspect : prefs.videoAspect;
  const base: JobBase = normalizeSpec({
    mode,
    prompt: "x",
    model,
    aspect: aspectsFor(mode).includes(aspect) ? aspect : "16:9",
    count: mode === "video_edit" ? 1 : prefs.count,
    ...(mode !== "image" && isOmni(model) ? { resolution: prefs.resolution, durationSec: prefs.durationSec } : {}),
    ...(mode === "video_frames" && draft.start ? { startImage: draft.start.token, ...(draft.end ? { endImage: draft.end.token } : {}) } : {}),
    ...(mode === "video_ingredients" || mode === "image" ? { refImages: draft.refs.map((r) => r.token), characters } : {}),
    ...(mode === "video_edit" && draft.editVideo ? { editVideo: draft.editVideo.token } : {}),
  });
  delete (base as { prompt?: string }).prompt;
  const perJob = estimateCredits({ ...base, count: base.count });

  // Profiles: "auto" = every profile that can take work; picked by hand = each must be signed in (AC-STU-11).
  const known = input.profiles;
  let profileIds: string[];
  let reason: string | null = null;
  if (prefs.profiles === "auto") {
    profileIds = known.filter((p) => readyForJobs(p).ok).map((p) => p.id);
    if (!known.length) reason = "Chưa có hồ sơ — thêm hồ sơ và đăng nhập Google trước";
    else if (!profileIds.length) reason = "Chưa có hồ sơ nào đăng nhập Google";
  } else {
    const picked = prefs.profiles.map((id) => known.find((p) => p.id === id)).filter((p): p is ComposerProfile => !!p);
    profileIds = picked.map((p) => p.id);
    const notReady = picked.find((p) => !readyForJobs(p).ok);
    if (!picked.length) reason = "Chọn ít nhất 1 hồ sơ";
    else if (notReady) reason = notReady.session.state === "signed_out" ? `Hồ sơ ${notReady.name} chưa đăng nhập Google` : `Hồ sơ ${notReady.name}: ${readyForJobs(notReady).label}`;
  }
  const jobCount = prefs.distribute === "each" && multi ? prompts.length * Math.max(1, profileIds.length) : prompts.length;

  const firstReason = (): string | null => {
    if (multi && prompts.length > BATCH_MAX) return `Tối đa ${BATCH_MAX} câu lệnh mỗi lần`;
    if (isOmni(model) && !modelById(model)?.durations?.includes(prefs.durationSec)) return "Chọn lại độ dài hợp với model";
    if (!prompts.length) return mode === "video_edit" ? "Mô tả cách sửa video" : "Nhập câu lệnh";
    if (mode === "video_frames" && !draft.start) return "Thêm khung đầu";
    if (mode === "video_frames" && characters.length) return "Khung hình không dùng nhân vật — bỏ khung hình hoặc bỏ @nhân vật";
    if (mode === "video_edit") {
      const v = draft.editVideo!;
      const c = checkEditVideo({ name: v.name, bytes: v.bytes, durationMs: v.durationMs });
      if (!c.ok) return c.error;
      if (!v.rights) return "Tick “Tôi có quyền dùng video này” để gửi";
    }
    if (mode === "image" && draft.refs.length + characters.length > MAX_REF_IMAGES) return `Ảnh nhận tối đa ${MAX_REF_IMAGES} tham chiếu (ảnh + nhân vật)`;
    if (mode === "video_ingredients") {
      const e = ingredientError(model, draft.refs.length, characters.length);
      if (e) return e;
    }
    if (prefs.distribute === "each" && multi && jobCount > BATCH_MAX) return `Một lần thêm tối đa ${BATCH_MAX} việc (đang là ${jobCount})`;
    return reason;
  };
  const why = firstReason();
  const notes: string[] = [];
  if (mode === "video_edit" && draft.editVideo) {
    const c = checkEditVideo({ name: draft.editVideo.name, bytes: draft.editVideo.bytes, durationMs: draft.editVideo.durationMs });
    if (c.ok && c.note) notes.push(c.note);
  }
  if (perJob > input.jobCreditCap) notes.push(`Mỗi việc ~${perJob} credit, cao hơn trần ${input.jobCreditCap} — app sẽ dừng trước khi bấm tạo`);
  return out(why, { kind: "batch", base, prompts, profileIds, distribute: multi ? prefs.distribute : "spread" }, perJob, jobCount, notes.join(" · ") || null);
}

/**
 * Picking a character with @: the box moves to Ingredients. With frames attached the screen first asks
 * "Bỏ khung hình để dùng nhân vật?" (AC-STU-10).
 */
export function onCharacterPicked(prefs: ComposerPrefs, draft: ComposerDraft): { prefs: ComposerPrefs; askDropFrames: boolean } {
  if (prefs.kind === "image") return { prefs, askDropFrames: false };
  if (prefs.way === "frames" && (draft.start || draft.end)) return { prefs, askDropFrames: true };
  return { prefs: { ...prefs, way: "ingredients" }, askDropFrames: false };
}

/** `@Ba` right before the caret → "Ba" (the mention being typed), else null. */
export function mentionQuery(text: string, caret: number): { query: string; start: number } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at < 0) return null;
  if (at > 0 && !/\s|[(“"']/.test(before[at - 1]!)) return null;
  const q = before.slice(at + 1);
  if (q.length > 40 || /[\n@]/.test(q) || /\s{2}/.test(q)) return null;
  return { query: q, start: at };
}

/** Replaces the mention being typed with `@Tên ` and returns the new text and caret. */
export function insertMention(text: string, at: { start: number; query: string }, name: string): { text: string; caret: number } {
  const inserted = `@${name} `;
  const end = at.start + 1 + at.query.length;
  const next = text.slice(0, at.start) + inserted + text.slice(end).replace(/^ /, "");
  return { text: next, caret: at.start + inserted.length };
}

// ───────────────────────── credits (AC-CRD-01) ─────────────────────────

/** Header total: fresh balances of signed-in profiles; unread/expired ones are counted as unknown, not added. */
export function creditSummary(profiles: readonly Pick<ComposerProfile, "session" | "flow">[], now: number): { total: number; unknown: number; signedIn: number } {
  let total = 0;
  let unknown = 0;
  let signedIn = 0;
  for (const p of profiles) {
    if (p.session.state !== "signed_in") continue;
    signedIn++;
    const fresh = p.flow.credits !== null && p.flow.creditsAt !== null && now - p.flow.creditsAt <= CREDITS_FRESH_MS;
    if (fresh) total += p.flow.credits!;
    else unknown++;
  }
  return { total, unknown, signedIn };
}

// ───────────────────────── output actions (AC-EXT-01, AC-UPS-01, AC-STU-08/09) ─────────────────────────

export type OutputActionId = "extend" | "edit" | "upscale" | "useStart" | "useIngredient" | "download" | "openInFlow";

export interface OutputAction {
  id: OutputActionId;
  label: string;
}

/** The buttons on one finished output, from Flow's follow-ups for it (computed by the main process). */
export function outputActions(output: { kind: FlowKind; followUps?: FollowUps | undefined; inFlow?: boolean | undefined }): OutputAction[] {
  const f = output.followUps ?? { extend: false, edit: false, upscale: null };
  const out: OutputAction[] = [];
  if (f.extend) out.push({ id: "extend", label: "Kéo dài" });
  if (f.edit) out.push({ id: "edit", label: "Sửa video" });
  if (f.upscale) out.push({ id: "upscale", label: `Bản ${f.upscale} · 0 credit` });
  out.push({ id: "useStart", label: "Dùng làm khung đầu" });
  if (output.kind === "image") out.push({ id: "useIngredient", label: "Dùng làm thành phần" });
  out.push({ id: "download", label: "Hiện trong thư mục" });
  if (output.inFlow) out.push({ id: "openInFlow", label: "Mở trong Flow" });
  return out;
}

// ───────────────────────── timeline (turns) ─────────────────────────

export interface TurnJob {
  id: string;
  batchId: string;
  status: JobStatus;
  stage: JobStage | null;
  createdAt: number;
  startedAt: number | null;
  origin?: string | undefined;
}

export interface Turn<J extends TurnJob> {
  id: string;
  createdAt: number;
  jobs: J[];
}

/** Jobs grouped into turns (one send = one turn), oldest first; character sync jobs are not turns. */
export function groupTurns<J extends TurnJob>(jobs: readonly J[]): Turn<J>[] {
  const map = new Map<string, Turn<J>>();
  for (const j of jobs) {
    if (j.origin === "sync") continue;
    const t = map.get(j.batchId);
    if (t) {
      t.jobs.push(j);
      t.createdAt = Math.min(t.createdAt, j.createdAt);
    } else map.set(j.batchId, { id: j.batchId, createdAt: j.createdAt, jobs: [j] });
  }
  const turns = [...map.values()];
  for (const t of turns) t.jobs.sort((a, b) => a.createdAt - b.createdAt);
  return turns.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
}

export const TURN_PAGE = 30;

/**
 * How many of the newest jobs the app keeps in the snapshot (every queued/running job is always included).
 * Studio and the library ask for 200 more at a time from the machine when the user scrolls past the oldest one
 * ("Tải thêm từ máy"); the window resets when the app restarts so the snapshot stays small.
 */
export const JOB_WINDOW_DEFAULT = 400;
export const JOB_WINDOW_STEP = 200;
export const JOB_WINDOW_MAX = 5000;
export const nextJobWindow = (current: number) => Math.min(JOB_WINDOW_MAX, Math.max(JOB_WINDOW_DEFAULT, current) + JOB_WINDOW_STEP);

/** The newest `pages × 30` turns (scrolling up loads the next 30, AC-STU-13). */
export function visibleTurns<T>(turns: readonly T[], pages: number): { shown: T[]; more: number } {
  const n = Math.max(1, pages) * TURN_PAGE;
  const shown = turns.slice(Math.max(0, turns.length - n));
  return { shown, more: turns.length - shown.length };
}

/** "1:12", "12:05", "1:02:03" — running time, no percentage or ETA (AC-STU-07). */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export type TurnTone = "ok" | "live" | "idle" | "warn" | "bad";

/** One status chip for a turn: its stage while one job runs, counts for many, the outcome when finished. */
export function turnStatus(jobs: readonly Pick<TurnJob, "status" | "stage" | "startedAt">[], now: number): { label: string; tone: TurnTone; elapsed: string | null } {
  const n = jobs.length;
  const by = (s: JobStatus) => jobs.filter((j) => j.status === s).length;
  const running = jobs.filter((j) => j.status === "running");
  const done = by("done");
  const failed = by("failed");
  const cancelled = by("cancelled");
  const queued = by("queued");
  if (running.length) {
    const first = running[0]!;
    const label = n === 1 ? STAGE_LABEL[first.stage ?? "opening"] : `${done}/${n} xong · ${running.length} đang chạy`;
    return { label, tone: "live", elapsed: n === 1 && first.startedAt ? formatElapsed(now - first.startedAt) : null };
  }
  if (queued) return { label: n === 1 ? "Đang chờ" : `${done}/${n} xong · ${queued} đang chờ`, tone: "idle", elapsed: null };
  if (done === n) return { label: "Đã hoàn thành", tone: "ok", elapsed: null };
  if (failed && !done) return { label: n === 1 ? "Lỗi" : `${failed} việc lỗi`, tone: "bad", elapsed: null };
  if (cancelled === n) return { label: "Đã huỷ", tone: "idle", elapsed: null };
  return { label: `${done}/${n} xong${failed ? ` · ${failed} lỗi` : ""}${cancelled ? ` · ${cancelled} huỷ` : ""}`, tone: "warn", elapsed: null };
}

/** Chips under a turn's prompt: way, model, quality, length, aspect, outputs (as the concept S02 shows). */
export function specChips(spec: { mode: JobMode; model: FlowModelId; aspect: Aspect; count: OutputCount; resolution?: Resolution | undefined; durationSec?: Duration | undefined; upscaleTo?: string | undefined }): string[] {
  const way: Record<JobMode, string> = {
    image: "Ảnh",
    video_text: "Video · Từ chữ",
    video_frames: "Video · Khung hình",
    video_ingredients: "Video · Thành phần",
    video_upscale: `Bản ${spec.upscaleTo ?? "1080p"}`,
    video_extend: "Kéo dài",
    video_edit: "Sửa video",
    character_sync: "Đồng bộ nhân vật",
  };
  const chips = [way[spec.mode], modelById(spec.model)?.label ?? spec.model];
  if (spec.mode === "video_upscale") return chips;
  if (spec.mode !== "image") {
    if (isOmni(spec.model) && spec.mode !== "video_edit") chips.push(spec.resolution ?? "360p", `${spec.durationSec ?? durationDefault(spec.model)} giây`);
    else if (spec.mode !== "video_edit") chips.push("720p", "8 giây");
  }
  chips.push(spec.aspect);
  if (spec.count > 1) chips.push(`x${spec.count}`);
  return chips;
}

export const SUGGESTIONS: readonly { kind: FlowKind; text: string }[] = [
  { kind: "video", text: "Cận cảnh ly cà phê trứng bốc khói trên bàn gỗ, nắng sớm Hà Nội, máy quay lia chậm" },
  { kind: "image", text: "Áp phích phong cách màu nước: thuyền giấy trôi trên phố mưa Hội An, đèn lồng vàng" },
  { kind: "video", text: "Bà cụ bán phở bưng tô phở nóng, cười nói “Phở nóng đây, ăn cho ngon nha!”" },
];
