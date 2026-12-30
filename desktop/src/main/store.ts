/**
 * Local store (node:sqlite). Only the main process opens it. Proxy passwords are stored only as
 * vault-encrypted blobs; everything else is plain metadata the UI may see.
 */
import { DatabaseSync } from "node:sqlite";
import type { GlassMode, ProxyCheck, SessionState, Settings, ThumbInterval } from "../../../src/studio/api";
import type { ParsedProxy, ProxyScheme } from "../../../src/studio/domain/proxy";
import { MAX_RUNNING_LIMIT } from "../../../src/studio/domain/profile";
import { sanitizeNetworkPrefs, type AppliedNetwork, type NetworkPrefs } from "../../../src/studio/domain/network";
import type { FlowKind, FlowRefs, JobSpec, JobStage, JobStatus, OutputVariant } from "../../../src/studio/domain/flow";
import type { VoiceChoice } from "../../../src/studio/domain/character";
import { logoPreference, REMOVE_LOGO_DEFAULT, type LogoState } from "../../../src/studio/domain/logo";
import { WORK_ITEMS_DEFAULT, WORK_ITEMS_MAX, WORK_ITEMS_MIN, type FlowProject, type ProjectRole } from "../../../src/studio/domain/project";
import { MAX_CONCURRENT_DEFAULT, MAX_CONCURRENT_LIMIT } from "../../../src/studio/domain/schedule";
import { API_PORT_DEFAULT, API_PORT_MAX, API_PORT_MIN, type ApiScope } from "../../../src/studio/domain/apiRules";
import { CHROME_HOLD_DEFAULT, CHROME_HOLD_OPTIONS, CHROME_IDLE_DEFAULT, CHROME_IDLE_OPTIONS } from "../../../src/studio/domain/chromeIdle";
import { REMOTE_PORT_DEFAULT, validateHostname } from "../../../src/studio/domain/remote";
import type { Vault } from "./vault";

export interface ProfileRecord {
  id: string;
  name: string;
  avatar: number;
  note: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  proxy: { scheme: ProxyScheme; host: string; port: number; username?: string | undefined; hasPassword: boolean } | null;
  lastCheck: ProxyCheck | null;
  session: { state: SessionState; checkedAt: number | null };
  network: { prefs: NetworkPrefs; applied: AppliedNetwork | null };
  flow: { projectId: string | null; credits: number | null; creditsAt: number | null };
}

export interface JobRecord {
  id: string;
  batchId: string;
  /** Profile running/assigned to it; null = any profile of `pool` may take it. */
  profileId: string | null;
  pool: string[];
  /** true = only `profileId` may run it (batch "each profile runs every prompt"). */
  pinned: boolean;
  /** Not before this time (retry backoff). */
  notBefore: number | null;
  seq: number;
  spec: JobSpec;
  status: JobStatus;
  stage: JobStage | null;
  note: string | null;
  error: string | null;
  errorCode: string | null;
  estimate: number;
  price: number | null;
  charged: number | null;
  creditsAfter: number | null;
  attempts: number;
  flow: FlowRefs | null;
  /** When generate was pressed (set before the click: a crash after it leaves the outcome unknown). */
  pressedAt: number | null;
  /** When Flow confirmed it accepted the job. */
  submittedAt: number | null;
  createdAt: number;
  updatedAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  /** `ui` or the id of the API key that created it (decides who may see/cancel/download it). */
  owner: string;
  /** One send from the Studio/API (one or many jobs); legacy rows use their batch id. */
  turnId: string;
  idempotencyKey: string | null;
  requestHash: string | null;
  /** Output a follow-up job works on (extend/edit/upscale). */
  parentOutputId: string | null;
  /** When the current stage started. */
  stageAt: number | null;
  origin: JobOrigin;
}

export type JobOrigin = "studio" | "batch" | "api" | "mcp" | "sync";
export const JOB_ORIGINS: readonly JobOrigin[] = ["studio", "batch", "api", "mcp", "sync"];

export type JobPatch = Partial<Omit<JobRecord, "id" | "batchId" | "pool" | "pinned" | "seq" | "spec" | "createdAt" | "estimate" | "owner" | "turnId" | "idempotencyKey" | "requestHash" | "parentOutputId" | "origin">>;

export interface NewJob {
  id: string;
  batchId: string;
  profileId: string | null;
  pool: string[];
  pinned: boolean;
  spec: JobSpec;
  estimate: number;
  owner?: string | undefined;
  turnId?: string | undefined;
  idempotencyKey?: string | null | undefined;
  requestHash?: string | null | undefined;
  parentOutputId?: string | null | undefined;
  origin?: JobOrigin | undefined;
}

export interface OutputRecord {
  id: string;
  jobId: string;
  index: number;
  kind: FlowKind;
  file: string;
  bytes: number;
  sha256: string;
  mime: string;
  mediaId: string;
  createdAt: number;
  /** Flow project the result lives in. */
  projectId?: string | null | undefined;
  width?: number | null | undefined;
  height?: number | null | undefined;
  durationMs?: number | null | undefined;
  variant?: OutputVariant | undefined;
  favorite?: boolean | undefined;
  deletedAt?: number | null | undefined;
  logoState?: LogoState | null | undefined;
  logoNote?: string | null | undefined;
  /** Original Flow file (logo included) kept after the logo was removed. */
  originalFile?: string | null | undefined;
}

export type AssetKind = "image" | "video";
export type AssetSource = "picked" | "output" | "frame" | "api";

export interface AssetRecord {
  token: string;
  name: string;
  file: string;
  bytes: number;
  createdAt: number;
  kind?: AssetKind | undefined;
  mime?: string | null | undefined;
  durationMs?: number | null | undefined;
  /** When the user confirmed they may use this video in Flow (required before Flow's own rights box is ticked). */
  rightsConfirmedAt?: number | null | undefined;
  source?: AssetSource | undefined;
}

