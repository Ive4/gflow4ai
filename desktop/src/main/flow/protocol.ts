/**
 * Reads Google Flow's own `batchexecute` responses (observed 03/11/2026, docs/build-1.0/poc-flow.md §4).
 * Read-only: the app never builds these requests — generation is always submitted through Flow's UI.
 * Every shape here is an observation that can change; parsers are tolerant and return "unknown" rather than guess.
 */

export interface RpcFrame {
  rpc: string;
  data: unknown;
  /** Error code Flow returned instead of data (e.g. 5 = not found). */
  error: number | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:_upsampled)?$/;
export const isFlowId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

/**
 * Generation RPCs: Flow sends one when its generate button (or Download → 1080p) is pressed. Extend (`fZytfe`)
 * and edit (`jIps6`) were read on 03/11/2026 (docs/build-2.0/evidence/ui-map-p3.md); both answer like the others:
 * `[null, creditsLeft, [items], [media]]`.
 */
export const SUBMIT_RPCS: Record<string, "image" | "text" | "start" | "start_end" | "ingredients" | "upscale" | "extend" | "edit"> = {
  ogiZ0b: "image",
  YhhmEf: "text",
  eb1hJf: "start",
  nprQif: "start_end",
  MZZa6b: "ingredients",
  p0UkFb: "upscale",
  fZytfe: "extend",
  jIps6: "edit",
  // Flow re-issued its RPC ids in 12/2026 (read live 29/12/2026): one generate RPC answers `[[media…], [items…]]`.
  Z9cAtf: "image",
};
export const EXTEND_RPC = "fZytfe";
export const EDIT_RPC = "jIps6";
export const UPSCALE_RPC = "p0UkFb";
export const STATUS_RPC = "iFxMud";
/** Status polls: the 12/2026 id and the one before it (answers `[[media…], creditsLeft]`, before `[null, creditsLeft, …]`). */
const STATUS_RPCS = new Set<string>([STATUS_RPC, "jwpduf"]);
export const isStatusRpc = (rpc: string) => STATUS_RPCS.has(rpc);
export const MEDIA_RPC = "as29s";
export const CREDITS_RPC = "nzlxg";

/** Media status codes seen in Flow responses. */
export const STATUS = { pending: 6, running: 2, processing: 1, done: 3 } as const;
const IN_PROGRESS = new Set<number>([STATUS.pending, STATUS.running, STATUS.processing, 0]);

export function rpcIdsOf(url: string): string[] {
  try {
    return (new URL(url).searchParams.get("rpcids") ?? "").split(",").filter(Boolean);
  } catch {
    return [];
  }
}

export const isBatchExecute = (url: string) => /^https:\/\/flow\.google\.com\/_\/[A-Za-z]+\/data\/batchexecute\?/.test(url);

/** Splits a batchexecute body into its `wrb.fr` frames. Unparseable chunks are skipped. */
export function parseBatchExecute(body: string): RpcFrame[] {
  const text = body.replace(/^\)\]\}'\s*/, "");
  const frames: RpcFrame[] = [];
  for (const line of text.split("\n")) {
    const l = line.trim();
    if (!l.startsWith("[")) continue;
    let outer: unknown;
    try {
      outer = JSON.parse(l);
    } catch {
      continue;
    }
    if (!Array.isArray(outer)) continue;
    for (const f of outer) {
      if (!Array.isArray(f) || f[0] !== "wrb.fr" || typeof f[1] !== "string") continue;
      let data: unknown = null;
      if (typeof f[2] === "string") {
        try {
          data = JSON.parse(f[2]);
        } catch {
          data = null;
        }
      }
      const err = Array.isArray(f[5]) && typeof f[5][0] === "number" ? (f[5][0] as number) : null;
      frames.push({ rpc: f[1], data, error: data === null ? err : null });
    }
  }
  return frames;
}

export interface MediaState {
  mediaId: string;
  itemId: string | null;
  projectId: string | null;
  /** Flow status code; null = not stated in this response. */
  status: number | null;
  /** The status was only inferred from an image URL (no status field): never enough to call a video done. */
  statusInferred: boolean;
  bytes: number | null;
  /** Signed URLs by kind: a video's entry also carries its poster image under the same media id. */
  urls: SignedUrls;
}

export type SignedKind = "image" | "video" | "audio";
export type SignedUrls = Partial<Record<SignedKind, string>>;

const SIGNED = /^https:\/\/flow-content\.google\/(image|video|audio)\/([0-9a-f-]{36}(?:_upsampled)?)\?/;

/**
 * Since 12/2026 Flow serves results from `…/asb/<token>` links that name neither the media nor its kind: they are
 * read from inside the media entry that carries them, the kind from the entry's own MIME type.
 */
