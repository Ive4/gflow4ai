/**
 * The operations behind both REST and MCP (one implementation, two transports). Every operation runs as a
 * caller (an API key): it only sees jobs, outputs and references that key created (other keys' and the UI's
 * give 404), and every generation goes through the same queue as the Studio box (spec §5.8).
 */
import { createHash } from "node:crypto";
import fsSync from "node:fs";
import path from "node:path";
import type { ApiScope, CharacterView, JobView } from "../../../../src/studio/api";
import { canonicalJson, capAdmission, decodeCursor, encodeCursor, API_LIST_DEFAULT, API_LIST_MAX } from "../../../../src/studio/domain/apiRules";
import { VOICES, voiceById } from "../../../../src/studio/domain/character";
import {
  FLOW_MODELS,
  IMAGE_ASPECTS,
  MAX_REF_IMAGES,
  OMNI_MAX_INGREDIENTS,
  PRICES_OBSERVED,
  VEO_INGREDIENT_SLOTS,
  VIDEO_ASPECTS,
  estimateCredits,
  followUpsFor,
  planEdit,
  planExtend,
  planUpscale,
  localDayStart,
  type JobBase,
  type JobSpec,
} from "../../../../src/studio/domain/flow";
import type { StudioService } from "../service";
import type { JobRecord, Store } from "../store";
import { ApiProblem, invalid, notFound, redact } from "./problem";
import type { JobBody } from "./schemas";

export interface Caller {
  keyId: string;
  owner: string;
  name: string;
  scopes: ApiScope[];
  dailyCap: number;
  transport: "rest" | "mcp";
  /** Came in over the remote address (AC-RMT-07/08). */
  remote?: boolean | undefined;
  /** Set when the caller is an OAuth-connected app acting as its key (AC-OAU-06). */
  grantId?: string | undefined;
}

export interface OpsHost {
  store: Store;
  service: StudioService;
  now(): number;
  version: string;
  /** Resolves when anything in the app changed, or after `ms`, or when `signal` aborts. */
  nextChange(ms: number, signal: AbortSignal): Promise<void>;
}

/** A job as API callers see it: no profile names/emails, proxies, cookies, Flow ids or file paths (AC-API-13). */
export interface ApiJob {
  id: string;
  status: JobView["status"];
  stage: JobView["stage"];
  mode: JobSpec["mode"];
  model: JobSpec["model"];
  prompt: string;
  aspect: JobSpec["aspect"];
  count: number;
  resolution: string | null;
  durationSec: number | null;
  startImage: string | null;
  endImage: string | null;
  references: string[];
  characters: string[];
  editVideo: string | null;
  /** Library item an extend/edit/upscale was made from. */
  sourceOutputId: string | null;
  estimate: number;
  price: number | null;
  charged: number | null;
  waitingReason: string | null;
  note: string | null;
  error: { code: string; message: string } | null;
  /** The app closed while pressing "generate": check the queue in the app before anything else. */
  uncertain: boolean;
  createdAt: string;
  startedAt: string | null;
  submittedAt: string | null;
  finishedAt: string | null;
  expectedOutputs: number;
  outputs: ApiOutput[];
}

export interface ApiOutput {
  id: string;
  index: number;
  kind: "image" | "video";
  variant: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  bytes: number;
  contentUrl: string;
  actions: { extend: boolean; edit: boolean; upscale: string | null };
}

const iso = (t: number | null) => (t === null ? null : new Date(t).toISOString());
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TERMINAL = new Set(["done", "failed", "cancelled"]);