export interface CharacterRecord {
  id: string;
  name: string;
  personality: string;
  portrait: string;
  body: string | null;
  voice: VoiceChoice;
  contentHash: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export type BindingRowState = "ready" | "stale" | "failed";

export interface BindingRecord {
  characterId: string;
  profileId: string;
  projectId: string;
  flowCharacterRef: string | null;
  flowVoiceRef: string | null;
  contentHash: string;
  state: BindingRowState;
  error: string | null;
  syncedAt: number;
}

export type { ApiScope };

export interface ApiKeyRecord {
  id: string;
  name: string;
  /** Visible start of the key (`fsk_ab12`), never the secret part. */
  prefix: string;
  sha256: string;
  scopes: ApiScope[];
  /** Credits per local day; 0 = no cap. */
  dailyCap: number;
  createdAt: number;
  lastUsedAt: number | null;
  revokedAt: number | null;
  /** Accepted over the remote address too (AC-RMT-07). */
  remote: boolean;
}

export interface ApiAuditRecord {
  ts: number;
  keyId: string | null;
  transport: "rest" | "mcp" | "oauth";
  method: string;
  route: string;
  status: number;
  ms: number;
  /** Came in over the remote address (AC-RMT-10). */
  remote?: boolean;
  /** Masked caller IP of a remote call. */
  ip?: string | null;
}

/** A dynamically registered OAuth client (AC-OAU-03); public, so no secret. */
export interface OAuthClientRecord {
  id: string;
  name: string;
  redirectUris: string[];
  createdAt: number;
  /** Last time a grant was made for it (null = never approved). */
  grantedAt: number | null;
}

/** One approval (AC-OAU-05/06): tokens are stored as SHA-256 only. */
export interface OAuthGrantRecord {
  id: string;
  clientId: string;
  keyId: string;
  scopes: ApiScope[];
  redirectUri: string;
  accessSha256: string;
  accessExpires: number;
  refreshSha256: string;
  refreshExpires: number;
  prevRefreshSha256: string | null;
  prevRefreshUntil: number | null;
  createdAt: number;
  lastUsedAt: number | null;
  revokedAt: number | null;
}

export const API_AUDIT_KEEP_MS = 7 * 24 * 60 * 60_000;
export const API_AUDIT_MAX_ROWS = 5000;

export const DEFAULT_SETTINGS: Settings = {
  thumbIntervalSec: 2,
  maxRunning: 6,
  glass: "full",
  chromePath: null,
  signInPlain: true,
  jobCreditCap: 20,
  dailyCreditCap: 0,
  autoStartChrome: true,
  pacingSec: 10,
  maxConcurrent: MAX_CONCURRENT_DEFAULT,
  jobsPerProfile: 1,
  workItemsLimit: WORK_ITEMS_DEFAULT,
  libraryDir: null,
  parkChrome: true,
  waitMode: "full",
  agreeImageRights: true,
  chromeHoldSec: CHROME_HOLD_DEFAULT,
  chromeIdleMin: CHROME_IDLE_DEFAULT,
  removeLogo: REMOVE_LOGO_DEFAULT,
  apiEnabled: false,
  apiPort: API_PORT_DEFAULT,
  remoteMode: "off",
  remoteHostname: null,
  remotePort: REMOTE_PORT_DEFAULT,
};

export const LIMITS = { jobCreditCap: 1000, dailyCreditCap: 100_000, pacingMin: 3, pacingMax: 300 } as const;

const SCHEMA_VERSION = 7;
const LOGO_STATES = new Set<string>(["pending", "removed", "none", "failed"]);

type Row = {
  id: string;
  name: string;
  avatar: number;
  note: string;
  created_at: number;
  updated_at: number;
  last_opened_at: number | null;
  proxy_scheme: string | null;
  proxy_host: string | null;
  proxy_port: number | null;
  proxy_username: string | null;
  proxy_secret: Uint8Array | null;
  proxy_check: string | null;
  session_state: string;
  session_checked_at: number | null;
  network_prefs: string | null;
  network_applied: string | null;
  flow_project: string | null;
  flow_credits: number | null;
  flow_credits_at: number | null;
};

type JobRow = {
  id: string;
  batch_id: string;
  profile_id: string | null;
  pool: string;
  pinned: number;
  not_before: number | null;
  seq: number;
  spec: string;
  status: string;
  stage: string | null;
  note: string | null;
  error: string | null;
  error_code: string | null;
  estimate: number;
  price: number | null;
  charged: number | null;
  credits_after: number | null;
  attempts: number;
  flow: string | null;
  pressed_at: number | null;
  submitted_at: number | null;
  created_at: number;
  updated_at: number;
  started_at: number | null;
  finished_at: number | null;
  owner: string;
  turn_id: string | null;
  idempotency_key: string | null;
  request_hash: string | null;
  parent_output_id: string | null;
  stage_at: number | null;
  origin: string;
};

const JOB_COLUMNS: Record<keyof JobPatch, string> = {
  profileId: "profile_id",
  notBefore: "not_before",
  status: "status",
  stage: "stage",
  note: "note",
  error: "error",
  errorCode: "error_code",
  price: "price",
  charged: "charged",
  creditsAfter: "credits_after",
  attempts: "attempts",
  flow: "flow",
  pressedAt: "pressed_at",
  submittedAt: "submitted_at",
  updatedAt: "updated_at",
  startedAt: "started_at",
  finishedAt: "finished_at",
  stageAt: "stage_at",
};

const JOB_STATUSES = new Set(["queued", "running", "done", "failed", "cancelled"]);

const SCHEMES = new Set(["http", "https", "socks5"]);
const SESSIONS = new Set(["signed_in", "signed_out", "unknown"]);
const THUMBS = new Set([0, 2, 5, 10]);
const GLASS = new Set(["full", "light", "solid"]);

function parseCheck(raw: string | null): ProxyCheck | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as ProxyCheck;
    return typeof o.ok === "boolean" && typeof o.checkedAt === "number" ? o : null;
  } catch {
    return null;
  }
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseApplied(raw: string | null): AppliedNetwork | null {
  const o = parseJson(raw) as Partial<AppliedNetwork> | null;
  if (!o || typeof o.at !== "number") return null;
  const tz = typeof o.timezone === "string" ? o.timezone : null;
  const langs = Array.isArray(o.languages) && o.languages.every((l) => typeof l === "string") ? o.languages : null;
  return {
    at: o.at,
    timezone: tz,
    languages: langs,
    ...(typeof o.countryCode === "string" ? { countryCode: o.countryCode } : {}),
    ...(o.machineClock === true ? { machineClock: true } : {}),
    ...(typeof o.wantedTimezone === "string" ? { wantedTimezone: o.wantedTimezone } : {}),
  };
}

export function sanitizeSettings(s: Partial<Settings>, base: Settings = DEFAULT_SETTINGS): Settings {
  const thumb = Number(s.thumbIntervalSec);
  const max = Number(s.maxRunning);
  return {
    thumbIntervalSec: (THUMBS.has(thumb) ? thumb : base.thumbIntervalSec) as ThumbInterval,
    maxRunning: Number.isFinite(max) ? Math.max(1, Math.min(MAX_RUNNING_LIMIT, Math.round(max))) : base.maxRunning,
    glass: (GLASS.has(String(s.glass)) ? s.glass : base.glass) as GlassMode,
    chromePath: s.chromePath === undefined ? base.chromePath : typeof s.chromePath === "string" && s.chromePath.trim() ? s.chromePath.trim() : null,
    signInPlain: typeof s.signInPlain === "boolean" ? s.signInPlain : base.signInPlain,
    jobCreditCap: intIn(s.jobCreditCap, 0, LIMITS.jobCreditCap, base.jobCreditCap),
    dailyCreditCap: intIn(s.dailyCreditCap, 0, LIMITS.dailyCreditCap, base.dailyCreditCap),
    autoStartChrome: typeof s.autoStartChrome === "boolean" ? s.autoStartChrome : base.autoStartChrome,
    pacingSec: intIn(s.pacingSec, LIMITS.pacingMin, LIMITS.pacingMax, base.pacingSec),
    maxConcurrent: intIn(s.maxConcurrent, 1, MAX_CONCURRENT_LIMIT, base.maxConcurrent),
    jobsPerProfile: intIn(s.jobsPerProfile, 1, 4, base.jobsPerProfile ?? 1),
    workItemsLimit: intIn(s.workItemsLimit, WORK_ITEMS_MIN, WORK_ITEMS_MAX, base.workItemsLimit),
    libraryDir: s.libraryDir === undefined ? base.libraryDir : typeof s.libraryDir === "string" && s.libraryDir.trim() ? s.libraryDir.trim() : null,
    parkChrome: typeof s.parkChrome === "boolean" ? s.parkChrome : base.parkChrome,
    waitMode: s.waitMode === "full" || s.waitMode === "light" || s.waitMode === "closed" ? s.waitMode : base.waitMode,
    agreeImageRights: typeof s.agreeImageRights === "boolean" ? s.agreeImageRights : base.agreeImageRights,
    chromeHoldSec: (CHROME_HOLD_OPTIONS as readonly number[]).includes(Number(s.chromeHoldSec)) ? Number(s.chromeHoldSec) : base.chromeHoldSec,
    chromeIdleMin: (CHROME_IDLE_OPTIONS as readonly number[]).includes(Number(s.chromeIdleMin)) ? Number(s.chromeIdleMin) : base.chromeIdleMin,
    removeLogo: logoPreference(s.removeLogo),
    apiEnabled: typeof s.apiEnabled === "boolean" ? s.apiEnabled : base.apiEnabled,
    apiPort: intIn(s.apiPort, API_PORT_MIN, API_PORT_MAX, base.apiPort),
    remoteMode: s.remoteMode === "quick" || s.remoteMode === "named" || s.remoteMode === "off" ? s.remoteMode : (base.remoteMode ?? "off"),
    remoteHostname: s.remoteHostname === undefined ? (base.remoteHostname ?? null) : typeof s.remoteHostname === "string" && validateHostname(s.remoteHostname).ok ? s.remoteHostname.trim().toLowerCase() : null,
    remotePort: intIn(s.remotePort, API_PORT_MIN, API_PORT_MAX, base.remotePort ?? REMOTE_PORT_DEFAULT),
  };
}

function intIn(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  return v !== undefined && v !== null && Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback;
}

type OutputRow = {
  id: string;
  job_id: string;
  idx: number;
  kind: string;
  file: string;
  bytes: number;
  sha256: string;
  mime: string;
  media_id: string;
  created_at: number;
  project_id: string | null;
  width: number | null;
  height: number | null;
  duration_ms: number | null;
  variant: string;
  favorite: number;
  deleted_at: number | null;
  logo_state: string | null;
  logo_note: string | null;
  original_file: string | null;
};
type AssetRow = { token: string; name: string; file: string; bytes: number; created_at: number; kind: string; mime: string | null; duration_ms: number | null; rights_confirmed_at: number | null; source: string };
type ProjectRow = { profile_id: string; flow_project_id: string; role: string; title: string; local_day: string; app_items: number; created_at: number; retired_at: number | null };
type CharacterRow = { id: string; name: string; personality: string; portrait_token: string; body_token: string | null; voice: string; content_hash: string; created_at: number; updated_at: number; deleted_at: number | null };
type BindingRow = { character_id: string; profile_id: string; project_id: string; flow_character_ref: string | null; flow_voice_ref: string | null; content_hash: string; state: string; error: string | null; synced_at: number };
type ApiKeyRow = { id: string; name: string; prefix: string; sha256: string; scopes: string; daily_cap: number; created_at: number; last_used_at: number | null; revoked_at: number | null; remote: number };
type OAuthClientRow = { id: string; name: string; redirect_uris: string; created_at: number; granted_at: number | null };
type OAuthGrantRow = {
  id: string;
  client_id: string;
  key_id: string;
  scopes: string;
  redirect_uri: string;
  access_sha256: string;
  access_expires: number;
  refresh_sha256: string;
  refresh_expires: number;
  prev_refresh_sha256: string | null;
  prev_refresh_until: number | null;
  created_at: number;
  last_used_at: number | null;
  revoked_at: number | null;
};

const VARIANTS = new Set(["original", "1080p", "720p", "extended", "edited"]);
const ASSET_SOURCES = new Set(["picked", "output", "frame", "api"]);

