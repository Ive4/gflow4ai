/**
 * Google Flow generation rules — pure, shared by the UI, the web demo and the Windows main process:
 * models, observed prices, job specs and their validation, batch planning, credit gates, job states,
 * output naming and media sniffing. Prices are what the live Flow UI showed (docs/build-1.0/poc-flow.md);
 * the driver always re-reads the live price before it presses "generate".
 */

export type FlowKind = "image" | "video";
/** `character_sync` builds characters in a profile's Flow (0 credit, no generation, no outputs). */
export type JobMode = "image" | "video_text" | "video_frames" | "video_ingredients" | "video_upscale" | "video_extend" | "video_edit" | "character_sync";
export type UpscaleTarget = "1080p" | "720p";
export type OutputVariant = "original" | UpscaleTarget | "extended" | "edited";
export type Aspect = "16:9" | "9:16" | "4:3" | "1:1" | "3:4";
export type Resolution = "360p" | "720p";
export type Duration = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
export type OutputCount = 1 | 2 | 3 | 4;
export type FlowModelId = "nano-banana-3" | "nano-banana-pro" | "nano-banana-2.1" | "nano-banana-2-lite" | "omni-1.1-flash" | "omni-1.2-flash" | "veo-3.1-lite" | "veo-3.1-fast" | "veo-3.1-quality";

export interface FlowModel {
  id: FlowModelId;
  label: string;
  kind: FlowKind;
  /** Name in Flow's model menu (same in every UI language; the 🍌 prefix is ignored). */
  menu: string;
  blurb: string;
  /** Omni only: Flow offers a resolution and a length. Veo is fixed at 720p / 8 s on the current UI. */
  resolutions?: readonly Resolution[];
  durations?: readonly Duration[];
  durationControl?: "buttons" | "slider";
  defaultDuration?: Duration;
}

export const FLOW_MODELS: readonly FlowModel[] = [
  { id: "nano-banana-2.1", label: "Nano Banana 2.1", kind: "image", menu: "Nano Banana 2.1", blurb: "Nhanh, đẹp, miễn phí" },
  { id: "nano-banana-3", label: "Nano Banana 3", kind: "image", menu: "Nano Banana 3", blurb: "Mới nhất, chi tiết nhất, miễn phí" },
  { id: "nano-banana-pro", label: "Nano Banana Pro", kind: "image", menu: "Nano Banana Pro", blurb: "Chi tiết nhất, miễn phí" },
  { id: "nano-banana-2-lite", label: "Nano Banana 2 Lite", kind: "image", menu: "Nano Banana 2 Lite", blurb: "Nhẹ nhất, miễn phí" },
  { id: "omni-1.2-flash", label: "Omni 1.2 Flash", kind: "video", menu: "Omni 1.2 Flash", blurb: "3–15 giây · trên 10 giây cần gói trả phí", resolutions: ["360p", "720p"], durations: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], durationControl: "slider", defaultDuration: 10 },
  { id: "omni-1.1-flash", label: "Omni 1.1 Flash", kind: "video", menu: "Omni 1.1 Flash", blurb: "Rẻ, chọn 360p/720p và 4–10 giây", resolutions: ["360p", "720p"], durations: [4, 6, 8, 10] },
  { id: "veo-3.1-lite", label: "Veo 3.1 Lite", kind: "video", menu: "Veo 3.1 - Lite", blurb: "8 giây 720p, kéo dài được" },
  { id: "veo-3.1-fast", label: "Veo 3.1 Fast", kind: "video", menu: "Veo 3.1 - Fast", blurb: "8 giây 720p, đẹp hơn" },
  { id: "veo-3.1-quality", label: "Veo 3.1 Quality", kind: "video", menu: "Veo 3.1 - Quality", blurb: "8 giây 720p, đẹp nhất, đắt" },
];

export const IMAGE_ASPECTS: readonly Aspect[] = ["16:9", "4:3", "1:1", "3:4", "9:16"];
export const VIDEO_ASPECTS: readonly Aspect[] = ["16:9", "9:16"];
/** References (images + characters) an image job may carry. */
export const MAX_REF_IMAGES = 3;
/** Ingredient limits seen on the live Flow UI 03/11/2026 (docs/build-2.0/evidence/poc-p0.md). */
export const OMNI_MAX_INGREDIENTS = 6;
export const VEO_INGREDIENT_SLOTS = 3;
/** A character fills two Veo ingredient slots (portrait + body). */
export const CHARACTER_SLOTS = 2;
export const PROMPT_MAX = 4000;
export const BATCH_MAX = 200;
export const PRICES_OBSERVED = "Omni 1.2: 11/11/2026 · model cũ: 03/11/2026, Pro";

const OMNI_PRICE: Record<Resolution, Partial<Record<Duration, number>>> = {
  "360p": { 4: 4, 6: 5, 8: 6, 10: 7 },
  "720p": { 4: 7, 6: 10, 8: 12, 10: 15 },
};
const VEO_PRICE: Partial<Record<FlowModelId, number>> = { "veo-3.1-lite": 10, "veo-3.1-fast": 20, "veo-3.1-quality": 100 };
/**
 * Since Flow 12/2026 every extension and every edit runs on Omni 1.2 Flash, whatever made the source (seen live
 * 29/12/2026 on a Veo 3.1 Lite video: extend slider "4 Sec", 12 credits; edit 24 credits; on a 3 s 360p Omni
 * video: extend 4, edit 3). Both follow the Omni 1.2 rate: seconds × (720p ? 3 : 1), an edit paying for the
 * whole source length. Flow shows the price before the press and the app still gates on that live number.
 */