export function toApiJob(v: JobView, waiting: string | undefined): ApiJob {
  const s = v.spec;
  return {
    id: v.id,
    status: v.status,
    stage: v.stage,
    mode: s.mode,
    model: s.model,
    prompt: s.prompt,
    aspect: s.aspect,
    count: s.count,
    resolution: s.resolution ?? null,
    durationSec: s.durationSec ?? null,
    startImage: s.startImage ?? null,
    endImage: s.endImage ?? null,
    references: s.refImages ?? [],
    characters: s.characters ?? [],
    editVideo: s.editVideo ?? null,
    sourceOutputId: v.parentOutputId ?? null,
    estimate: v.estimate,
    price: v.price,
    charged: v.charged,
    waitingReason: v.status === "queued" && (waiting ?? v.note) ? redact((waiting ?? v.note)!) : null,
    note: v.status !== "queued" && v.note ? redact(v.note) : null,
    error: v.error ? { code: v.errorCode ?? "failed", message: redact(v.error) } : null,
    uncertain: v.uncertain,
    createdAt: iso(v.createdAt)!,
    startedAt: iso(v.startedAt),
    submittedAt: iso(v.submittedAt),
    finishedAt: iso(v.finishedAt),
    expectedOutputs: v.expected,
    outputs: v.outputs.map((o) => ({
      id: o.id,
      index: o.index,
      kind: o.kind,
      variant: o.variant ?? "original",
      width: o.width ?? null,
      height: o.height ?? null,
      durationMs: o.durationMs ?? null,
      bytes: o.bytes,
      contentUrl: `/v1/outputs/${o.id}/content`,
      actions: { extend: !!o.followUps?.extend, edit: !!o.followUps?.edit, upscale: o.followUps?.upscale ?? null },
    })),
  };
}

export interface Created<T> {
  value: T;
  /** false = the same request was sent before: the earlier job is returned, nothing new was queued. */
  created: boolean;
}

const MIME_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/x-msvideo": "avi", "video/x-ms-wmv": "wmv" };
export const VIDEO_MIMES = Object.keys(MIME_EXT);
export const IMAGE_MIMES = ["image/png", "image/jpeg", "image/webp"];

export class ApiOps {
  constructor(private readonly h: OpsHost) {}

  // ——— reading ———

  status() {
    return { ...this.h.service.apiStatus(), version: this.h.version };
  }

  models() {
    return {
      observed: PRICES_OBSERVED,
      note: "Giá là số Flow hiện lúc đo; trước khi bấm tạo app đọc lại giá Flow và dừng nếu vượt trần mỗi việc người dùng đặt.",
      models: FLOW_MODELS.map((m) => {
        const video = m.kind === "video";
        const quality = m.id === "veo-3.1-quality";
        const omni = !!m.resolutions;
        return {
          id: m.id,
          label: m.label,
          kind: m.kind,
          description: m.blurb,
          modes: video ? ["video_text", "video_frames", ...(quality ? [] : ["video_ingredients"]), ...(m.id === "omni-1.1-flash" ? ["video_edit"] : [])] : ["image"],
          aspects: video ? VIDEO_ASPECTS : IMAGE_ASPECTS,
          resolutions: m.resolutions ?? (video ? ["720p"] : null),
          durationsSec: m.durations ?? (video ? [8] : null),
          maxReferences: video ? (quality ? 0 : omni ? OMNI_MAX_INGREDIENTS : VEO_INGREDIENT_SLOTS) : MAX_REF_IMAGES,
          referenceRule: video && !quality && !omni ? "số ảnh + 2 × số nhân vật ≤ 3" : null,
          counts: [1, 2, 3, 4],
          creditsPerOutput: video
            ? omni
              ? Object.fromEntries((m.resolutions ?? []).map((r) => [r, Object.fromEntries((m.durations ?? []).map((d) => [String(d), estimateCredits({ mode: "video_text", model: m.id, resolution: r, durationSec: d, count: 1 })]))]))
              : estimateCredits({ mode: "video_text", model: m.id, count: 1 })
            : 0,
          extend: video && m.id !== "omni-1.1-flash",
          edit: video,
          upscale: video ? (omni ? "720p (từ 360p)" : "1080p") : null,
        };
      }),
      followUps: {
        extend: { models: "Veo, Omni 1.2 (Flow nối bằng Omni 1.2 Flash)", seconds: 4, creditsPerSecond: { "360p": 1, "720p": 3 } },
        edit: { models: "mọi video Flow (Flow sửa bằng Omni 1.2 Flash)", creditsPerSourceSecond: { "360p": 1, "720p": 3 } },
        upscale: { credits: 0, omni12Credits: 5 },
      },
    };
  }

  voices() {
    return { voices: VOICES.map((v) => ({ id: v.id, gender: v.gender, description: v.en, moTa: v.vi })) };
  }

  characters() {
    return { characters: this.h.service.characterList().map((c) => this.toCharacter(c)) };
  }