function parseVoice(raw: string): VoiceChoice {
  const v = parseJson(raw) as VoiceChoice | null;
  if (v && v.kind === "preset" && typeof v.preset === "string") return { kind: "preset", preset: v.preset };
  if (v && v.kind === "custom" && typeof v.base === "string") return { kind: "custom", base: v.base, description: String(v.description ?? ""), sample: String(v.sample ?? "") };
  return { kind: "auto" };
}

export class Store {
  private readonly db: DatabaseSync;

  constructor(
    private readonly file: string,
    private readonly vault: Vault,
  ) {
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;");
    this.migrate();
  }

  private migrate() {
    const row = this.db.prepare("PRAGMA user_version").get() as { user_version: number } | undefined;
    const v = row?.user_version ?? 0;
    if (v > SCHEMA_VERSION) throw new Error(`数据由更新版本的 Flow Studio 创建（schema ${v}）`);
    // An existing database is copied (consistently, WAL included) before it is upgraded.
    if (v >= 1 && v < SCHEMA_VERSION && this.file !== ":memory:") this.backup(`${this.file}.v${v}-${Date.now()}.bak`);
    if (v < 1) {
      this.db.exec(`
        BEGIN;
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          avatar INTEGER NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          last_opened_at INTEGER,
          proxy_scheme TEXT,
          proxy_host TEXT,
          proxy_port INTEGER,
          proxy_username TEXT,
          proxy_secret BLOB,
          proxy_check TEXT,
          session_state TEXT NOT NULL DEFAULT 'unknown',
          session_checked_at INTEGER
        );
        PRAGMA user_version = 1;
        COMMIT;
      `);
    }
    if (v < 2) {
      this.db.exec(`
        BEGIN;
        ALTER TABLE profiles ADD COLUMN network_prefs TEXT;
        ALTER TABLE profiles ADD COLUMN network_applied TEXT;
        PRAGMA user_version = 2;
        COMMIT;
      `);
    }
    if (v < 3) {
      this.db.exec(`
        BEGIN;
        ALTER TABLE profiles ADD COLUMN flow_project TEXT;
        ALTER TABLE profiles ADD COLUMN flow_credits INTEGER;
        ALTER TABLE profiles ADD COLUMN flow_credits_at INTEGER;
        CREATE TABLE jobs (
          id TEXT PRIMARY KEY,
          batch_id TEXT NOT NULL,
          profile_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
          pool TEXT NOT NULL,
          pinned INTEGER NOT NULL DEFAULT 0,
          not_before INTEGER,
          seq INTEGER NOT NULL,
          spec TEXT NOT NULL,
          status TEXT NOT NULL,
          stage TEXT,
          note TEXT,
          error TEXT,
          error_code TEXT,
          estimate INTEGER NOT NULL,
          price INTEGER,
          charged INTEGER,
          credits_after INTEGER,
          attempts INTEGER NOT NULL DEFAULT 0,
          flow TEXT,
          pressed_at INTEGER,
          submitted_at INTEGER,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          started_at INTEGER,
          finished_at INTEGER
        );
        CREATE INDEX jobs_status ON jobs (status, created_at, seq);
        CREATE INDEX jobs_created ON jobs (created_at);
        CREATE TABLE outputs (
          id TEXT PRIMARY KEY,
          job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
          idx INTEGER NOT NULL,
          kind TEXT NOT NULL,
          file TEXT NOT NULL,
          bytes INTEGER NOT NULL,
          sha256 TEXT NOT NULL,
          mime TEXT NOT NULL,
          media_id TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX outputs_job ON outputs (job_id, idx);
        CREATE TABLE assets (
          token TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          file TEXT NOT NULL,
          bytes INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        );
        PRAGMA user_version = 3;
        COMMIT;
      `);
    }
    if (v < 4) {
      this.db.exec(`
        BEGIN;
        ALTER TABLE jobs ADD COLUMN owner TEXT NOT NULL DEFAULT 'ui';
        ALTER TABLE jobs ADD COLUMN turn_id TEXT;
        ALTER TABLE jobs ADD COLUMN idempotency_key TEXT;
        ALTER TABLE jobs ADD COLUMN request_hash TEXT;
        ALTER TABLE jobs ADD COLUMN parent_output_id TEXT;
        ALTER TABLE jobs ADD COLUMN stage_at INTEGER;
        ALTER TABLE jobs ADD COLUMN origin TEXT NOT NULL DEFAULT 'batch';
        UPDATE jobs SET turn_id = batch_id WHERE turn_id IS NULL;
        CREATE UNIQUE INDEX jobs_idem ON jobs (owner, idempotency_key) WHERE idempotency_key IS NOT NULL;
        CREATE INDEX jobs_turn ON jobs (turn_id, seq);
        CREATE INDEX jobs_owner ON jobs (owner, created_at);
        ALTER TABLE outputs ADD COLUMN project_id TEXT;
        ALTER TABLE outputs ADD COLUMN width INTEGER;
        ALTER TABLE outputs ADD COLUMN height INTEGER;
        ALTER TABLE outputs ADD COLUMN duration_ms INTEGER;
        ALTER TABLE outputs ADD COLUMN variant TEXT NOT NULL DEFAULT 'original';
        ALTER TABLE outputs ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE outputs ADD COLUMN deleted_at INTEGER;
        UPDATE outputs SET variant = '1080p' WHERE job_id IN (SELECT id FROM jobs WHERE json_extract(spec, '$.mode') = 'video_upscale');
        UPDATE outputs SET project_id = (SELECT json_extract(j.flow, '$.projectId') FROM jobs j WHERE j.id = outputs.job_id);
        CREATE INDEX outputs_created ON outputs (created_at);
        ALTER TABLE assets ADD COLUMN kind TEXT NOT NULL DEFAULT 'image';
        ALTER TABLE assets ADD COLUMN mime TEXT;
        ALTER TABLE assets ADD COLUMN duration_ms INTEGER;
        ALTER TABLE assets ADD COLUMN rights_confirmed_at INTEGER;
        ALTER TABLE assets ADD COLUMN source TEXT NOT NULL DEFAULT 'picked';
        CREATE TABLE asset_uploads (
          asset_token TEXT NOT NULL,
          profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
          project_id TEXT NOT NULL,
          flow_media_id TEXT NOT NULL,
          flow_item_id TEXT,
          uploaded_at INTEGER NOT NULL,
          PRIMARY KEY (asset_token, profile_id, project_id)
        );
        CREATE TABLE characters (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          personality TEXT NOT NULL DEFAULT '',
          portrait_token TEXT NOT NULL,
          body_token TEXT,
          voice TEXT NOT NULL,
          content_hash TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          deleted_at INTEGER
        );
        CREATE TABLE character_bindings (
          character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
          profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
          project_id TEXT NOT NULL,
          flow_character_ref TEXT,
          flow_voice_ref TEXT,
          content_hash TEXT NOT NULL,
          state TEXT NOT NULL,
          error TEXT,
          synced_at INTEGER NOT NULL,
          PRIMARY KEY (character_id, profile_id, project_id)
        );
        CREATE TABLE flow_projects (
          profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
          flow_project_id TEXT NOT NULL,
          role TEXT NOT NULL,
          title TEXT NOT NULL,
          local_day TEXT NOT NULL,
          app_items INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL,
          retired_at INTEGER,
          PRIMARY KEY (profile_id, flow_project_id)
        );
        INSERT INTO flow_projects (profile_id, flow_project_id, role, title, local_day, app_items, created_at)
          SELECT id, flow_project, 'work', '', '', 0, 0 FROM profiles WHERE flow_project IS NOT NULL;
        CREATE TABLE api_keys (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          prefix TEXT NOT NULL,
          sha256 TEXT NOT NULL UNIQUE,
          scopes TEXT NOT NULL,
          daily_cap INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL,
          last_used_at INTEGER,
          revoked_at INTEGER
        );
        CREATE TABLE api_audit (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ts INTEGER NOT NULL,
          key_id TEXT,
          transport TEXT NOT NULL,
          method TEXT NOT NULL,
          route TEXT NOT NULL,
          status INTEGER NOT NULL,
          ms INTEGER NOT NULL
        );
        CREATE INDEX api_audit_ts ON api_audit (ts);
        CREATE TABLE voice_previews (config_hash TEXT PRIMARY KEY, path TEXT NOT NULL, created_at INTEGER NOT NULL);
        PRAGMA user_version = 4;
        COMMIT;
      `);
    }
    if (v < 5) {
      // Local API (build 2.0 P5): references an API key uploaded are usable by that key only.
      this.db.exec(`
        BEGIN;
        CREATE TABLE asset_owners (
          asset_token TEXT NOT NULL,
          owner TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          PRIMARY KEY (asset_token, owner)
        );
        PRAGMA user_version = 5;
        COMMIT;
      `);
    }
    if (v < 6) {
      // "去除 Gemini 水印" (build 2.1): cleaned videos keep the original file Flow gave next to them.
      this.db.exec(`
        BEGIN;
        ALTER TABLE outputs ADD COLUMN logo_state TEXT;
        ALTER TABLE outputs ADD COLUMN logo_note TEXT;
        ALTER TABLE outputs ADD COLUMN original_file TEXT;
        PRAGMA user_version = 6;
        COMMIT;
      `);
    }
    if (v < 7) {
      // Remote access (build 2.3): keys opt in to the remote address, OAuth apps act as a key, the call log
      // marks remote calls, and small secrets (tunnel token, link-signing key) are kept vault-encrypted.
      this.db.exec(`
        BEGIN;
        ALTER TABLE api_keys ADD COLUMN remote INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE api_audit ADD COLUMN remote INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE api_audit ADD COLUMN ip TEXT;
        CREATE TABLE oauth_clients (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          redirect_uris TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          granted_at INTEGER
        );
        CREATE TABLE oauth_grants (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL REFERENCES oauth_clients(id) ON DELETE CASCADE,
          key_id TEXT NOT NULL,
          scopes TEXT NOT NULL,
          redirect_uri TEXT NOT NULL,
          access_sha256 TEXT NOT NULL UNIQUE,
          access_expires INTEGER NOT NULL,
          refresh_sha256 TEXT NOT NULL UNIQUE,
          refresh_expires INTEGER NOT NULL,
          prev_refresh_sha256 TEXT,
          prev_refresh_until INTEGER,
          created_at INTEGER NOT NULL,
          last_used_at INTEGER,
          revoked_at INTEGER
        );
        CREATE INDEX oauth_grants_key ON oauth_grants (key_id);
        CREATE INDEX oauth_grants_prev ON oauth_grants (prev_refresh_sha256);
        CREATE TABLE secrets (name TEXT PRIMARY KEY, blob BLOB NOT NULL, updated_at INTEGER NOT NULL);
        PRAGMA user_version = 7;
        COMMIT;
      `);
    }
  }