const ASB = /^https:\/\/(?:lh3\.googleusercontent\.com|flow\.google\.com)\/asb\/[\w-]+/;
export const isAsbUrl = (v: unknown): v is string => typeof v === "string" && ASB.test(v);
const MIME = /^(image|video|audio)\/[a-z0-9.+-]+$/;
const isEntry = (n: unknown[]) => isFlowId(n[0]) && isFlowId(n[2]) && (n[1] === null || isFlowId(n[1]));

/** The link Flow's own page loads for the full result: an image at full size (`=s0`); a sized link loses its size. */
export const asbFull = (url: string, kind: SignedKind) => {
  const base = url.replace(/=[\w-]+$/, "");
  return kind === "image" ? `${base}=s0` : base;
};

function asbUrls(entry: unknown[]): SignedUrls {
  const urls: string[] = [];
  const kinds = new Set<SignedKind>();
  const walk = (n: unknown, depth: number) => {
    if (typeof n === "string") {
      if (ASB.test(n)) urls.push(n);
      else {
        const m = MIME.exec(n);
        if (m) kinds.add(m[1] as SignedKind);
      }
    } else if (Array.isArray(n) && depth < 12 && !(depth > 0 && isEntry(n))) for (const c of n) walk(c, depth + 1);
  };
  walk(entry, 0);
  if (!urls.length) return {};
  // The entry's own link is the one in its status block (meta[10]); a video's poster comes from other fields.
  const meta = entry[5];
  const main = Array.isArray(meta) && isAsbUrl(meta[10]) ? meta[10] : urls[0]!;
  const kind: SignedKind = kinds.has("video") ? "video" : kinds.has("audio") ? "audio" : "image";
  const out: SignedUrls = { [kind]: asbFull(main, kind) };
  if (kind === "video") {
    const poster = urls.find((u) => u !== main);
    if (poster) out.image = asbFull(poster, "image");
  }
  return out;
}

/** mediaId → signed URLs by kind for every flow-content URL in a value or URL string. */
export function signedUrls(node: unknown, out = new Map<string, SignedUrls>()): Map<string, SignedUrls> {
  if (typeof node === "string") {
    const m = SIGNED.exec(node);
    if (m) out.set(m[2]!, { ...out.get(m[2]!), [m[1] as SignedKind]: node });
  } else if (Array.isArray(node)) {
    for (const c of node) signedUrls(c, out);
  }
  return out;
}

function statusOf(meta: unknown): number | null {
  if (!Array.isArray(meta)) return null;
  const at = (i: number) => {
    const v = meta[i];
    return Array.isArray(v) && v.length === 1 && Number.isInteger(v[0]) && (v[0] as number) >= 0 && (v[0] as number) < 50 ? (v[0] as number) : null;
  };
  return at(8) ?? at(7) ?? at(9) ?? null;
}

/**
 * Media entries: arrays shaped `[mediaId, projectId|null, itemId, …, meta]` (generation, status and media
 * responses all use it). Entries for the same media are merged.
 */
export function extractMedia(data: unknown): MediaState[] {
  const found = new Map<string, MediaState>();
  const walk = (n: unknown, depth: number) => {
    if (!Array.isArray(n) || depth > 14) return;
    if (isFlowId(n[0]) && isFlowId(n[2]) && (n[1] === null || isFlowId(n[1]))) {
      const id = n[0];
      const meta = n[5];
      const own = signedUrls(n).get(id) ?? asbUrls(n);
      const prev = found.get(id);
      const explicit = statusOf(meta);
      // Images come back finished with their URL and no status field; a lone image URL proves nothing for a video.
      const imageOnly = !!own.image && !own.video;
      const bytes = Array.isArray(meta) && typeof meta[13] === "number" ? (meta[13] as number) : null;
      const status = explicit ?? prev?.status ?? (imageOnly ? STATUS.done : null);
      found.set(id, {
        mediaId: id,
        itemId: n[2],
        projectId: isFlowId(n[1]) ? n[1] : (prev?.projectId ?? null),
        status,
        statusInferred: explicit !== null ? false : prev?.status != null ? prev.statusInferred : imageOnly,
        bytes: bytes ?? prev?.bytes ?? null,
        urls: { ...prev?.urls, ...pickMedia(own) },
      });
    }
    for (const c of n) walk(c, depth + 1);
  };
  walk(data, 0);
  return [...found.values()];
}

const pickMedia = (u: SignedUrls): SignedUrls => ({ ...(u.image ? { image: u.image } : {}), ...(u.video ? { video: u.video } : {}) });

/** Merges what a later response says about a media entry into what is already known. */
export function mergeMedia(prev: MediaState | undefined, m: MediaState): MediaState {
  if (!prev) return m;
  const fresh = m.status !== null && !(m.statusInferred && prev.status !== null && !prev.statusInferred);
  return {
    ...m,
    itemId: m.itemId ?? prev.itemId,
    projectId: m.projectId ?? prev.projectId,
    status: fresh ? m.status : prev.status,
    statusInferred: fresh ? m.statusInferred : prev.statusInferred,
    bytes: m.bytes ?? prev.bytes,
    urls: { ...prev.urls, ...m.urls },
  };
}