  private toCharacter(c: CharacterView) {
    return {
      id: c.id,
      name: c.name,
      personality: c.personality,
      voice: c.voice.kind === "preset" ? { ...c.voice, description: voiceById(c.voice.preset)?.en ?? null } : c.voice,
      readyOnProfiles: Object.values(c.bindings).filter((b) => b === "ready").length,
      createdAt: iso(c.createdAt),
      updatedAt: iso(c.updatedAt),
    };
  }

  private ownedJob(caller: Caller, id: string): JobRecord {
    const j = UUID.test(id) ? this.h.store.getJob(id) : null;
    if (!j || j.owner !== caller.owner) throw notFound("Không có việc này (hoặc việc không do khoá này tạo)");
    return j;
  }

  private view(id: string): ApiJob {
    const v = this.h.service.jobView(id);
    if (!v) throw notFound();
    return toApiJob(v, this.h.service.queue.view().waiting?.[id]);
  }

  getJob(caller: Caller, id: string): ApiJob {
    this.ownedJob(caller, id);
    return this.view(id);
  }

  listJobs(caller: Caller, limitRaw: unknown, cursorRaw: unknown) {
    const n = typeof limitRaw === "string" && limitRaw ? Number(limitRaw) : typeof limitRaw === "number" ? limitRaw : API_LIST_DEFAULT;
    if (!Number.isInteger(n) || n < 1 || n > API_LIST_MAX) throw invalid(`limit từ 1 đến ${API_LIST_MAX}`, { limit: `1–${API_LIST_MAX}` });
    let before: { createdAt: number; id: string } | undefined;
    if (typeof cursorRaw === "string" && cursorRaw) {
      const c = decodeCursor(cursorRaw);
      if (!c) throw invalid("cursor không hợp lệ", { cursor: "Dùng nextCursor của lần gọi trước" });
      before = c;
    }
    const rows = this.h.store.jobsOfOwner(caller.owner, n + 1, before);
    const page = rows.slice(0, n);
    const waiting = this.h.service.queue.view().waiting ?? {};
    const views = new Map(this.h.service.jobViewsFor(page).map((v) => [v.id, v]));
    const last = page[page.length - 1];
    return {
      jobs: page.map((r) => toApiJob(views.get(r.id)!, waiting[r.id])),
      nextCursor: rows.length > n && last ? encodeCursor(last.createdAt, last.id) : null,
    };
  }

  /**
   * Long-poll (AC-API-08, AC-MCP-03): returns at once when the job is finished, otherwise when its status
   * changes or after `seconds` (already capped at 50), with the state at that moment.
   */
  async waitJob(caller: Caller, id: string, seconds: number, signal: AbortSignal): Promise<{ job: ApiJob; result: "final" | "changed" | "timeout" }> {
    const start = this.ownedJob(caller, id);
    if (TERMINAL.has(start.status)) return { job: this.view(id), result: "final" };
    const until = this.h.now() + seconds * 1000;
    while (!signal.aborted) {
      const left = until - this.h.now();
      if (left <= 0) break;
      await this.h.nextChange(left, signal);
      const cur = this.h.store.getJob(id);
      if (!cur) throw notFound();
      if (cur.status !== start.status) return { job: this.view(id), result: TERMINAL.has(cur.status) ? "final" : "changed" };
    }
    return { job: this.view(id), result: "timeout" };
  }

  outputFile(caller: Caller, id: string): { file: string; mime: string; bytes: number; name: string } {
    const out = UUID.test(id) ? this.h.store.getOutput(id) : null;
    const job = out ? this.h.store.getJob(out.jobId) : null;
    if (!out || !job || job.owner !== caller.owner || out.deletedAt != null) throw notFound("Không có kết quả này (hoặc không do khoá này tạo)");
    let st: fsSync.Stats | null = null;
    try {
      st = fsSync.statSync(out.file);
    } catch {
      st = null;
    }
    if (!st?.isFile()) throw new ApiProblem(410, "file_missing", "Tệp không còn trên máy", "Tệp đã bị xoá khỏi máy; người dùng có thể tải lại từ Flow trong app.");
    return { file: out.file, mime: out.mime || "application/octet-stream", bytes: st.size, name: path.basename(out.file) };
  }

  // ——— writing ———

  private hash(kind: string, body: unknown) {
    return createHash("sha256").update(canonicalJson({ kind, body })).digest("hex");
  }