  /** Consistent copy of the database (used before upgrades). */
  backup(to: string) {
    this.db.exec(`VACUUM INTO '${to.replace(/'/g, "''")}'`);
  }

  close() {
    this.db.close();
  }

  private toRecord(r: Row): ProfileRecord {
    const proxy =
      r.proxy_host && r.proxy_port && r.proxy_scheme && SCHEMES.has(r.proxy_scheme)
        ? {
            scheme: r.proxy_scheme as ProxyScheme,
            host: r.proxy_host,
            port: r.proxy_port,
            ...(r.proxy_username ? { username: r.proxy_username } : {}),
            hasPassword: !!r.proxy_secret && r.proxy_secret.length > 0,
          }
        : null;
    return {
      id: r.id,
      name: r.name,
      avatar: r.avatar,
      note: r.note,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      lastOpenedAt: r.last_opened_at,
      proxy,
      lastCheck: proxy ? parseCheck(r.proxy_check) : null,
      session: { state: (SESSIONS.has(r.session_state) ? r.session_state : "unknown") as SessionState, checkedAt: r.session_checked_at },
      network: { prefs: sanitizeNetworkPrefs(parseJson(r.network_prefs)), applied: parseApplied(r.network_applied) },
      flow: { projectId: r.flow_project, credits: r.flow_credits, creditsAt: r.flow_credits_at },
    };
  }

  list(): ProfileRecord[] {
    return (this.db.prepare("SELECT * FROM profiles ORDER BY created_at, rowid").all() as Row[]).map((r) => this.toRecord(r));
  }

  get(id: string): ProfileRecord | null {
    const r = this.db.prepare("SELECT * FROM profiles WHERE id = ?").get(id) as Row | undefined;
    return r ? this.toRecord(r) : null;
  }

  private proxyColumns(p: ParsedProxy | null) {
    return {
      scheme: p?.scheme ?? null,
      host: p?.host ?? null,
      port: p?.port ?? null,
      username: p?.username ?? null,
      // Encrypt before touching the DB; throws (fail closed) when the OS vault is unavailable.
      secret: p?.password ? this.vault.encrypt(p.password) : null,
    };
  }