/** Done for this job kind: a video needs Flow's own status or its video URL, never just a poster image. */
export function isMediaReady(m: MediaState | undefined, kind: "image" | "video"): boolean {
  if (!m || !isFinishedStatus(m.status)) return false;
  return kind === "image" || !m.statusInferred || !!m.urls.video;
}

/** Credits left, when the response states it. */
export function creditsFrom(frame: RpcFrame): number | null {
  const d = frame.data;
  if (!Array.isArray(d)) return null;
  if (frame.rpc === CREDITS_RPC) return Number.isInteger(d[0]) && (d[0] as number) >= 0 ? (d[0] as number) : null;
  if (d[0] === null && Number.isInteger(d[1]) && (d[1] as number) >= 0 && (frame.rpc in SUBMIT_RPCS || isStatusRpc(frame.rpc))) return d[1] as number;
  // 12/2026 status answer: `[[media…], creditsLeft]`.
  if (isStatusRpc(frame.rpc) && Array.isArray(d[0]) && d.length === 2 && Number.isInteger(d[1]) && (d[1] as number) >= 0) return d[1] as number;
  return null;
}

/** Flow's public error code anywhere in a body (e.g. PUBLIC_ERROR_UNUSUAL_ACTIVITY). */
export function publicError(body: string): string | null {
  const m = /PUBLIC_ERROR_[A-Z0-9_]+/.exec(body);
  return m ? m[0] : null;
}

export const isFinishedStatus = (s: number | null) => s === STATUS.done;
export const isFailedStatus = (s: number | null) => s !== null && s !== STATUS.done && !IN_PROGRESS.has(s);

/** Plain-language reason for Flow errors (kept short; the code is logged). */
export function describeFlowError(code: string): string {
  if (/UNUSUAL_ACTIVITY/.test(code)) return "Google báo hoạt động bất thường — em dừng hồ sơ này, anh mở Flow kiểm tra rồi bấm Cho chạy tiếp";
  if (/QUOTA|CREDIT|INSUFFICIENT/.test(code)) return "Tài khoản không đủ credit hoặc hết hạn mức";
  if (/SAFETY|POLICY|BLOCK|RAI|HARM/.test(code)) return "Flow từ chối nội dung câu lệnh/ảnh (chính sách an toàn)";
  return `Flow báo lỗi (${code})`;
}

/**
 * The Flow scene an extension went into: the extend answer ends each media entry with the scene's id
 * (`[mediaId, projectId, itemId, …, sceneId]`).
 */
export function sceneIdFrom(data: unknown, mediaId: string): string | null {
  let found: string | null = null;
  const walk = (n: unknown, depth: number) => {
    if (found || !Array.isArray(n) || depth > 14) return;
    if (n[0] === mediaId && isFlowId(n[2])) {
      const last = n[n.length - 1];
      if (isFlowId(last) && last !== n[0] && last !== n[1] && last !== n[2]) found = last;
      return;
    }
    for (const c of n) walk(c, depth + 1);
  };
  walk(data, 0);
  return found;
}

export interface UploadedVideo {
  mediaId: string;
  /** Flow's item (workflow) for the upload: its edit view is `/project/<id>/edit/<itemId>`. */
  itemId: string;
  projectId: string | null;
  width: number | null;
  height: number | null;
  durationMs: number | null;
}

/** Flow's answer to the last request of a video upload (`/upload/v1/flow/upload/video/<projectId>`), JSON. */
export function parseUploadedVideo(body: string): UploadedVideo | null {
  let j: unknown;
  try {
    j = JSON.parse(body);
  } catch {
    return null;
  }
  if (!j || typeof j !== "object") return null;
  const o = j as { mediaId?: unknown; media?: { projectId?: unknown; video?: { dimensions?: { width?: unknown; height?: unknown; length?: unknown } } }; workflow?: { name?: unknown } };
  const mediaId = o.mediaId;
  const itemId = o.workflow?.name;
  if (!isFlowId(mediaId) || !isFlowId(itemId)) return null;
  const dim = o.media?.video?.dimensions;
  const len = typeof dim?.length === "string" ? /^(\d+(?:\.\d+)?)s$/.exec(dim.length) : null;
  return {
    mediaId,
    itemId,
    projectId: isFlowId(o.media?.projectId) ? (o.media!.projectId as string) : null,
    width: typeof dim?.width === "number" ? dim.width : null,
    height: typeof dim?.height === "number" ? dim.height : null,
    durationMs: len ? Math.round(Number(len[1]) * 1000) : null,
  };
}

export const isVideoUploadUrl = (url: string) => /^https:\/\/flow\.google\.com\/upload\/v1\/flow\/upload\/video\/[0-9a-f-]{36}\?/.test(url);