export const EXTEND_MODEL: FlowModelId = "omni-1.2-flash";
/** Legacy only: queued extensions of the old Veo extend (before 12/2026) kept this fixed price. */
export const EXTEND_PRICE = 10;
export const EDIT_MODEL: FlowModelId = "omni-1.2-flash";
/** Legacy only: edits recorded with Omni 1.1 Flash. */
export const EDIT_PRICE_FLOW = 10;
/** Veo clips are fixed at 8 s / 720p, which is what an extension or edit of one is priced on. */
export const VEO_SECONDS = 8;
export const VEO_RESOLUTION: Resolution = "720p";
export const EDIT_PRICE_UPLOAD = 20;
/** Uploaded videos Flow accepts for editing. */
export const EDIT_VIDEO_EXTS = ["mp4", "mov", "avi", "wmv"] as const;
export const EDIT_VIDEO_MAX_BYTES = 1024 * 1024 * 1024;
export const EDIT_VIDEO_MAX_SEC = 60;
export const EDIT_VIDEO_USED_SEC = 30;

/** Asset tokens refer to files staged on this machine (never paths); characters are local character ids. */
export interface JobSpec {
  mode: JobMode;
  prompt: string;
  model: FlowModelId;
  aspect: Aspect;
  count: OutputCount;
  resolution?: Resolution | undefined;
  durationSec?: Duration | undefined;
  startImage?: string | undefined;
  endImage?: string | undefined;
  /** Ingredient images (video) or reference images (image). */
  refImages?: string[] | undefined;
  /** Local characters used as ingredients/references; the app builds them in the profile's Flow first. */
  characters?: string[] | undefined;
  /** Follow-up jobs (extend, edit of a Flow video, upscale): the finished Flow video they work on. */
  source?: UpscaleSource | undefined;
  /** video_upscale: which copy Flow makes (legacy jobs without it are 1080p). */
  upscaleTo?: UpscaleTarget | undefined;
  /** video_edit of a video from this machine: its asset token (rights confirmed when staged). */
  editVideo?: string | undefined;
}

/** A finished Flow video a follow-up job works on (Flow's IDs, not secrets). */
export interface UpscaleSource {
  jobId: string;
  index: number;
  mediaId: string;
  itemId: string;
  projectId: string;
  /** Flow scene of an extended video: extending it again continues that scene. */
  sceneId?: string | undefined;
}
export type OutputSource = UpscaleSource;

export type JobBase = Omit<JobSpec, "prompt">;
/** Prompt stored on character sync jobs (they type nothing into Flow). */
export const SYNC_PROMPT = "Đồng bộ nhân vật";
export const SYNC_MAX_CHARACTERS = 20;
export type SpecField = keyof JobSpec;

export const MODE_LABEL: Record<JobMode, string> = {
  image: "Ảnh từ chữ",
  video_text: "Video từ chữ",
  video_frames: "Video từ ảnh",
  video_ingredients: "Video từ thành phần",
  video_upscale: "Bản nâng chất lượng",
  video_extend: "Kéo dài video",
  video_edit: "Sửa video",
  character_sync: "Đồng bộ nhân vật",
};

/** Modes that only ever start from a finished output (never from a batch). */
export const isFollowUpMode = (mode: JobMode) => mode === "video_upscale" || mode === "video_extend";
/** Specs that work on a Flow video: they run only on the profile that holds it. */
export const isFollowUp = (spec: Pick<JobSpec, "mode" | "source">) => isFollowUpMode(spec.mode) || !!spec.source;

/** Image and character sync jobs cost nothing and have no live video price. */
export const kindOf = (mode: JobMode): FlowKind => (mode === "image" || mode === "character_sync" ? "image" : "video");
export const modelById = (id: string): FlowModel | undefined => FLOW_MODELS.find((m) => m.id === id);
export const modelsFor = (mode: JobMode): FlowModel[] => FLOW_MODELS.filter((m) => m.kind === kindOf(mode));
export const aspectsFor = (mode: JobMode): readonly Aspect[] => (kindOf(mode) === "image" ? IMAGE_ASPECTS : VIDEO_ASPECTS);
export const isOmni = (id: FlowModelId) => id === "omni-1.1-flash" || id === "omni-1.2-flash";
export const durationDefault = (id: FlowModelId): Duration => modelById(id)?.defaultDuration ?? 4;

/** Credits for one output, from the prices the live UI showed. */
export function unitPrice(spec: Pick<JobSpec, "mode" | "model" | "resolution" | "durationSec"> & { source?: UpscaleSource | undefined }): number {
  // Upscaled copies: 0 credit on paid plans (observed 03/11/2026: Veo 1080p, Omni 360p → 720p).
  if (kindOf(spec.mode) === "image") return 0;
  if (spec.mode === "video_upscale") return spec.model === "omni-1.2-flash" ? 5 : 0;
  if (spec.mode === "video_extend" && spec.model !== "omni-1.2-flash") return EXTEND_PRICE;
  if (spec.mode === "video_edit" && !(spec.source && spec.model === "omni-1.2-flash")) return spec.source ? EDIT_PRICE_FLOW : EDIT_PRICE_UPLOAD;
  if (spec.model === "omni-1.2-flash") {
    const d = spec.durationSec ?? durationDefault(spec.model);
    return (Math.min(d, 10) + Math.max(0, d - 10) * 2) * (spec.resolution === "720p" ? 3 : 1);
  }
  if (isOmni(spec.model)) return OMNI_PRICE[spec.resolution ?? "360p"][spec.durationSec ?? 4] ?? Number.NaN;
  return VEO_PRICE[spec.model] ?? 0;
}

export function estimateCredits(spec: Pick<JobSpec, "mode" | "model" | "resolution" | "durationSec" | "count"> & { source?: UpscaleSource | undefined }): number {
  return unitPrice(spec) * spec.count;
}

/** Why Flow would refuse these ingredients for the model, or null when it accepts them (poc-p0.md). */
export function ingredientError(model: FlowModelId, images: number, characters: number): string | null {
  if (images + characters === 0) return null;
  if (model === "veo-3.1-quality") return "Veo 3.1 Quality không dùng Thành phần";
  if (isOmni(model)) return images + characters > OMNI_MAX_INGREDIENTS ? `Tối đa ${OMNI_MAX_INGREDIENTS} thành phần` : null;
  return images + CHARACTER_SLOTS * characters > VEO_INGREDIENT_SLOTS ? `Veo nhận tối đa ${VEO_INGREDIENT_SLOTS} phần (nhân vật tính ${CHARACTER_SLOTS})` : null;
}