  /** Same key + same content → the earlier job (200); same key, other content → 409 (AC-API-06, AC-MCP-02). */
  private replay(caller: Caller, idem: string, hash: string): ApiJob | null {
    const prior = this.h.store.jobsByIdempotency(caller.owner, idem);
    if (!prior.length) return null;
    if (prior[0]!.requestHash !== hash) throw new ApiProblem(409, "idempotency_conflict", "Khoá chống trùng đã dùng cho nội dung khác", "Idempotency-Key/request_id này đã gửi một yêu cầu khác; dùng giá trị mới cho việc mới.");
    return this.view(prior[0]!.id);
  }

  private admit(caller: Caller, estimate: number) {
    if (caller.dailyCap <= 0) return;
    const c = this.h.store.ownerCommittedSince(caller.owner, localDayStart(this.h.now()));
    const over = capAdmission(caller.dailyCap, c.submitted + c.queued + c.running, estimate);
    if (over) throw new ApiProblem(429, "daily_cap", "Khoá đã chạm trần credit hôm nay", `Khoá “${caller.name}” đã dùng/giữ ${over.spent}/${over.cap} credit hôm nay; việc này cần ${over.need}.`);
  }

  private mustOwnRef(caller: Caller, token: string | undefined, field: string, errors: Record<string, string>) {
    if (token && !this.h.store.assetOwnedBy(token, caller.owner)) errors[field] = "ref không tồn tại hoặc không do khoá này tải lên";
  }

  createJob(caller: Caller, body: JobBody, idem: string): Created<ApiJob> {
    const hash = this.hash("job", body);
    const prior = this.replay(caller, idem, hash);
    if (prior) return { value: prior, created: false };
    const errors: Record<string, string> = {};
    this.mustOwnRef(caller, body.startImage, "startImage", errors);
    this.mustOwnRef(caller, body.endImage, "endImage", errors);
    this.mustOwnRef(caller, body.editVideo, "editVideo", errors);
    (body.references ?? []).forEach((r, i) => this.mustOwnRef(caller, r, `references.${i}`, errors));
    if (Object.keys(errors).length) throw invalid("Có ref không dùng được", errors);
    const base: JobBase = {
      mode: body.mode,
      model: body.model as JobBase["model"],
      aspect: body.aspect,
      count: body.count,
      ...(body.resolution ? { resolution: body.resolution } : {}),
      ...(body.durationSec !== undefined ? { durationSec: body.durationSec as JobSpec["durationSec"] } : {}),
      ...(body.startImage ? { startImage: body.startImage } : {}),
      ...(body.endImage ? { endImage: body.endImage } : {}),
      ...(body.references?.length ? { refImages: body.references } : {}),
      ...(body.characters?.length ? { characters: body.characters } : {}),
      ...(body.editVideo ? { editVideo: body.editVideo } : {}),
    };
    const profileIds = this.h.store.list().map((p) => p.id);
    if (!profileIds.length) throw new ApiProblem(409, "no_profiles", "Chưa có hồ sơ nào", "Người dùng cần thêm và đăng nhập ít nhất một hồ sơ Flow trong app.");
    this.admit(caller, estimateCredits(base));
    // Synchronous from the replay check to the insert: two identical requests cannot both queue a job.
    const v = this.h.service.queueJobsNow({ base, prompts: [body.prompt], profileIds, distribute: "spread" }, { owner: caller.owner, idempotencyKey: idem, requestHash: hash, origin: caller.transport === "mcp" ? "mcp" : "api" });
    return { value: this.view(v[0]!.id), created: true };
  }