  insert(rec: { id: string; name: string; avatar: number; note: string; proxy: ParsedProxy | null; network?: NetworkPrefs | undefined }, now: number): ProfileRecord {
    const c = this.proxyColumns(rec.proxy);
    this.db
      .prepare(
        `INSERT INTO profiles (id, name, avatar, note, created_at, updated_at, proxy_scheme, proxy_host, proxy_port, proxy_username, proxy_secret, network_prefs)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(rec.id, rec.name, rec.avatar, rec.note, now, now, c.scheme, c.host, c.port, c.username, c.secret, JSON.stringify(sanitizeNetworkPrefs(rec.network)));
    return this.get(rec.id)!;
  }

  /** `proxy === undefined` keeps the stored proxy (and its last check); `network === undefined` keeps the prefs. */
  update(id: string, fields: { name: string; avatar: number; note: string }, proxy: ParsedProxy | null | undefined, now: number, network?: NetworkPrefs): ProfileRecord {
    if (network !== undefined) this.db.prepare("UPDATE profiles SET network_prefs = ? WHERE id = ?").run(JSON.stringify(sanitizeNetworkPrefs(network)), id);
    if (proxy === undefined) {
      this.db.prepare("UPDATE profiles SET name = ?, avatar = ?, note = ?, updated_at = ? WHERE id = ?").run(fields.name, fields.avatar, fields.note, now, id);
    } else {
      const c = this.proxyColumns(proxy);
      this.db
        .prepare(
          `UPDATE profiles SET name = ?, avatar = ?, note = ?, updated_at = ?,
             proxy_scheme = ?, proxy_host = ?, proxy_port = ?, proxy_username = ?, proxy_secret = ?, proxy_check = NULL
           WHERE id = ?`,
        )
        .run(fields.name, fields.avatar, fields.note, now, c.scheme, c.host, c.port, c.username, c.secret, id);
    }
    return this.get(id)!;
  }

  delete(id: string) {
    this.db.prepare("DELETE FROM profiles WHERE id = ?").run(id);
  }

  /** Full upstream proxy including the decrypted password — main process use only. */
  secret(id: string): ParsedProxy | null {
    const r = this.db.prepare("SELECT proxy_scheme, proxy_host, proxy_port, proxy_username, proxy_secret FROM profiles WHERE id = ?").get(id) as
      | Pick<Row, "proxy_scheme" | "proxy_host" | "proxy_port" | "proxy_username" | "proxy_secret">
      | undefined;
    if (!r || !r.proxy_host || !r.proxy_port || !r.proxy_scheme || !SCHEMES.has(r.proxy_scheme)) return null;
    return {
      scheme: r.proxy_scheme as ProxyScheme,
      host: r.proxy_host,
      port: r.proxy_port,
      ...(r.proxy_username ? { username: r.proxy_username } : {}),
      ...(r.proxy_secret && r.proxy_secret.length ? { password: this.vault.decrypt(r.proxy_secret) } : {}),
    };
  }

  setLastCheck(id: string, check: ProxyCheck) {
    this.db.prepare("UPDATE profiles SET proxy_check = ? WHERE id = ? AND proxy_host IS NOT NULL").run(JSON.stringify(check), id);
  }

  setSession(id: string, state: SessionState, at: number) {
    this.db.prepare("UPDATE profiles SET session_state = ?, session_checked_at = ? WHERE id = ?").run(state, at, id);
  }

  setNetworkApplied(id: string, applied: AppliedNetwork | null) {
    this.db.prepare("UPDATE profiles SET network_applied = ? WHERE id = ?").run(applied ? JSON.stringify(applied) : null, id);
  }

  touchOpened(id: string, at: number) {
    this.db.prepare("UPDATE profiles SET last_opened_at = ? WHERE id = ?").run(at, id);
  }

  setFlowProject(id: string, projectId: string | null) {
    this.db.prepare("UPDATE profiles SET flow_project = ? WHERE id = ?").run(projectId, id);
  }

  setFlowCredits(id: string, credits: number, at: number) {
    this.db.prepare("UPDATE profiles SET flow_credits = ?, flow_credits_at = ? WHERE id = ?").run(credits, at, id);
  }

  // ───────────────────────── jobs ─────────────────────────

  private toJob(r: JobRow): JobRecord {
    return {
      id: r.id,
      batchId: r.batch_id,
      profileId: r.profile_id,
      pool: (() => {
        const v = parseJson(r.pool);
        return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
      })(),
      pinned: r.pinned === 1,
      notBefore: r.not_before,
      seq: r.seq,
      spec: JSON.parse(r.spec) as JobSpec,
      status: (JOB_STATUSES.has(r.status) ? r.status : "failed") as JobStatus,
      stage: r.stage as JobStage | null,
      note: r.note,
      error: r.error,
      errorCode: r.error_code,
      estimate: r.estimate,
      price: r.price,
      charged: r.charged,
      creditsAfter: r.credits_after,
      attempts: r.attempts,
      flow: (parseJson(r.flow) as FlowRefs | null) ?? null,
      pressedAt: r.pressed_at,
      submittedAt: r.submitted_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      startedAt: r.started_at,
      finishedAt: r.finished_at,
      owner: r.owner,
      turnId: r.turn_id ?? r.batch_id,
      idempotencyKey: r.idempotency_key,
      requestHash: r.request_hash,
      parentOutputId: r.parent_output_id,
      stageAt: r.stage_at,
      origin: ((JOB_ORIGINS as readonly string[]).includes(r.origin) ? r.origin : "batch") as JobOrigin,
    };
  }

  /** Inserts all jobs or none (a turn is atomic; a repeated idempotency key throws). */
  insertJobs(jobs: NewJob[], now: number): void {
    const ins = this.db.prepare(
      `INSERT INTO jobs (id, batch_id, profile_id, pool, pinned, seq, spec, status, estimate, attempts, created_at, updated_at,
                         owner, turn_id, idempotency_key, request_hash, parent_output_id, origin)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    this.db.exec("BEGIN");
    try {
      jobs.forEach((j, i) =>
        ins.run(
          j.id,
          j.batchId,
          j.profileId,
          JSON.stringify(j.pool),
          j.pinned ? 1 : 0,
          i,
          JSON.stringify(j.spec),
          j.estimate,
          now,
          now,
          j.owner ?? "ui",
          j.turnId ?? j.batchId,
          j.idempotencyKey ?? null,
          j.requestHash ?? null,
          j.parentOutputId ?? null,
          j.origin ?? "batch",
        ),
      );
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  getJob(id: string): JobRecord | null {
    const r = this.db.prepare("SELECT * FROM jobs WHERE id = ?").get(id) as JobRow | undefined;
    return r ? this.toJob(r) : null;
  }

  countJobs(): number {
    return (this.db.prepare("SELECT COUNT(*) AS n FROM jobs").get() as { n: number }).n;
  }

  /** Newest first; every queued/running job is always included. */
  listJobs(limit = 400): JobRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM jobs WHERE status IN ('queued','running') OR id IN (SELECT id FROM jobs ORDER BY created_at DESC, seq DESC LIMIT ?)
         ORDER BY created_at DESC, seq DESC`,
      )
      .all(limit) as JobRow[];
    return rows.map((r) => this.toJob(r));
  }

  /** Jobs that reached Flow since `since` (for daily caps). */
  submittedSince(since: number): { profileId: string; charged: number | null; submittedAt: number | null }[] {
    return (
      this.db.prepare("SELECT profile_id, charged, submitted_at FROM jobs WHERE submitted_at >= ? AND profile_id IS NOT NULL").all(since) as { profile_id: string; charged: number | null; submitted_at: number | null }[]
    ).map((r) => ({ profileId: r.profile_id, charged: r.charged, submittedAt: r.submitted_at }));
  }

  /** Every queued job, oldest first (the scheduler picks from these). */
  queuedJobs(): JobRecord[] {
    return (this.db.prepare("SELECT * FROM jobs WHERE status = 'queued' ORDER BY created_at, seq").all() as JobRow[]).map((r) => this.toJob(r));
  }

  jobsWithStatus(status: JobStatus): JobRecord[] {
    return (this.db.prepare("SELECT * FROM jobs WHERE status = ? ORDER BY created_at, seq").all(status) as JobRow[]).map((r) => this.toJob(r));
  }

  /** Jobs of an earlier send with the same idempotency key by the same owner (newest turn). */
  jobsByIdempotency(owner: string, key: string): JobRecord[] {
    const first = this.db.prepare("SELECT turn_id FROM jobs WHERE owner = ? AND idempotency_key = ?").get(owner, key) as { turn_id: string } | undefined;
    if (!first) return [];
    return (this.db.prepare("SELECT * FROM jobs WHERE turn_id = ? ORDER BY seq").all(first.turn_id) as JobRow[]).map((r) => this.toJob(r));
  }

  /** Jobs an API key created, newest first, cursor = `createdAt:id` of the last row seen. */
  jobsOfOwner(owner: string, limit: number, before?: { createdAt: number; id: string }): JobRecord[] {
    const rows = before
      ? this.db.prepare("SELECT * FROM jobs WHERE owner = ? AND (created_at < ? OR (created_at = ? AND id < ?)) ORDER BY created_at DESC, id DESC LIMIT ?").all(owner, before.createdAt, before.createdAt, before.id, limit)
      : this.db.prepare("SELECT * FROM jobs WHERE owner = ? ORDER BY created_at DESC, id DESC LIMIT ?").all(owner, limit);
    return (rows as JobRow[]).map((r) => this.toJob(r));
  }

  /** Credits an owner's jobs used since `since` (charged when known, else the estimate of jobs Flow accepted). */
  ownerSpentSince(owner: string, since: number): number {
    const r = this.db.prepare("SELECT COALESCE(SUM(COALESCE(charged, price, estimate)), 0) AS s FROM jobs WHERE owner = ? AND submitted_at >= ?").get(owner, since) as { s: number };
    return r.s;
  }

  updateJob(id: string, patch: JobPatch): void {
    // Every stage change records when it started (spec §5.5).
    if (patch.stage !== undefined && patch.stageAt === undefined) patch = { ...patch, stageAt: patch.updatedAt ?? Date.now() };
    const keys = Object.keys(patch) as (keyof JobPatch)[];
    if (!keys.length) return;
    const sets = keys.map((k) => `${JOB_COLUMNS[k]} = ?`).join(", ");
    const values = keys.map((k) => {
      const v = patch[k];
      return k === "flow" ? (v ? JSON.stringify(v) : null) : (v ?? null);
    });
    this.db.prepare(`UPDATE jobs SET ${sets} WHERE id = ?`).run(...(values as (string | number | null)[]), id);
  }

  deleteJobs(ids: string[]): void {
    const del = this.db.prepare("DELETE FROM jobs WHERE id = ? AND status <> 'running'");
    this.db.exec("BEGIN");
    try {
      for (const id of ids) del.run(id);
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  // ───────────────────────── outputs & assets ─────────────────────────

  insertOutput(o: OutputRecord): void {
    this.db
      .prepare(
        `INSERT INTO outputs (id, job_id, idx, kind, file, bytes, sha256, mime, media_id, created_at, project_id, width, height, duration_ms, variant, favorite)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(o.id, o.jobId, o.index, o.kind, o.file, o.bytes, o.sha256, o.mime, o.mediaId, o.createdAt, o.projectId ?? null, o.width ?? null, o.height ?? null, o.durationMs ?? null, o.variant ?? "original", o.favorite ? 1 : 0);
  }

  private toOutput(r: OutputRow): OutputRecord {
    return {
      id: r.id,
      jobId: r.job_id,
      index: r.idx,
      kind: r.kind === "video" ? "video" : "image",
      file: r.file,
      bytes: r.bytes,
      sha256: r.sha256,
      mime: r.mime,
      mediaId: r.media_id,
      createdAt: r.created_at,
      projectId: r.project_id,
      width: r.width,
      height: r.height,
      durationMs: r.duration_ms,
      variant: (VARIANTS.has(r.variant) ? r.variant : "original") as OutputVariant,
      favorite: r.favorite === 1,
      deletedAt: r.deleted_at,
      logoState: r.logo_state && LOGO_STATES.has(r.logo_state) ? (r.logo_state as LogoState) : null,
      logoNote: r.logo_note ?? null,
      originalFile: r.original_file ?? null,
    };
  }

  /** "去除 Gemini 水印": where this output stands; `null` state clears it. */
  setOutputLogo(id: string, state: LogoState | null, note: string | null) {
    this.db.prepare("UPDATE outputs SET logo_state = ?, logo_note = ? WHERE id = ?").run(state, note, id);
  }

  /** The cleaned copy took the output's place; the original Flow file is kept at `originalFile`. */
  replaceOutputFile(id: string, f: { bytes: number; sha256: string; originalFile: string; note: string | null }) {
    this.db.prepare("UPDATE outputs SET bytes = ?, sha256 = ?, original_file = ?, logo_state = 'removed', logo_note = ? WHERE id = ?").run(f.bytes, f.sha256, f.originalFile, f.note, id);
  }

  /** Videos whose logo removal was cut short (app closed): picked up again at start. */
  pendingLogoOutputs(): OutputRecord[] {
    const rows = this.db.prepare("SELECT * FROM outputs WHERE logo_state = 'pending' AND deleted_at IS NULL ORDER BY created_at").all() as OutputRow[];
    return rows.map((r) => this.toOutput(r));
  }

  /** Library page: newest first, removed files excluded; cursor = `createdAt:id` of the last row seen. */
  listOutputs(opts: { limit: number; before?: { createdAt: number; id: string } | undefined; kind?: FlowKind | undefined; favorite?: boolean | undefined }): OutputRecord[] {
    const where = ["deleted_at IS NULL"];
    const args: (string | number)[] = [];
    if (opts.kind) {
      where.push("kind = ?");
      args.push(opts.kind);
    }
    if (opts.favorite) where.push("favorite = 1");
    if (opts.before) {
      where.push("(created_at < ? OR (created_at = ? AND id < ?))");
      args.push(opts.before.createdAt, opts.before.createdAt, opts.before.id);
    }
    const rows = this.db.prepare(`SELECT * FROM outputs WHERE ${where.join(" AND ")} ORDER BY created_at DESC, id DESC LIMIT ?`).all(...args, opts.limit) as OutputRow[];
    return rows.map((r) => this.toOutput(r));
  }

  /** Library outputs owned by a given API key (newest first, removed files excluded). */
  outputsOfOwner(
    owner: string,
    opts: { limit: number; before?: { createdAt: number; id: string } | undefined; kind?: FlowKind | undefined; favorite?: boolean | undefined; jobId?: string | undefined },
  ): OutputRecord[] {
    const where = ["j.owner = ?", "o.deleted_at IS NULL"];
    const args: (string | number)[] = [owner];
    if (opts.kind) {
      where.push("o.kind = ?");
      args.push(opts.kind);
    }
    if (opts.favorite !== undefined) {
      where.push("o.favorite = ?");
      args.push(opts.favorite ? 1 : 0);
    }
    if (opts.jobId) {
      where.push("o.job_id = ?");
      args.push(opts.jobId);
    }
    if (opts.before) {
      where.push("(o.created_at < ? OR (o.created_at = ? AND o.id < ?))");
      args.push(opts.before.createdAt, opts.before.createdAt, opts.before.id);
    }
    const rows = this.db
      .prepare(`SELECT o.* FROM outputs o JOIN jobs j ON j.id = o.job_id WHERE ${where.join(" AND ")} ORDER BY o.created_at DESC, o.id DESC LIMIT ?`)
      .all(...args, opts.limit) as OutputRow[];
    return rows.map((r) => this.toOutput(r));
  }

  setOutputFavorite(id: string, favorite: boolean) {
    this.db.prepare("UPDATE outputs SET favorite = ? WHERE id = ?").run(favorite ? 1 : 0, id);
  }

  /** The file was removed from this machine; the row stays so follow-ups and history keep their links. */
  markOutputDeleted(id: string, at: number) {
    this.db.prepare("UPDATE outputs SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL").run(at, id);
  }

  /**
   * "从 Flow 重新下载": a removed file of this job/index comes back under its old row (same id, so follow-ups keep
   * their link). Returns false when there is no such removed row (a new one is inserted instead).
   */
  reviveOutput(o: Pick<OutputRecord, "jobId" | "index" | "mediaId" | "file" | "bytes" | "sha256" | "mime" | "createdAt">): boolean {
    const r = this.db
      .prepare("UPDATE outputs SET file = ?, bytes = ?, sha256 = ?, mime = ?, created_at = ?, deleted_at = NULL, logo_state = NULL, logo_note = NULL, original_file = NULL WHERE job_id = ? AND idx = ? AND media_id = ? AND deleted_at IS NOT NULL")
      .run(o.file, o.bytes, o.sha256, o.mime, o.createdAt, o.jobId, o.index, o.mediaId);
    return Number(r.changes) > 0;
  }

  /** "我有权使用此视频" for a staged asset (kept once set). */
  confirmAssetRights(token: string, at: number): boolean {
    const r = this.db.prepare("UPDATE assets SET rights_confirmed_at = COALESCE(rights_confirmed_at, ?) WHERE token = ?").run(at, token);
    return Number(r.changes) > 0;
  }

  setOutputMeta(id: string, meta: { width: number | null; height: number | null; durationMs: number | null }) {
    this.db.prepare("UPDATE outputs SET width = ?, height = ?, duration_ms = ? WHERE id = ?").run(meta.width, meta.height, meta.durationMs, id);
  }

  outputsFor(jobIds: string[]): OutputRecord[] {
    if (!jobIds.length) return [];
    const rows = this.db.prepare("SELECT * FROM outputs WHERE job_id IN (SELECT value FROM json_each(?)) ORDER BY job_id, idx").all(JSON.stringify(jobIds)) as OutputRow[];
    return rows.map((r) => this.toOutput(r));
  }

  getOutput(id: string): OutputRecord | null {
    const r = this.db.prepare("SELECT * FROM outputs WHERE id = ?").get(id) as OutputRow | undefined;
    return r ? this.toOutput(r) : null;
  }

  /** Same content = same token: a re-pick keeps the first record but may add the rights confirmation. */
  upsertAsset(a: AssetRecord): void {
    this.db
      .prepare(
        `INSERT INTO assets (token, name, file, bytes, created_at, kind, mime, duration_ms, rights_confirmed_at, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET name = excluded.name, rights_confirmed_at = COALESCE(assets.rights_confirmed_at, excluded.rights_confirmed_at),
           duration_ms = COALESCE(assets.duration_ms, excluded.duration_ms), mime = COALESCE(assets.mime, excluded.mime)`,
      )
      .run(a.token, a.name, a.file, a.bytes, a.createdAt, a.kind ?? "image", a.mime ?? null, a.durationMs ?? null, a.rightsConfirmedAt ?? null, a.source ?? "picked");
  }

  getAsset(token: string): AssetRecord | null {
    const r = this.db.prepare("SELECT * FROM assets WHERE token = ?").get(token) as AssetRow | undefined;
    return r
      ? {
          token: r.token,
          name: r.name,
          file: r.file,
          bytes: r.bytes,
          createdAt: r.created_at,
          kind: r.kind === "video" ? "video" : "image",
          mime: r.mime,
          durationMs: r.duration_ms,
          rightsConfirmedAt: r.rights_confirmed_at,
          source: (ASSET_SOURCES.has(r.source) ? r.source : "picked") as AssetSource,
        }
      : null;
  }

  // ───────────────────────── Flow uploads, projects, characters ─────────────────────────

  /** Flow media id of a file already uploaded into that project of that profile (uploaded once per project). */
  getUpload(token: string, profileId: string, projectId: string): string | null {
    return this.getUploadRef(token, profileId, projectId)?.mediaId ?? null;
  }

  /** Flow's media and item (an uploaded video's edit view is `/edit/<itemId>`) of an earlier upload. */
  getUploadRef(token: string, profileId: string, projectId: string): { mediaId: string; itemId: string | null } | null {
    const r = this.db.prepare("SELECT flow_media_id, flow_item_id FROM asset_uploads WHERE asset_token = ? AND profile_id = ? AND project_id = ?").get(token, profileId, projectId) as { flow_media_id: string; flow_item_id: string | null } | undefined;
    return r ? { mediaId: r.flow_media_id, itemId: r.flow_item_id } : null;
  }

  putUpload(token: string, profileId: string, projectId: string, flowMediaId: string, at: number, flowItemId: string | null = null) {
    this.db
      .prepare(
        "INSERT INTO asset_uploads (asset_token, profile_id, project_id, flow_media_id, flow_item_id, uploaded_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET flow_media_id = excluded.flow_media_id, flow_item_id = excluded.flow_item_id, uploaded_at = excluded.uploaded_at",
      )
      .run(token, profileId, projectId, flowMediaId, flowItemId, at);
  }

  forgetUpload(token: string, profileId: string, projectId: string) {
    this.db.prepare("DELETE FROM asset_uploads WHERE asset_token = ? AND profile_id = ? AND project_id = ?").run(token, profileId, projectId);
  }

  forgetUploads(profileId: string, projectId: string) {
    this.db.prepare("DELETE FROM asset_uploads WHERE profile_id = ? AND project_id = ?").run(profileId, projectId);
  }

  projectsOf(profileId: string): FlowProject[] {
    const rows = this.db.prepare("SELECT * FROM flow_projects WHERE profile_id = ? ORDER BY created_at").all(profileId) as ProjectRow[];
    return rows.map((r) => ({
      profileId: r.profile_id,
      flowProjectId: r.flow_project_id,
      role: (r.role === "store" ? "store" : "work") as ProjectRole,
      title: r.title,
      localDay: r.local_day,
      appItems: r.app_items,
      createdAt: r.created_at,
      retiredAt: r.retired_at,
    }));
  }

  addProject(p: FlowProject) {
    this.db
      .prepare("INSERT INTO flow_projects (profile_id, flow_project_id, role, title, local_day, app_items, created_at, retired_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(p.profileId, p.flowProjectId, p.role, p.title, p.localDay, p.appItems, p.createdAt, p.retiredAt);
  }

  retireProject(profileId: string, flowProjectId: string, at: number) {
    this.db.prepare("UPDATE flow_projects SET retired_at = ? WHERE profile_id = ? AND flow_project_id = ? AND retired_at IS NULL").run(at, profileId, flowProjectId);
  }

  renameProject(profileId: string, flowProjectId: string, title: string) {
    this.db.prepare("UPDATE flow_projects SET title = ? WHERE profile_id = ? AND flow_project_id = ?").run(title, profileId, flowProjectId);
  }

  countProjectItems(profileId: string, flowProjectId: string, n: number) {
    this.db.prepare("UPDATE flow_projects SET app_items = app_items + ? WHERE profile_id = ? AND flow_project_id = ?").run(n, profileId, flowProjectId);
  }

  private toCharacter(r: CharacterRow): CharacterRecord {
    return {
      id: r.id,
      name: r.name,
      personality: r.personality,
      portrait: r.portrait_token,
      body: r.body_token,
      voice: parseVoice(r.voice),
      contentHash: r.content_hash,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
    };
  }

  /** Characters, oldest first; deleted ones only when asked (jobs still name them). */
  listCharacters(includeDeleted = false): CharacterRecord[] {
    const rows = this.db.prepare(`SELECT * FROM characters ${includeDeleted ? "" : "WHERE deleted_at IS NULL"} ORDER BY created_at, rowid`).all() as CharacterRow[];
    return rows.map((r) => this.toCharacter(r));
  }

  getCharacter(id: string): CharacterRecord | null {
    const r = this.db.prepare("SELECT * FROM characters WHERE id = ?").get(id) as CharacterRow | undefined;
    return r ? this.toCharacter(r) : null;
  }

  /** Insert or update; a new content hash marks every build of it stale (spec §5.3). */
  saveCharacter(c: Omit<CharacterRecord, "deletedAt">) {
    this.db.exec("BEGIN");
    try {
      const prev = this.db.prepare("SELECT content_hash FROM characters WHERE id = ?").get(c.id) as { content_hash: string } | undefined;
      this.db
        .prepare(
          `INSERT INTO characters (id, name, personality, portrait_token, body_token, voice, content_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, personality = excluded.personality, portrait_token = excluded.portrait_token, body_token = excluded.body_token,
             voice = excluded.voice, content_hash = excluded.content_hash, updated_at = excluded.updated_at`,
        )
        .run(c.id, c.name, c.personality, c.portrait, c.body, JSON.stringify(c.voice), c.contentHash, c.createdAt, c.updatedAt);
      if (prev && prev.content_hash !== c.contentHash) this.db.prepare("UPDATE character_bindings SET state = 'stale' WHERE character_id = ? AND state = 'ready'").run(c.id);
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  /** Hidden from the app; Flow's copies are never deleted (spec §5.3). */
  deleteCharacter(id: string, at: number) {
    this.db.prepare("UPDATE characters SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL").run(at, id);
  }

  bindingsOf(filter: { characterId?: string; profileId?: string }): BindingRecord[] {
    const where: string[] = [];
    const args: string[] = [];
    if (filter.characterId) {
      where.push("character_id = ?");
      args.push(filter.characterId);
    }
    if (filter.profileId) {
      where.push("profile_id = ?");
      args.push(filter.profileId);
    }
    const rows = this.db.prepare(`SELECT * FROM character_bindings ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY synced_at`).all(...args) as BindingRow[];
    return rows.map((r) => ({
      characterId: r.character_id,
      profileId: r.profile_id,
      projectId: r.project_id,
      flowCharacterRef: r.flow_character_ref,
      flowVoiceRef: r.flow_voice_ref,
      contentHash: r.content_hash,
      state: (["ready", "stale", "failed"].includes(r.state) ? r.state : "failed") as BindingRowState,
      error: r.error,
      syncedAt: r.synced_at,
    }));
  }

  putBinding(b: BindingRecord) {
    this.db
      .prepare(
        `INSERT INTO character_bindings (character_id, profile_id, project_id, flow_character_ref, flow_voice_ref, content_hash, state, error, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT DO UPDATE SET flow_character_ref = excluded.flow_character_ref, flow_voice_ref = excluded.flow_voice_ref, content_hash = excluded.content_hash,
           state = excluded.state, error = excluded.error, synced_at = excluded.synced_at`,
      )
      .run(b.characterId, b.profileId, b.projectId, b.flowCharacterRef, b.flowVoiceRef, b.contentHash, b.state, b.error, b.syncedAt);
  }

  getVoicePreview(configHash: string): string | null {
    const r = this.db.prepare("SELECT path FROM voice_previews WHERE config_hash = ?").get(configHash) as { path: string } | undefined;
    return r?.path ?? null;
  }

  putVoicePreview(configHash: string, file: string, at: number) {
    this.db.prepare("INSERT INTO voice_previews (config_hash, path, created_at) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET path = excluded.path, created_at = excluded.created_at").run(configHash, file, at);
  }

  // ───────────────────────── API keys ─────────────────────────

  private toKey(r: ApiKeyRow): ApiKeyRecord {
    const scopes = parseJson(r.scopes);
    return {
      id: r.id,
      name: r.name,
      prefix: r.prefix,
      sha256: r.sha256,
      scopes: Array.isArray(scopes) ? scopes.filter((x): x is ApiScope => x === "read" || x === "generate" || x === "characters") : [],
      dailyCap: r.daily_cap,
      createdAt: r.created_at,
      lastUsedAt: r.last_used_at,
      revokedAt: r.revoked_at,
      remote: r.remote === 1,
    };
  }

  /** The secret key itself is never stored — only its SHA-256. */
  addApiKey(k: ApiKeyRecord) {
    this.db
      .prepare("INSERT INTO api_keys (id, name, prefix, sha256, scopes, daily_cap, created_at, last_used_at, revoked_at, remote) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(k.id, k.name, k.prefix, k.sha256, JSON.stringify(k.scopes), k.dailyCap, k.createdAt, k.lastUsedAt, k.revokedAt, k.remote ? 1 : 0);
  }

  listApiKeys(): ApiKeyRecord[] {
    return (this.db.prepare("SELECT * FROM api_keys ORDER BY created_at").all() as ApiKeyRow[]).map((r) => this.toKey(r));
  }

  apiKeyByHash(sha256: string): ApiKeyRecord | null {
    const r = this.db.prepare("SELECT * FROM api_keys WHERE sha256 = ?").get(sha256) as ApiKeyRow | undefined;
    return r ? this.toKey(r) : null;
  }

  updateApiKey(id: string, patch: { name?: string; scopes?: ApiScope[]; dailyCap?: number }) {
    const k = this.db.prepare("SELECT * FROM api_keys WHERE id = ?").get(id) as ApiKeyRow | undefined;
    if (!k) return;
    this.db
      .prepare("UPDATE api_keys SET name = ?, scopes = ?, daily_cap = ? WHERE id = ?")
      .run(patch.name ?? k.name, patch.scopes ? JSON.stringify(patch.scopes) : k.scopes, patch.dailyCap ?? k.daily_cap, id);
  }

  revokeApiKey(id: string, at: number) {
    this.db.prepare("UPDATE api_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").run(at, id);
    // A revoked key's OAuth connections die with it (AC-OAU-06).
    this.db.prepare("UPDATE oauth_grants SET revoked_at = ? WHERE key_id = ? AND revoked_at IS NULL").run(at, id);
  }

  setApiKeyRemote(id: string, remote: boolean) {
    this.db.prepare("UPDATE api_keys SET remote = ? WHERE id = ?").run(remote ? 1 : 0, id);
  }

  touchApiKey(id: string, at: number) {
    this.db.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").run(at, id);
  }

  /** Appends one request; keeps 7 days and at most 5,000 rows. */
  addAudit(a: ApiAuditRecord) {
    this.db.prepare("INSERT INTO api_audit (ts, key_id, transport, method, route, status, ms, remote, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(a.ts, a.keyId, a.transport, a.method, a.route, a.status, a.ms, a.remote ? 1 : 0, a.ip ?? null);
    this.db.prepare("DELETE FROM api_audit WHERE ts < ?").run(a.ts - API_AUDIT_KEEP_MS);
    this.db.prepare("DELETE FROM api_audit WHERE id <= (SELECT id FROM api_audit ORDER BY id DESC LIMIT 1 OFFSET ?)").run(API_AUDIT_MAX_ROWS);
  }

  /** Newest first, only rows inside the 7-day window (old rows are pruned on write, so a quiet app could still hold some). */
  listAudit(limit = 200, now = Date.now()): ApiAuditRecord[] {
    const rows = this.db.prepare("SELECT * FROM api_audit WHERE ts >= ? ORDER BY id DESC LIMIT ?").all(now - API_AUDIT_KEEP_MS, limit) as { ts: number; key_id: string | null; transport: string; method: string; route: string; status: number; ms: number; remote: number; ip: string | null }[];
    return rows.map((r) => ({ ts: r.ts, keyId: r.key_id, transport: r.transport === "mcp" ? "mcp" : r.transport === "oauth" ? "oauth" : "rest", method: r.method, route: r.route, status: r.status, ms: r.ms, remote: r.remote === 1, ip: r.ip }));
  }

  // ───────────────────────── OAuth (build 2.3) ─────────────────────────

  private toClient(r: OAuthClientRow): OAuthClientRecord {
    const uris = parseJson(r.redirect_uris);
    return { id: r.id, name: r.name, redirectUris: Array.isArray(uris) ? uris.filter((u): u is string => typeof u === "string") : [], createdAt: r.created_at, grantedAt: r.granted_at };
  }

  addOAuthClient(c: OAuthClientRecord) {
    this.db.prepare("INSERT INTO oauth_clients (id, name, redirect_uris, created_at, granted_at) VALUES (?, ?, ?, ?, ?)").run(c.id, c.name, JSON.stringify(c.redirectUris), c.createdAt, c.grantedAt);
  }

  getOAuthClient(id: string): OAuthClientRecord | null {
    const r = this.db.prepare("SELECT * FROM oauth_clients WHERE id = ?").get(id) as OAuthClientRow | undefined;
    return r ? this.toClient(r) : null;
  }

  countOAuthClients(): number {
    return (this.db.prepare("SELECT COUNT(*) AS n FROM oauth_clients").get() as { n: number }).n;
  }

  /** Clients never approved and older than `before` (AC-OAU-03: pruned before a registration is refused). */
  pruneOAuthClients(before: number): number {
    return Number(this.db.prepare("DELETE FROM oauth_clients WHERE granted_at IS NULL AND created_at < ?").run(before).changes);
  }

  markOAuthClientGranted(id: string, at: number) {
    this.db.prepare("UPDATE oauth_clients SET granted_at = ? WHERE id = ?").run(at, id);
  }

  private toGrant(r: OAuthGrantRow): OAuthGrantRecord {
    const scopes = parseJson(r.scopes);
    return {
      id: r.id,
      clientId: r.client_id,
      keyId: r.key_id,
      scopes: Array.isArray(scopes) ? scopes.filter((x): x is ApiScope => x === "read" || x === "generate" || x === "characters") : [],
      redirectUri: r.redirect_uri,
      accessSha256: r.access_sha256,
      accessExpires: r.access_expires,
      refreshSha256: r.refresh_sha256,
      refreshExpires: r.refresh_expires,
      prevRefreshSha256: r.prev_refresh_sha256,
      prevRefreshUntil: r.prev_refresh_until,
      createdAt: r.created_at,
      lastUsedAt: r.last_used_at,
      revokedAt: r.revoked_at,
    };
  }

  addOAuthGrant(g: OAuthGrantRecord) {
    this.db
      .prepare(
        `INSERT INTO oauth_grants (id, client_id, key_id, scopes, redirect_uri, access_sha256, access_expires, refresh_sha256, refresh_expires, prev_refresh_sha256, prev_refresh_until, created_at, last_used_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(g.id, g.clientId, g.keyId, JSON.stringify(g.scopes), g.redirectUri, g.accessSha256, g.accessExpires, g.refreshSha256, g.refreshExpires, g.prevRefreshSha256, g.prevRefreshUntil, g.createdAt, g.lastUsedAt, g.revokedAt);
  }

  getOAuthGrant(id: string): OAuthGrantRecord | null {
    const r = this.db.prepare("SELECT * FROM oauth_grants WHERE id = ?").get(id) as OAuthGrantRow | undefined;
    return r ? this.toGrant(r) : null;
  }

  grantByAccess(sha256: string): OAuthGrantRecord | null {
    const r = this.db.prepare("SELECT * FROM oauth_grants WHERE access_sha256 = ?").get(sha256) as OAuthGrantRow | undefined;
    return r ? this.toGrant(r) : null;
  }

  /** The grant whose current refresh token — or previous one still inside its grace window — has this digest. */
  grantByRefresh(sha256: string): { grant: OAuthGrantRecord; previous: boolean } | null {
    const cur = this.db.prepare("SELECT * FROM oauth_grants WHERE refresh_sha256 = ?").get(sha256) as OAuthGrantRow | undefined;
    if (cur) return { grant: this.toGrant(cur), previous: false };
    const prev = this.db.prepare("SELECT * FROM oauth_grants WHERE prev_refresh_sha256 = ?").get(sha256) as OAuthGrantRow | undefined;
    return prev ? { grant: this.toGrant(prev), previous: true } : null;
  }

  /** Rotation (AC-OAU-05): new access + refresh, the old refresh stays valid until `prevUntil`. */
  rotateOAuthGrant(id: string, t: { accessSha256: string; accessExpires: number; refreshSha256: string; refreshExpires: number; prevRefreshSha256: string | null; prevRefreshUntil: number | null; at: number }) {
    this.db
      .prepare("UPDATE oauth_grants SET access_sha256 = ?, access_expires = ?, refresh_sha256 = ?, refresh_expires = ?, prev_refresh_sha256 = ?, prev_refresh_until = ?, last_used_at = ? WHERE id = ? AND revoked_at IS NULL")
      .run(t.accessSha256, t.accessExpires, t.refreshSha256, t.refreshExpires, t.prevRefreshSha256, t.prevRefreshUntil, t.at, id);
  }

  touchOAuthGrant(id: string, at: number) {
    this.db.prepare("UPDATE oauth_grants SET last_used_at = ? WHERE id = ?").run(at, id);
  }

  revokeOAuthGrant(id: string, at: number) {
    this.db.prepare("UPDATE oauth_grants SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").run(at, id);
  }

  /** Active connections (not revoked, refresh not expired), newest first. */
  listOAuthGrants(now: number): { grant: OAuthGrantRecord; client: OAuthClientRecord | null }[] {
    const rows = this.db.prepare("SELECT * FROM oauth_grants WHERE revoked_at IS NULL AND refresh_expires > ? ORDER BY created_at DESC").all(now) as OAuthGrantRow[];
    return rows.map((r) => {
      const g = this.toGrant(r);
      return { grant: g, client: this.getOAuthClient(g.clientId) };
    });
  }

  /** Drops grants revoked or expired more than a day ago, so the table stays small. */
  pruneOAuthGrants(now: number) {
    this.db.prepare("DELETE FROM oauth_grants WHERE (revoked_at IS NOT NULL AND revoked_at < ?) OR refresh_expires < ?").run(now - 86_400_000, now - 86_400_000);
  }

  // ───────────────────────── vault secrets (build 2.3) ─────────────────────────

  /** A small secret encrypted with the OS vault; throws (fail closed) when the vault is unavailable. */
  putSecret(name: string, plain: string, at: number) {
    const blob = this.vault.encrypt(plain);
    this.db.prepare("INSERT INTO secrets (name, blob, updated_at) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET blob = excluded.blob, updated_at = excluded.updated_at").run(name, blob, at);
  }

  /** Null when absent or not decryptable on this machine. */
  getSecret(name: string): string | null {
    const r = this.db.prepare("SELECT blob FROM secrets WHERE name = ?").get(name) as { blob: Uint8Array } | undefined;
    if (!r) return null;
    try {
      return this.vault.decrypt(r.blob);
    } catch {
      return null;
    }
  }

  hasSecret(name: string): boolean {
    return !!this.db.prepare("SELECT 1 FROM secrets WHERE name = ?").get(name);
  }

  deleteSecret(name: string) {
    this.db.prepare("DELETE FROM secrets WHERE name = ?").run(name);
  }

  getApiKey(id: string): ApiKeyRecord | null {
    const r = this.db.prepare("SELECT * FROM api_keys WHERE id = ?").get(id) as ApiKeyRow | undefined;
    return r ? this.toKey(r) : null;
  }

  /** An asset staged through the API belongs to the key that sent it (content-addressed, so several may own it). */
  addAssetOwner(token: string, owner: string, at: number) {
    this.db.prepare("INSERT OR IGNORE INTO asset_owners (asset_token, owner, created_at) VALUES (?, ?, ?)").run(token, owner, at);
  }

  assetOwnedBy(token: string, owner: string): boolean {
    return !!this.db.prepare("SELECT 1 FROM asset_owners WHERE asset_token = ? AND owner = ?").get(token, owner);
  }

  /** Jobs per status (cheap: the local API's status endpoint must answer fast with a long queue, AC-API-14). */
  jobCounts(): Record<JobStatus, number> {
    const out: Record<JobStatus, number> = { queued: 0, running: 0, done: 0, failed: 0, cancelled: 0 };
    for (const r of this.db.prepare("SELECT status, COUNT(*) AS n FROM jobs GROUP BY status").all() as { status: JobStatus; n: number }[]) out[r.status] = r.n;
    return out;
  }

  /**
   * Credits an owner has committed since `since`: what Flow took (or showed/was estimated) for jobs it accepted,
   * plus the estimates of the owner's jobs still waiting or running before Flow accepted them (daily key cap).
   */
  ownerCommittedSince(owner: string, since: number): { submitted: number; queued: number; running: number } {
    const s = this.db.prepare("SELECT COALESCE(SUM(COALESCE(charged, price, estimate)), 0) AS s FROM jobs WHERE owner = ? AND submitted_at >= ?").get(owner, since) as { s: number };
    // A running job that passed the last price check holds the live price it will pay (TECH-01), else its estimate.
    const rows = this.db
      .prepare("SELECT status, COALESCE(SUM(CASE WHEN status = 'running' THEN COALESCE(price, estimate) ELSE estimate END), 0) AS s FROM jobs WHERE owner = ? AND submitted_at IS NULL AND status IN ('queued','running') GROUP BY status")
      .all(owner) as { status: string; s: number }[];
    const of = (st: string) => rows.find((r) => r.status === st)?.s ?? 0;
    return { submitted: s.s, queued: of("queued"), running: of("running") };
  }

  getMeta(key: string): string | null {
    const r = this.db.prepare("SELECT value FROM settings WHERE key = ?").get(`meta:${key}`) as { value: string } | undefined;
    return r?.value ?? null;
  }

  setMeta(key: string, value: string) {
    this.db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(`meta:${key}`, value);
  }

  getSettings(): Settings {
    const r = this.db.prepare("SELECT value FROM settings WHERE key = 'app'").get() as { value: string } | undefined;
    if (!r) return { ...DEFAULT_SETTINGS };
    try {
      return sanitizeSettings(JSON.parse(r.value) as Partial<Settings>);
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(s: Settings) {
    this.db.prepare("INSERT INTO settings (key, value) VALUES ('app', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(s));
  }
}