const MODES = new Set<JobMode>(["image", "video_text", "video_frames", "video_ingredients", "video_upscale", "video_extend", "video_edit", "character_sync"]);
const TOKEN = /^[0-9a-f]{32}$/;
const isToken = (v: unknown): v is string => typeof v === "string" && TOKEN.test(v);
const LOCAL_ID = /^[A-Za-z0-9_-]{1,64}$/;
const isLocalId = (v: unknown): v is string => typeof v === "string" && LOCAL_ID.test(v);
const FLOW_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isFlowUuid = (v: unknown): v is string => typeof v === "string" && FLOW_ID.test(v);
const isSource = (s: UpscaleSource | undefined): s is UpscaleSource =>
  !!s &&
  typeof s.jobId === "string" &&
  s.jobId.length > 0 &&
  s.jobId.length <= 64 &&
  [s.mediaId, s.itemId, s.projectId].every(isFlowUuid) &&
  (s.sceneId === undefined || isFlowUuid(s.sceneId)) &&
  Number.isInteger(s.index) &&
  s.index >= 0 &&
  s.index < 4;

/** Drops fields that do not apply to the mode/model, fixes what Flow fixes and fills Omni defaults. */
export function normalizeSpec(spec: JobSpec): JobSpec {
  const out: JobSpec = { mode: spec.mode, prompt: spec.prompt.trim(), model: spec.model, aspect: spec.aspect, count: spec.count };
  if (spec.mode === "character_sync") return { ...out, prompt: SYNC_PROMPT, model: "nano-banana-2.1", aspect: "16:9", count: 1, characters: [...new Set(spec.characters ?? [])] };
  if (spec.mode === "video_upscale") {
    if (spec.source) out.source = { ...spec.source };
    out.upscaleTo = spec.upscaleTo ?? "1080p";
    return out;
  }
  if (spec.mode === "video_extend" || spec.mode === "video_edit") {
    out.model = spec.mode === "video_extend" ? EXTEND_MODEL : EDIT_MODEL;
    if (out.model === "omni-1.2-flash") {
      out.durationSec = spec.durationSec ?? 4;
      out.resolution = spec.resolution ?? "360p";
    }
    out.count = 1;
    if (spec.source) out.source = { ...spec.source };
    else if (spec.mode === "video_edit" && spec.editVideo) out.editVideo = spec.editVideo;
    return out;
  }
  if (kindOf(spec.mode) === "video" && isOmni(spec.model)) {
    out.resolution = spec.resolution ?? "360p";
    out.durationSec = spec.durationSec ?? durationDefault(spec.model);
  }
  if (spec.mode === "video_frames") {
    out.startImage = spec.startImage;
    if (spec.endImage) out.endImage = spec.endImage;
  }
  if (spec.mode === "video_ingredients" || spec.mode === "image") {
    const refs = [...(spec.refImages ?? [])];
    const chars = [...new Set(spec.characters ?? [])];
    // Flow treats the Ingredients tab with nothing attached as plain text-to-video.
    if (spec.mode === "video_ingredients" && !refs.length && !chars.length) out.mode = "video_text";
    else {
      if (refs.length || spec.mode === "video_ingredients") out.refImages = refs;
      if (chars.length) out.characters = chars;
    }
  }
  return out;
}

export type SpecValidation = { ok: true; value: JobSpec } | { ok: false; errors: Partial<Record<SpecField, string>> };

export function validateSpec(raw: JobSpec): SpecValidation {
  const errors: Partial<Record<SpecField, string>> = {};
  if (!MODES.has(raw.mode)) return { ok: false, errors: { mode: "Chọn loại cần tạo" } };
  const spec = normalizeSpec({ ...raw, prompt: typeof raw.prompt === "string" ? raw.prompt : "" });
  const model = modelById(spec.model);
  if (spec.mode === "character_sync") {
    const chars = spec.characters ?? [];
    if (!chars.length || chars.length > SYNC_MAX_CHARACTERS) return { ok: false, errors: { characters: `Chọn 1–${SYNC_MAX_CHARACTERS} nhân vật để đồng bộ` } };
    if (!chars.every(isLocalId)) return { ok: false, errors: { characters: "Nhân vật không hợp lệ" } };
    return { ok: true, value: spec };
  }
  if (!spec.prompt) errors.prompt = spec.mode === "video_edit" ? "Mô tả cách sửa video" : "Nhập câu lệnh";
  else if (spec.prompt.length > PROMPT_MAX) errors.prompt = `Câu lệnh tối đa ${PROMPT_MAX} ký tự`;
  if (!model || model.kind !== kindOf(spec.mode)) errors.model = "Chọn model hợp với loại cần tạo";
  if (!aspectsFor(spec.mode).includes(spec.aspect)) errors.aspect = "Tỉ lệ này không có cho loại đã chọn";
  if (![1, 2, 3, 4].includes(spec.count)) errors.count = "Số đầu ra từ 1 đến 4";
  if (model?.resolutions && spec.resolution && !model.resolutions.includes(spec.resolution)) errors.resolution = "Độ phân giải không hợp lệ";
  if (["video_text", "video_frames", "video_ingredients"].includes(spec.mode) && model?.durations && (!Number.isInteger(spec.durationSec) || !model.durations.includes(spec.durationSec as Duration))) errors.durationSec = "Thời lượng không hợp lệ";
  if (spec.model === "omni-1.2-flash" && spec.mode === "video_extend" && (!Number.isInteger(spec.durationSec) || (spec.durationSec ?? 0) < 3 || (spec.durationSec ?? 0) > 10)) errors.durationSec = "Kéo dài Omni 1.2 nhận 3–10 giây";
  if (spec.mode === "video_frames") {
    if (!isToken(spec.startImage)) errors.startImage = "Cần khung đầu";
    if (spec.endImage !== undefined && !isToken(spec.endImage)) errors.endImage = "Ảnh khung cuối không hợp lệ";
  }
  if (spec.mode === "video_upscale") {
    if (spec.upscaleTo === "1080p" && isOmni(spec.model)) errors.model = "Flow chỉ có bản 1080p cho video Veo";
    else if (spec.upscaleTo === "720p" && !isOmni(spec.model)) errors.model = "Flow chỉ có bản 720p cho video Omni 360p";
    else if (spec.upscaleTo !== "1080p" && spec.upscaleTo !== "720p") errors.upscaleTo = "Chọn bản 1080p hoặc 720p";
    if (spec.count !== 1) errors.count = "Mỗi lần tăng một video";
    if (!isSource(spec.source)) errors.source = "Thiếu video gốc trong Flow";
  }
  if (spec.mode === "video_extend" && !isSource(spec.source)) errors.source = "Thiếu video gốc trong Flow";
  if (spec.mode === "video_edit") {
    if (spec.source !== undefined) {
      if (!isSource(spec.source)) errors.source = "Thiếu video gốc trong Flow";
    } else if (!isToken(spec.editVideo)) errors.editVideo = "Chọn video cần sửa";
  }
  if (spec.mode === "video_ingredients" || spec.mode === "image") {
    const refs = spec.refImages ?? [];
    const chars = spec.characters ?? [];
    if (!refs.every(isToken)) errors.refImages = spec.mode === "image" ? "Ảnh tham chiếu không hợp lệ" : "Ảnh thành phần không hợp lệ";
    else if (!chars.every(isLocalId)) errors.characters = "Nhân vật không hợp lệ";
    else if (spec.mode === "image") {
      if (refs.length + chars.length > MAX_REF_IMAGES) errors.refImages = `Tối đa ${MAX_REF_IMAGES} tham chiếu`;
    } else {
      const e = ingredientError(spec.model, refs.length, chars.length);
      if (e) errors.refImages = e;
    }
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: spec };
}