  followUp(caller: Caller, outputId: string, kind: "extend" | "edit" | "upscale", prompt: string | undefined, idem: string): Created<ApiJob> {
    const out = UUID.test(outputId) ? this.h.store.getOutput(outputId) : null;
    const job = out ? this.h.store.getJob(out.jobId) : null;
    if (!out || !job || job.owner !== caller.owner || out.deletedAt != null) throw notFound("Không có kết quả này (hoặc không do khoá này tạo)");
    const hash = this.hash(kind, { outputId, prompt: prompt ?? null });
    const prior = this.replay(caller, idem, hash);
    if (prior) return { value: prior, created: false };
    const fu = followUpsFor({ status: job.status, spec: job.spec, flow: job.flow }, { index: out.index, kind: out.kind });
    if (kind === "extend" && !fu.extend) throw new ApiProblem(422, "not_extendable", "Không kéo dài được", "Flow chỉ kéo dài video Veo đã xong (không kéo dài video Omni, ảnh hay bản nâng chất lượng).");
    if (kind === "edit" && !fu.edit) throw new ApiProblem(422, "not_editable", "Không sửa được", "Flow sửa bằng câu lệnh một video đã xong; không sửa ảnh, bản nâng chất lượng hay cảnh đã kéo dài.");
    if (kind === "upscale" && !fu.upscale) throw new ApiProblem(422, "not_upscalable", "Không có bản nâng chất lượng", "Flow có bản 1080p cho video Veo và 720p cho video Omni 360p đã xong.");
    const ref = { id: job.id, status: job.status, spec: job.spec, flow: job.flow };
    const target = { index: out.index, kind: out.kind };
    const plan = kind === "upscale" ? planUpscale(ref, target) : kind === "extend" ? planExtend(ref, target, prompt ?? "") : planEdit(ref, target, prompt ?? "");
    if (!plan.ok) throw invalid(plan.error);
    this.admit(caller, estimateCredits(plan.spec));
    const meta = { owner: caller.owner, idempotencyKey: idem, requestHash: hash, origin: caller.transport === "mcp" ? ("mcp" as const) : ("api" as const) };
    const v = kind === "upscale" ? this.h.service.queueUpscaleNow(job.id, out.index, meta) : this.h.service.queueFollowUpNow(job.id, out.index, { kind, prompt: prompt! }, meta);
    return { value: this.view(v.id), created: v.created };
  }

  async cancelJob(caller: Caller, id: string): Promise<ApiJob> {
    const j = this.ownedJob(caller, id);
    if (!TERMINAL.has(j.status)) await this.h.service.cancelJob(id);
    return this.view(id);
  }

  async uploadImage(caller: Caller, name: string, data: Uint8Array) {
    const a = await this.h.service.stageApiImage(caller.owner, name, data);
    return { ref: a.token, kind: "image" as const, name: a.name, bytes: a.bytes };
  }

  async uploadVideo(caller: Caller, name: string, file: string) {
    const a = await this.h.service.stageApiVideo(caller.owner, name, file);
    return { ref: a.token, kind: "video" as const, name: a.name, bytes: a.bytes, durationMs: a.durationMs ?? null };
  }

  async createCharacter(caller: Caller, body: { name: string; personality: string; portrait: string; body?: string | null | undefined; voice: CharacterView["voice"] }) {
    const errors: Record<string, string> = {};
    this.mustOwnRef(caller, body.portrait, "portrait", errors);
    if (body.body) this.mustOwnRef(caller, body.body, "body", errors);
    if (Object.keys(errors).length) throw invalid("Có ref không dùng được", errors);
    const c = await this.h.service.saveCharacter({ name: body.name, personality: body.personality, portrait: body.portrait, body: body.body ?? null, voice: body.voice });
    return this.toCharacter(c);
  }

  async updateCharacter(caller: Caller, id: string, patch: { name?: string | undefined; personality?: string | undefined; portrait?: string | undefined; body?: string | null | undefined; voice?: CharacterView["voice"] | undefined }) {
    const cur = this.h.service.characterList().find((c) => c.id === id);
    if (!cur) throw notFound("Không có nhân vật này");
    const errors: Record<string, string> = {};
    if (patch.portrait && patch.portrait !== cur.portrait.token) this.mustOwnRef(caller, patch.portrait, "portrait", errors);
    if (patch.body && patch.body !== cur.body?.token) this.mustOwnRef(caller, patch.body, "body", errors);
    if (Object.keys(errors).length) throw invalid("Có ref không dùng được", errors);
    const c = await this.h.service.saveCharacter(
      {
        name: patch.name ?? cur.name,
        personality: patch.personality ?? cur.personality,
        portrait: patch.portrait ?? cur.portrait.token,
        body: patch.body === undefined ? (cur.body?.token ?? null) : patch.body,
        voice: patch.voice ?? cur.voice,
      },
      id,
    );
    return this.toCharacter(c);
  }
}

export const isVideoMime = (m: string) => VIDEO_MIMES.includes(m);
export const isImageMime = (m: string) => IMAGE_MIMES.includes(m);
export const videoExt = (m: string) => MIME_EXT[m] ?? "mp4";