/** Uploaded video for "Sửa video": Flow's limits (format, 1 GB, 60 s; it only uses the first 30 s). */
export function checkEditVideo(file: { name: string; bytes: number; durationMs: number | null }): { ok: true; note: string | null } | { ok: false; error: string } {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (!(EDIT_VIDEO_EXTS as readonly string[]).includes(ext)) return { ok: false, error: `Flow chỉ nhận video ${EDIT_VIDEO_EXTS.map((e) => e.toUpperCase()).join("/")} (tệp này là .${ext || "?"})` };
  if (file.bytes > EDIT_VIDEO_MAX_BYTES) return { ok: false, error: "Video tối đa 1 GB" };
  if (file.durationMs === null) return { ok: false, error: "Không đọc được độ dài video" };
  if (file.durationMs > EDIT_VIDEO_MAX_SEC * 1000) return { ok: false, error: `Video tối đa ${EDIT_VIDEO_MAX_SEC} giây` };
  return { ok: true, note: file.durationMs > EDIT_VIDEO_USED_SEC * 1000 ? `Flow chỉ dùng ${EDIT_VIDEO_USED_SEC} giây đầu` : null };
}

/** One prompt per non-empty line; lines starting with # are notes. */
export function splitPrompts(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

export type Distribute = "spread" | "each";

export interface BatchInput {
  base: JobBase;
  prompts: string[];
  profileIds: string[];
  distribute: Distribute;
}

export interface PlannedJob {
  /** null = not bound: whichever profile of `pool` is free takes it (Muse-style). */
  profileId: string | null;
  pool: string[];
  pinned: boolean;
  spec: JobSpec;
}

export type BatchPlan = { ok: true; jobs: PlannedJob[] } | { ok: false; error: string; field: SpecField | "profiles" | "prompts" };

/**
 * "spread": every prompt becomes one job any picked profile may take when it is free (no fixed split, so a
 * profile that signs out or runs dry does not strand its share); "each": every profile runs every prompt.
 */
export function planBatch(input: BatchInput): BatchPlan {
  const profiles = [...new Set(input.profileIds)];
  if (!profiles.length) return { ok: false, error: "Chọn ít nhất 1 hồ sơ", field: "profiles" };
  if (isFollowUp(input.base)) return { ok: false, error: "Kéo dài, sửa và nâng chất lượng được tạo từ video trong thư viện", field: "mode" };
  if (input.base.mode === "character_sync") return { ok: false, error: "Đồng bộ nhân vật được tạo từ màn Nhân vật", field: "mode" };
  const prompts = input.prompts.map((p) => p.trim()).filter(Boolean);
  if (!prompts.length) return { ok: false, error: "Nhập ít nhất 1 câu lệnh", field: "prompts" };
  const total = input.distribute === "each" ? prompts.length * profiles.length : prompts.length;
  if (total > BATCH_MAX) return { ok: false, error: `Một lần thêm tối đa ${BATCH_MAX} việc (đang là ${total})`, field: "prompts" };
  const specs: JobSpec[] = [];
  for (const prompt of prompts) {
    const v = validateSpec({ ...input.base, prompt });
    if (!v.ok) {
      const [field, error] = Object.entries(v.errors)[0] as [SpecField, string];
      return { ok: false, error: field === "prompt" ? `${error}: "${prompt.slice(0, 40)}"` : error, field };
    }
    specs.push(v.value);
  }
  const jobs: PlannedJob[] = [];
  for (const spec of specs) {
    if (input.distribute === "each") for (const profileId of profiles) jobs.push({ profileId, pool: [profileId], pinned: true, spec });
    else jobs.push({ profileId: null, pool: profiles, pinned: false, spec });
  }
  return { ok: true, jobs };
}

/**
 * "Đồng bộ lên hồ sơ" (AC-CHR-08): one 0-credit job per picked profile, pinned to it, building the characters
 * there. Nothing is generated; the queue's concurrency limit applies as to any job.
 */
export function planSync(characterIds: readonly string[], profileIds: readonly string[]): BatchPlan {
  const profiles = [...new Set(profileIds)];
  if (!profiles.length) return { ok: false, error: "Chọn ít nhất 1 hồ sơ", field: "profiles" };
  const v = validateSpec({ mode: "character_sync", prompt: SYNC_PROMPT, model: "nano-banana-2.1", aspect: "16:9", count: 1, characters: [...new Set(characterIds)] });
  if (!v.ok) return { ok: false, error: Object.values(v.errors)[0] ?? "Chọn nhân vật", field: "characters" };
  return { ok: true, jobs: profiles.map((profileId) => ({ profileId, pool: [profileId], pinned: true, spec: v.value })) };
}

// ───────────────────────── scheduling (adapted from Muse's scheduler, docs/build-1.0) ─────────────────────────

export interface SchedJob {
  id: string;
  profileId: string | null;
  pool: string[];
  pinned: boolean;
  notBefore: number | null;
  estimate: number;
}

export interface SchedProfile {
  id: string;
  /** Last balance Flow reported; null = not read yet. */
  credits: number | null;
  lastActiveAt: number | null;
}

/** Free profiles in the order they should take work: more credits first, then the one idle the longest. */
export function rankProfiles<P extends SchedProfile>(free: readonly P[]): P[] {
  return [...free].sort((a, b) => {
    const ca = a.credits ?? -1;
    const cb = b.credits ?? -1;
    if (ca !== cb) return cb - ca;
    const la = a.lastActiveAt ?? 0;
    const lb = b.lastActiveAt ?? 0;
    if (la !== lb) return la - lb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/**
 * Assigns queued jobs (oldest first) to free profiles, one job per profile at a time (one Flow tab each).
 * A job bound to a profile waits for that profile; an unbound job goes to the best-ranked free profile of its
 * pool that can afford it. Jobs that cannot start yet never block the ones behind them.
 */
export function assignJobs(jobs: readonly SchedJob[], free: readonly SchedProfile[], now: number): { jobId: string; profileId: string }[] {
  const left = new Map(rankProfiles(free).map((p) => [p.id, p]));
  const out: { jobId: string; profileId: string }[] = [];
  for (const j of jobs) {
    if (!left.size) break;
    if (j.notBefore !== null && j.notBefore > now) continue;
    const affordable = (p: SchedProfile) => p.credits === null || p.credits >= j.estimate;
    let chosen: SchedProfile | undefined;
    if (j.profileId) {
      const p = left.get(j.profileId);
      if (p && affordable(p)) chosen = p;
    } else {
      for (const p of left.values()) {
        if (j.pool.includes(p.id) && affordable(p)) {
          chosen = p;
          break;
        }
      }
    }
    if (!chosen) continue;
    left.delete(chosen.id);
    out.push({ jobId: j.id, profileId: chosen.id });
  }
  return out;
}

export type FailureKind =
  /** Google session gone. */
  | "signed_out"
  /** Google flagged unusual activity / challenge. */
  | "unusual"
  /** Flow asks this account's owner to confirm something once (its image-rights question): only a person answers it. */
  | "consent"
  /** Not enough credits / quota. */
  | "quota"
  /** Chrome or proxy could not start. */
  | "chrome"
  /** Flow's UI was not as expected, a wait timed out, a download broke… */
  | "transient"
  /** Flow refused the content (policy). */
  | "content"
  /** Price above the cap or unreadable, daily cap — needs the user. */
  | "price"
  /** Flow reported the generation itself failed. */
  | "generation"
  /** Generate was pressed but Flow's answer never came: it may have been charged. */
  | "uncertain";

export interface FailureDecision {
  job: "requeue" | "fail";
  /** Keep the job on this profile (it reached Flow there) or put it back for any profile of its pool. */
  keepProfile: boolean;
  notBefore: number | null;
  countAttempt: boolean;
  /** Hold the profile until the user releases it. */
  hold: string | null;
  cooldownUntil: number | null;
}

export const MAX_ATTEMPTS = 3;
export const RETRY_DELAYS_MS = [30_000, 120_000] as const;
export const COOLDOWN_MS = 120_000;
export const QUOTA_COOLDOWN_MS = 60 * 60_000;
export const STREAK_WINDOW_MS = 15 * 60_000;

/**
 * What a failure means for the job and its profile (Muse's policy, adapted):
 * before Flow accepted a job it can move to another profile; after, it is only ever resumed on the same
 * profile and never generated again automatically. Three profile failures within 15 minutes hold the profile.
 */
/**
 * Flow's "Quyền sử dụng hình ảnh này" question on an account's image upload (seen live 04/11/2026). The app answers
 * Flow's rights question on images itself when the setting "agreeImageRights" is on (default, build 2.4 AC-FIX-10);
 * with it off the profile waits for a person and the job moves on unless it is pinned (build 2.0 AC-OPT-09).
 */
export const IMAGE_RIGHTS_HOLD = "Flow hỏi xác nhận quyền dùng ảnh trên hồ sơ này — anh mở Chrome của hồ sơ, tự bấm đồng ý nếu anh có quyền rồi bấm Cho chạy tiếp, hoặc bật “Tự đồng ý quyền dùng ảnh” trong Cài đặt";

/**
 * Which button of Flow's two-button rights question agrees, in any language: the one Flow styles as the main
 * action when exactly one is, else the last one (Flow puts the confirming action last; Cancel first).
 */
export function agreeButtonIndex(buttons: readonly { primary?: boolean; disabled?: boolean }[]): number | null {
  if (buttons.length !== 2) return null;
  const main = buttons.map((b, i) => (b.primary ? i : -1)).filter((i) => i >= 0);
  const pick = main.length === 1 ? main[0]! : 1;
  return buttons[pick]!.disabled ? null : pick;
}

export function decideFailure(input: { kind: FailureKind; submitted: boolean; pinned: boolean; attempts: number; recentProfileFailures: readonly number[]; now: number }): FailureDecision {
  const { kind, submitted, now } = input;
  const nextDelay = RETRY_DELAYS_MS[Math.min(input.attempts, RETRY_DELAYS_MS.length - 1)]!;
  const streak = input.recentProfileFailures.filter((t) => now - t < STREAK_WINDOW_MS).length + 1;
  const base: FailureDecision = { job: "requeue", keepProfile: submitted || input.pinned, notBefore: null, countAttempt: false, hold: null, cooldownUntil: null };
  switch (kind) {
    case "signed_out":
      return { ...base, hold: "Google đã đăng xuất — đăng nhập lại rồi bấm Cho chạy tiếp" };
    case "unusual":
      return { ...base, hold: "Google báo hoạt động bất thường — mở Flow kiểm tra rồi bấm Cho chạy tiếp" };
    case "consent":
      return { ...base, hold: IMAGE_RIGHTS_HOLD };
    case "quota":
      return submitted ? { ...base, job: "fail" } : { ...base, cooldownUntil: now + QUOTA_COOLDOWN_MS };
    case "content":
    case "price":
    case "generation":
      return { ...base, job: "fail" };
    case "uncertain":
      return { ...base, job: "fail", cooldownUntil: now + COOLDOWN_MS };
    case "chrome":
    case "transient": {
      const hold = streak >= MAX_ATTEMPTS ? "Lỗi 3 lần trong 15 phút — em tạm dừng hồ sơ, anh xem Chrome rồi bấm Cho chạy tiếp" : null;
      const out = input.attempts + 1 >= MAX_ATTEMPTS;
      return { ...base, job: out ? "fail" : "requeue", notBefore: out ? null : now + nextDelay, countAttempt: true, hold, cooldownUntil: hold ? null : now + COOLDOWN_MS };
    }
  }
}

// ───────────────────────── credits ─────────────────────────

export type GateResult = { ok: true; price: number } | { ok: false; code: "over_cap" | "price_unknown" | "daily_cap"; message: string };

/**
 * Before pressing generate: the price Flow shows must be readable (except free images) and within the per-job cap.
 * Fail closed — an unknown price for a video never runs.
 */
export function priceGate(input: { live: number | null; estimate: number; cap: number; kind: FlowKind; fixed?: { price: number; label: string } | undefined }): GateResult {
  // Flow shows no price for some actions (extend): the observed fixed price must fit the cap instead.
  if (input.live === null && input.fixed) {
    if (input.fixed.price > input.cap) return { ok: false, code: "over_cap", message: `${input.fixed.label} cần ${input.fixed.price} credit, vượt trần ${input.cap}` };
    return { ok: true, price: input.fixed.price };
  }
  if (input.live === null) {
    if (input.kind === "image" && input.estimate === 0) return { ok: true, price: 0 };
    return { ok: false, code: "price_unknown", message: "Không đọc được giá Flow báo trước khi tạo — em chưa bấm để không tốn credit ngoài ý muốn" };
  }
  if (input.live > input.cap) return { ok: false, code: "over_cap", message: `Flow báo ${input.live} credit, vượt trần ${input.cap} credit mỗi việc (đổi trong Cài đặt)` };
  return { ok: true, price: input.live };
}

/**
 * The note a finished job keeps when Flow's numbers differ from the app's: the price Flow showed vs the estimate
 * (AC-OPT-07) and the balance drop Flow reported vs what the job recorded (AC-CRD-02). Only a note — the app
 * takes no action on it. A rising balance (Flow's daily grant) is not a mismatch.
 */
export function doneNote(x: { estimate: number; charged: number | null; creditsBefore: number | null; creditsAfter: number | null }): string | null {
  if (x.charged === null) return null;
  const parts: string[] = [];
  if (x.charged !== x.estimate) parts.push(`Flow báo ${x.charged} (ước tính ${x.estimate})`);
  if (x.creditsBefore !== null && x.creditsAfter !== null) {
    const drop = x.creditsBefore - x.creditsAfter;
    if (drop >= 0 && drop !== x.charged) parts.push(`Flow trừ ${drop}, đã ghi ${x.charged}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

/**
 * A multi-take job where Flow made only some takes (AC-DHT-21): the made ones are saved and the job is done with
 * this note. Flow returned the credits of the take it dropped in every live case (04/11/2026); the balance it shows
 * later is the source of truth, so the note names the takes, not a refund.
 */
export function lostTakesNote(made: number, total: number): string {
  return `Flow chỉ tạo được ${made}/${total} bản — bản còn lại Flow không tạo được (thường được Flow hoàn credit)`;
}


/** Per-profile daily cap (0 = no daily cap). */
export function dailyGate(input: { spent: number; price: number; cap: number }): GateResult {
  if (input.cap > 0 && input.spent + input.price > input.cap) {
    return { ok: false, code: "daily_cap", message: `Hồ sơ đã dùng ${input.spent}/${input.cap} credit hôm nay — việc này cần ${input.price}` };
  }
  return { ok: true, price: input.price };
}

/** Credits Flow showed are trusted for scheduling this long; older readings count as unknown (plans renew). */
export const CREDITS_FRESH_MS = 6 * 60 * 60_000;

/** Flow credits usable for scheduling: null when never read or stale, so the profile still gets work and re-reads them. */
export function usableCredits(flow: { credits: number | null; creditsAt: number | null }, now: number): number | null {
  if (flow.credits === null || flow.creditsAt === null) return null;
  return now - flow.creditsAt <= CREDITS_FRESH_MS ? flow.credits : null;
}

export function localDayStart(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Credits a profile spent today (local day), counting every job that reached Flow. */
export function spentToday(jobs: readonly { profileId: string; charged: number | null; submittedAt: number | null }[], profileId: string, now: number): number {
  const start = localDayStart(now);
  let sum = 0;
  for (const j of jobs) if (j.profileId === profileId && j.submittedAt !== null && j.submittedAt >= start) sum += j.charged ?? 0;
  return sum;
}

// ───────────────────────── job states ─────────────────────────

export type JobStatus = "queued" | "running" | "done" | "failed" | "cancelled";
/** `images` is the build-1.0 name of `assets`, kept so older rows still read. */
export type JobStage = "waiting" | "opening" | "project" | "settings" | "assets" | "images" | "prompt" | "price" | "submitting" | "generating" | "downloading";

export const STAGE_LABEL: Record<JobStage, string> = {
  waiting: "Đang chờ",
  opening: "Mở Flow",
  project: "Mở dự án",
  settings: "Chọn thiết lập",
  assets: "Chuẩn bị tài nguyên",
  images: "Gắn ảnh",
  prompt: "Nhập câu lệnh",
  price: "Kiểm giá",
  submitting: "Gửi lệnh tạo",
  generating: "Flow đang tạo",
  downloading: "Tải về máy",
};

export const isActiveJob = (s: JobStatus) => s === "queued" || s === "running";
export const canCancelJob = (s: JobStatus) => s === "queued" || s === "running";
export const canRetryJob = (s: JobStatus) => s === "failed" || s === "cancelled";
export const canRemoveJob = (s: JobStatus) => s !== "running";

/** What Flow returned for a submitted job (IDs are Flow's, not secrets). */
export interface FlowRefs {
  projectId: string;
  outputs: { mediaId: string; itemId: string | null }[];
  /** Extend jobs: the Flow scene the new clip went into (the saved file is that whole scene). */
  sceneId?: string | null | undefined;
}

/** Where a result lives in Flow (AC-PRJ-06): an extended video's scene, else the item's edit view, else its project. */
export function flowItemUrl(flow: FlowRefs, index: number): string {
  const base = `https://flow.google.com/project/${flow.projectId}`;
  if (flow.sceneId) return `${base}/scene/${flow.sceneId}`;
  const item = flow.outputs[index]?.itemId;
  return item ? `${base}/edit/${item}` : base;
}

/**
 * Which upscaled copy Flow offers for videos made by this spec: Veo 1080p, Omni 360p → 720p. An extended video
 * is a Flow scene, which Flow exports as one file without the size menu (observed 03/11/2026), so it has none.
 */
export function upscaleTargetFor(spec: Pick<JobSpec, "mode" | "model" | "resolution">): UpscaleTarget | null {
  if (kindOf(spec.mode) !== "video" || spec.mode === "video_upscale" || spec.mode === "video_edit" || spec.mode === "video_extend") return null;
  if (isOmni(spec.model)) return (spec.resolution ?? "360p") === "360p" ? "720p" : null;
  return "1080p";
}

type OutputJob = { id: string; status: JobStatus; spec: JobSpec; flow: FlowRefs | null };
type OutputRef = { index: number; kind: FlowKind };

/** The Flow video an output came from, so a follow-up job can open it again. */
function sourceOf(job: OutputJob, output: OutputRef): { ok: true; source: UpscaleSource } | { ok: false; error: string } {
  if (job.status !== "done") return { ok: false, error: "Video chưa tạo xong" };
  const ref = job.flow?.outputs[output.index];
  if (!job.flow || !ref?.itemId) return { ok: false, error: "Thiếu mã video trong Flow — không mở lại được" };
  const scene = job.spec.mode === "video_extend" && job.flow.sceneId ? { sceneId: job.flow.sceneId } : {};
  return { ok: true, source: { jobId: job.id, index: output.index, mediaId: ref.mediaId, itemId: ref.itemId, projectId: job.flow.projectId, ...scene } };
}

const firstError = (v: SpecValidation, fallback: string) => (v.ok ? fallback : (Object.values(v.errors)[0] ?? fallback));

/** Why an output cannot get an upscaled copy, or the job spec that makes one (pinned to the profile that made it). */
export function planUpscale(job: OutputJob, output: OutputRef): { ok: true; spec: JobSpec } | { ok: false; error: string } {
  if (job.spec.mode === "video_upscale") return { ok: false, error: `Đây đã là bản ${job.spec.upscaleTo ?? "1080p"}` };
  if (kindOf(job.spec.mode) !== "video" || output.kind !== "video") return { ok: false, error: "Chỉ video mới có bản nâng chất lượng" };
  const to = upscaleTargetFor(job.spec);
  if (!to) return { ok: false, error: isOmni(job.spec.model) ? "Video Omni 720p đã là chất lượng cao nhất Flow có" : "Flow không có bản nâng cho video này" };
  const src = sourceOf(job, output);
  if (!src.ok) return src;
  const spec: JobSpec = { mode: "video_upscale", prompt: job.spec.prompt, model: job.spec.model, aspect: job.spec.aspect, count: 1, upscaleTo: to, source: src.source };
  const v = validateSpec(spec);
  return v.ok ? { ok: true, spec: v.value } : { ok: false, error: firstError(v, "Không tạo được bản nâng chất lượng") };
}

/** What Flow prices a follow-up on: the source clip's own length and resolution (Veo is fixed). */
export function sourceShape(spec: Pick<JobSpec, "model" | "durationSec" | "resolution">): { durationSec: Duration; resolution: Resolution } {
  if (isOmni(spec.model)) return { durationSec: spec.durationSec ?? durationDefault(spec.model), resolution: spec.resolution ?? "360p" };
  return { durationSec: VEO_SECONDS, resolution: VEO_RESOLUTION };
}

/**
 * What Flow handed back for an extension: the whole extended video (seen live 29/12/2026: 8 s Veo + 4 s → a
 * 12 s file; 3 s Omni + 4 s → 7 s) or only the added clip (11/2026). Decided by which length it is closer to,
 * so the original is never joined in front of a file that already starts with it.
 */
export function extensionIsWhole(clipSec: number, sourceSec: number, addedSec: number): boolean {
  return Math.abs(clipSec - (sourceSec + addedSec)) < Math.abs(clipSec - addedSec);
}

/** Extend a finished video: Flow adds an Omni 1.2 Flash clip (4 s by default) at the source's resolution. */
export function planExtend(job: OutputJob, output: OutputRef, prompt: string): { ok: true; spec: JobSpec } | { ok: false; error: string } {
  if (!followUpsFor(job, output).extend) return { ok: false, error: "Flow chỉ kéo dài được video Veo đã tạo xong" };
  const src = sourceOf(job, output);
  if (!src.ok) return src;
  const v = validateSpec({ mode: "video_extend", prompt, model: EXTEND_MODEL, aspect: job.spec.aspect, count: 1, source: src.source, durationSec: 4, resolution: sourceShape(job.spec).resolution });
  return v.ok ? { ok: true, spec: v.value } : { ok: false, error: firstError(v, "Không kéo dài được video này") };
}

/** Edit a finished Flow video with a prompt (Flow edits with Omni 1.2 Flash and charges the source's length). */
export function planEdit(job: OutputJob, output: OutputRef, prompt: string): { ok: true; spec: JobSpec } | { ok: false; error: string } {
  if (!followUpsFor(job, output).edit) return { ok: false, error: "Chỉ sửa được video Flow đã tạo xong" };
  const src = sourceOf(job, output);
  if (!src.ok) return src;
  const v = validateSpec({ mode: "video_edit", prompt, model: EDIT_MODEL, aspect: job.spec.aspect, count: 1, source: src.source, ...sourceShape(job.spec) });
  return v.ok ? { ok: true, spec: v.value } : { ok: false, error: firstError(v, "Không sửa được video này") };
}

export interface FollowUps {
  extend: boolean;
  edit: boolean;
  upscale: UpscaleTarget | null;
}

/** The follow-up actions Flow offers on one output (the app re-checks Flow's IDs when asked). */
export function followUpsFor(job: Pick<OutputJob, "status" | "spec" | "flow">, output: OutputRef): FollowUps {
  const none: FollowUps = { extend: false, edit: false, upscale: null };
  if (job.status !== "done" || output.kind !== "video" || kindOf(job.spec.mode) !== "video") return none;
  if (job.spec.mode === "video_upscale" || !job.flow?.outputs[output.index]?.itemId) return none;
  // An extended video is a new version inside the source's Flow item: no further follow-up is qualified on it.
  if (job.spec.mode === "video_extend") return none;
  const veo = job.spec.mode !== "video_edit" && (!isOmni(job.spec.model) || job.spec.model === "omni-1.2-flash");
  return { extend: veo, edit: true, upscale: upscaleTargetFor(job.spec) };
}

/** Whether to offer an upscaled copy for an output (the app re-checks Flow's IDs when asked). */
export const offersUpscale = (job: { status: JobStatus; spec: Pick<JobSpec, "mode" | "model" | "resolution"> }, kind: FlowKind) =>
  job.status === "done" && kind === "video" && upscaleTargetFor(job.spec) !== null;

/** The live (not cancelled) upscale request for one output of a job, newest first in `jobs` order. */
export function findUpscale<J extends { status: JobStatus; spec: Pick<JobSpec, "mode" | "source"> }>(jobs: readonly J[], jobId: string, index: number): J | null {
  return jobs.find((j) => j.spec.mode === "video_upscale" && j.spec.source?.jobId === jobId && j.spec.source.index === index && j.status !== "cancelled") ?? null;
}

/** Flow's media id of an upscaled copy: `<id>_upsampled` (Veo 1080p) or `<id>_720p_upsampled` (Omni 720p). */
export const upscaledMediaId = (mediaId: string, to: UpscaleTarget = "1080p") => (to === "720p" ? `${mediaId}_720p_upsampled` : `${mediaId}_upsampled`);

/** What kind of copy a job's outputs are. */
export function variantOf(spec: Pick<JobSpec, "mode" | "upscaleTo">): OutputVariant {
  if (spec.mode === "video_upscale") return spec.upscaleTo ?? "1080p";
  if (spec.mode === "video_extend") return "extended";
  if (spec.mode === "video_edit") return "edited";
  return "original";
}

export const VARIANT_SUFFIX: Record<OutputVariant, string> = { original: "", "1080p": "-1080p", "720p": "-720p", extended: "-ext", edited: "-edit" };

/**
 * Retrying must never pay twice without asking: when Flow returned media for the job and some are not saved yet,
 * a retry only finishes waiting/downloading (0 credit). When every output is already saved, a retry is a brand-new
 * paid generation, so it needs the user's confirmation ("confirm"), like a job whose submit outcome is unknown ("blocked").
 */
export function retryMode(job: { flow: FlowRefs | null; outputsSaved: number; submitUncertain: boolean }): "resume" | "regenerate" | "confirm" | "blocked" {
  if (job.flow && job.flow.outputs.length > 0) return job.outputsSaved >= job.flow.outputs.length ? "confirm" : "resume";
  if (job.submitUncertain) return "blocked";
  return "regenerate";
}

// ───────────────────────── files ─────────────────────────

export function slugify(text: string, max = 40): string {
  const s = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const cut = s.slice(0, max).replace(/-+$/g, "");
  return cut || "flow";
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `20261103-1052_steaming-coffee-cup_ab12cd34-1.mp4` (local time; safe on Windows). */
export function outputFileName(o: { createdAt: number; prompt: string; jobId: string; index: number; ext: string; suffix?: string }): string {
  const d = new Date(o.createdAt);
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `${stamp}_${slugify(o.prompt)}_${o.jobId.replace(/-/g, "").slice(0, 8)}-${o.index + 1}${o.suffix ?? ""}.${o.ext}`;
}

export interface SniffedMedia {
  kind: FlowKind;
  ext: "jpg" | "png" | "webp" | "mp4";
  mime: string;
}

/** Recognises the formats Flow returns from the first bytes; anything else is rejected. */
export function sniffMedia(head: Uint8Array): SniffedMedia | null {
  const b = (i: number) => head[i] ?? -1;
  const ascii = (from: number, len: number) => String.fromCharCode(...Array.from(head.subarray(from, from + len)));
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return { kind: "image", ext: "jpg", mime: "image/jpeg" };
  if (b(0) === 0x89 && ascii(1, 3) === "PNG") return { kind: "image", ext: "png", mime: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return { kind: "image", ext: "webp", mime: "image/webp" };
  if (head.length >= 12 && ascii(4, 4) === "ftyp") return { kind: "video", ext: "mp4", mime: "video/mp4" };
  return null;
}

export const IMAGE_UPLOAD_MAX_BYTES = 20 * 1024 * 1024;
