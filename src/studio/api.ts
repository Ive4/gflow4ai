/**
 * The contract between the shared Flow Studio UI and whatever runs it:
 * - web preview: an in-memory demo implementation with clearly labelled sample data;
 * - Windows app: the Electron preload bridge (desktop/src/preload) talking to the main process.
 * The UI never sees proxy passwords, cookies or CDP endpoints.
 */
import type { ProxyScheme } from "./domain/proxy";
import type { AppliedNetwork, NetworkPrefs } from "./domain/network";
import type { BatchInput, FlowKind, FollowUps, JobSpec, JobStage, JobStatus, OutputVariant } from "./domain/flow";
import type { BindingState, VoiceChoice } from "./domain/character";
import type { IdentityReport } from "./domain/identity";
import type { LiveInput } from "./domain/liveInput";
import type { ApiKeyDraft, ApiScope } from "./domain/apiRules";
import type { OAuthGrantView, RemoteInput, RemoteMode, RemoteView } from "./domain/remote";
import type { LogoState } from "./domain/logo";

export type { LogoState } from "./domain/logo";
export type { ApiKeyDraft, ApiScope } from "./domain/apiRules";
export type { OAuthGrantView, RemoteInput, RemoteMode, RemoteState, RemoteView } from "./domain/remote";

export type { IdentityReport, IdentityRow, IdentityStatus } from "./domain/identity";

export type ChromeState = "stopped" | "starting" | "running" | "stopping" | "error";
/**
 * How a profile's Chrome runs:
 * - "control": Flow Studio stays connected (live screen, tabs, time zone follows the proxy);
 * - "plain": an ordinary Chrome with no control connection at all, for signing in to Google by hand —
 *   no live screen or tab list, and the clock is the machine's (only a control connection can change it).
 */
export type ChromeMode = "control" | "plain";
export type SessionState = "signed_in" | "signed_out" | "unknown";
export type GlassMode = "full" | "light" | "solid";
export type ThumbInterval = 0 | 2 | 5 | 10;

export interface ProxyCheck {
  ok: boolean;
  checkedAt: number;
  ip?: string | undefined;
  country?: string | undefined;
  countryCode?: string | undefined;
  city?: string | undefined;
  timezone?: string | undefined;
  latencyMs?: number | undefined;
  error?: string | undefined;
}

export interface ProxyView {
  scheme: ProxyScheme;
  host: string;
  port: number;
  username?: string | undefined;
  hasPassword: boolean;
  lastCheck: ProxyCheck | null;
}

export interface TabInfo {
  id: string;
  title: string;
  url: string;
  active: boolean;
}

export interface ChromeView {
  state: ChromeState;
  /** Mode of the Chrome that is starting/running/stopping; null while stopped or after an error. */
  mode: ChromeMode | null;
  startedAt: number | null;
  error: string | null;
  /** Always empty in plain mode: Flow Studio cannot see a plain Chrome's tabs. */
  tabs: TabInfo[];
  /** The controlled window sits off every screen and is watched in the app; taking control brings it back. */
  parked: boolean;
  /** Closed by the app while Flow makes a video ("light wait"); the job is still being watched. Optional for older views. */
  resting?: boolean;
}

/** Time zone / web languages Chrome presents: the profile's choice and what the last launch applied. */
export interface NetworkView {
  prefs: NetworkPrefs;
  applied: AppliedNetwork | null;
}

export interface SessionView {
  state: SessionState;
  checkedAt: number | null;
}

/** What Flow last reported for this account (read from Flow's own responses while jobs run). */
export interface FlowAccountView {
  credits: number | null;
  creditsAt: number | null;
}

export interface Profile {
  id: string;
  name: string;
  avatar: number;
  note: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  proxy: ProxyView | null;
  chrome: ChromeView;
  session: SessionView;
  network: NetworkView;
  flow: FlowAccountView;
}

export type WaitMode = "full" | "light" | "closed";

export interface Settings {
  thumbIntervalSec: ThumbInterval;
  maxRunning: number;
  glass: GlassMode;
  chromePath: string | null;
  /** Sign in to Google in a plain Chrome (no control connection), like a person opening Chrome themselves. */
  signInPlain: boolean;
  /** Highest price (credits) one job may cost; Flow's live price above it stops the job before generating. */
  jobCreditCap: number;
  /** Credits one profile may spend per local day; 0 = no daily cap. */
  dailyCreditCap: number;
  /** Open a profile's Chrome (with control) by itself when its jobs are due. */
  autoStartChrome: boolean;
  /** Pause between two jobs of the same profile. */
  pacingSec: number;
  /** Profiles generating at the same time (separate from how many Chrome may be open). */
  maxConcurrent: number;
  /** Jobs one profile may have at once (1 = one). Above 1 only while earlier jobs wait with Chrome closed. */
  jobsPerProfile: number;
  /** App-made items after which a profile's work project rolls over to a new one (also every new day). */
  workItemsLimit: number;
  /** Where results are saved; null = the default library folder. */
  libraryDir: string | null;
  /** Controlled Chrome windows open off-screen and are watched in the app (plain sign-in Chrome never is). */
  parkChrome: boolean;
  /**
   * How an accepted video job is watched until it is done (docs/build-2.1): keep Flow open (default), keep Chrome
   * with one tiny tab, or close Chrome and read the status over HTTP/2. Every failure goes back to Flow's own page
   * for the same job — never a new generation.
   */
  waitMode: WaitMode;
  /**
   * Answer Flow's "rights to use this image" question on an image upload for the user (default on). Off = the
   * profile waits for a person to answer it in the profile's Chrome.
   */
  agreeImageRights: boolean;
  /** Seconds a controlled Chrome stays open after its profile's last job (0 = keep it open). AC-RES-02. */
  chromeHoldSec: number;
  /** Minutes an unused controlled Chrome stays open before the app closes it (0 = never). AC-RES-03. */
  chromeIdleMin: number;
  /** Remove the visible Gemini logo from downloaded videos on this computer, keeping the original (default off). */
  removeLogo: boolean;
  /** Local API + MCP server on 127.0.0.1 (off by default; changed through setApiServer, not updateSettings). */
  apiEnabled: boolean;
  apiPort: number;
  /** Remote access through a Cloudflare tunnel (docs/build-2.3, off by default; changed through setRemoteAccess). */
  remoteMode: RemoteMode;
  /** Named mode: the public hostname (the token itself lives only in the vault). */
  remoteHostname: string | null;
  /** Ingress listener on 127.0.0.1 that the tunnel forwards to. */
  remotePort: number;
}

/** An API key as Settings lists it: the secret is shown once at creation and never stored. */
export interface ApiKeyView {
  id: string;
  name: string;
  /** Visible start (`fsk_7Qx2`). */
  prefix: string;
  scopes: ApiScope[];
  /** Credits per local day; 0 = no cap. */
  dailyCap: number;
  /** Credits its jobs took today plus what its waiting/running jobs are expected to take. */
  spentToday: number;
  createdAt: number;
  lastUsedAt: number | null;
  revokedAt: number | null;
  /** Accepted over the remote address too (AC-RMT-07). */
  remote: boolean;
}

export interface ApiView {
  enabled: boolean;
  port: number;
  /** The server is accepting calls on 127.0.0.1:port right now. */
  listening: boolean;
  /** Why it is not listening although enabled (port busy…). */
  error: string | null;
  keys: ApiKeyView[];
  /** Remote access through the tunnel (AC-RMT-*). */
  remote: RemoteView;
  /** Apps connected over OAuth (AC-OAU-06), newest first. */
  grants: OAuthGrantView[];
  /** Web preview: nothing listens; the switch only shows how the screen behaves. */
  simulated?: boolean | undefined;
}

/** One line of the API call log (no bodies, prompts or ids — AC-API-15). */
export interface ApiAuditView {
  ts: number;
  keyName: string | null;
  transport: "rest" | "mcp" | "oauth";
  /** Came in over the remote address (AC-RMT-10). */
  remote: boolean;
  /** Masked caller IP for remote calls (`203.0.•••.•5`). */
  ip: string | null;
  method: string;
  route: string;
  status: number;
  ms: number;
}

export interface NewApiKey {
  /** The full key — shown once, never readable again. */
  key: string;
  view: ApiKeyView;
}

export interface Environment {
  mode: "demo" | "desktop";
  version: string;
  platform: string;
  chrome: { found: boolean; path: string | null; version: string | null };
  vault: { available: boolean };
  dataDir: string | null;
  libraryDir: string | null;
  /** This build ships the logo-removal engine ("Remove Gemini logo"). */
  logoEngine?: boolean | undefined;
  /** Path to the bundled `mcp-stdio.mjs` bridge script (desktop only; null in demo). */
  mcpStdioPath?: string | null | undefined;
}

export interface JobOutput {
  id: string;
  index: number;
  kind: FlowKind;
  name: string;
  bytes: number;
  /** fsmedia:// URL in the app, a sample image in the web preview. */
  url: string;
  /** Web preview only: a still for a sample video (the app plays the real file). */
  poster?: string | undefined;
  favorite?: boolean | undefined;
  /** Original, an upscaled copy, an extended scene or an edit. */
  variant?: OutputVariant | undefined;
  width?: number | null | undefined;
  height?: number | null | undefined;
  durationMs?: number | null | undefined;
  /** What Flow offers next for this output (extend / edit / upscaled copy), decided by the main process. */
  followUps?: FollowUps | undefined;
  /** Flow still has the item (the app knows its project/item), so it can be opened or downloaded again. */
  inFlow?: boolean | undefined;
  /** Visible logo removal ("Remove Gemini logo"); absent when the setting was off. */
  logo?: { state: LogoState; note: string | null; hasOriginal: boolean } | undefined;
}

/** Where a job came from: the Studio box, a multi-prompt send, the local API/MCP, or a character sync. */
export type JobOrigin = "studio" | "batch" | "api" | "mcp" | "sync";

export interface JobView {
  id: string;
  batchId: string;
  /** Profile running/assigned to it; null = waiting for any free profile of `pool`. */
  profileId: string | null;
  pool: string[];
  pinned: boolean;
  spec: JobSpec;
  status: JobStatus;
  stage: JobStage | null;
  /** Why the job waits, or what the current stage is doing. */
  note: string | null;
  error: string | null;
  errorCode: string | null;
  estimate: number;
  /** Price Flow showed right before generating. */
  price: number | null;
  /** Credits Flow took for it (null until it reached Flow). */
  charged: number | null;
  creditsAfter: number | null;
  attempts: number;
  createdAt: number;
  startedAt: number | null;
  submittedAt: number | null;
  finishedAt: number | null;
  outputs: JobOutput[];
  /** Expected outputs once Flow accepted the job. */
  expected: number;
  /** Retrying only finishes the download (no new credits). */
  resumable: boolean;
  /** Submit outcome unknown (app closed mid-submit): check Flow before retrying. */
  uncertain: boolean;
  /** Flow finished and every output is saved: a retry is a new, paid generation and needs confirmation. */
  paidRetry?: boolean | undefined;
  /** Library item an extend/edit/upscale job was made from. */
  parentOutputId?: string | null | undefined;
  origin?: JobOrigin | undefined;
  /** Name of the API key that sent it (API/MCP jobs). */
  ownerLabel?: string | null | undefined;
  /** Sync jobs: the characters being built. */
  characterIds?: string[] | undefined;
}

/** A paid follow-up on a finished video: extend it (Veo) or change it with a prompt (Omni). */
export interface FollowUpInput {
  kind: "extend" | "edit";
  prompt: string;
}

export interface QueueView {
  paused: boolean;
  /** Profile id → job running now. */
  active: Record<string, string>;
  /** Profile id → why its jobs are held (signed out, unusual activity…); released by the user. */
  holds: Record<string, string>;
  /** Queued job id → why it is not starting now (from the last scheduling pass). */
  waiting?: Record<string, string> | undefined;
}

export interface AssetView {
  token: string;
  name: string;
  bytes: number;
  url: string;
}

/** A video from this machine staged for "Edit video" (format, size and length checked by `checkEditVideo`). */
export interface VideoAssetView extends AssetView {
  durationMs: number | null;
  /** "I have the right to use this video" was confirmed for this file. */
  rightsConfirmed: boolean;
}

/** A local character (the source of truth; Flow only holds per-profile builds of it). */
export interface CharacterView {
  id: string;
  name: string;
  personality: string;
  portrait: AssetView;
  body: AssetView | null;
  voice: VoiceChoice;
  contentHash: string;
  createdAt: number;
  updatedAt: number;
  /** Profile id → state of the build in that profile's Flow. Missing = "Not built". */
  bindings: Record<string, BindingState>;
  /** Profile id → why the last build failed. */
  bindingErrors?: Record<string, string> | undefined;
}

export interface CharacterInput {
  name: string;
  personality: string;
  /** Asset tokens of staged images. */
  portrait: string | null;
  body: string | null;
  voice: VoiceChoice;
}

export interface Snapshot {
  profiles: Profile[];
  settings: Settings;
  env: Environment;
  jobs: JobView[];
  /** Older jobs exist on this machine beyond `jobs` (load them with `loadOlderJobs`). */
  jobsMore: boolean;
  queue: QueueView;
  characters: CharacterView[];
  api: ApiView;
}

export type ProxyChange = { mode: "keep" } | { mode: "none" } | { mode: "set"; raw: string };

export interface ProfileInput {
  name: string;
  avatar: number;
  note: string;
  proxy: ProxyChange;
  /** Omitted = keep (update) or defaults (create). */
  network?: NetworkPrefs | undefined;
}

export interface Frame {
  profileId: string;
  tabId: string | null;
  /** data: or blob: URL of a JPEG/WebP screenshot */
  src: string;
  at: number;
  width: number;
  height: number;
}

export type ProxyCheckTarget = { profileId: string } | { raw: string };

export interface StudioApi {
  /** Latest snapshot, or null before the first load finished. */
  getSnapshot(): Snapshot | null;
  subscribe(listener: () => void): () => void;
  load(): Promise<Snapshot>;

  createProfile(input: ProfileInput): Promise<Profile>;
  updateProfile(id: string, input: ProfileInput): Promise<Profile>;
  deleteProfile(id: string): Promise<void>;

  checkProxy(target: ProxyCheckTarget): Promise<ProxyCheck>;

  /** `mode` defaults to "control". */
  startChrome(id: string, opts?: { url?: string; mode?: ChromeMode }): Promise<void>;
  stopChrome(id: string): Promise<void>;
  /** Brings the profile's real Chrome window to the front (back onto the screen when parked) so the user can operate it. */
  focusChrome(id: string): Promise<void>;
  /** Moves a controlled Chrome window off the screen again; the app keeps showing it live. */
  parkChrome(id: string): Promise<void>;
  /**
   * Controls a controlled Chrome from the live view (click, scroll, keys, text) without bringing the window out.
   * Refused while a generation job drives the profile. Absent = the view is watch-only.
   */
  sendInput?(id: string, input: LiveInput): Promise<void>;
  openUrl(id: string, url: string, opts?: { newTab?: boolean }): Promise<void>;
  /**
   * "Identity check": a fresh proxy check plus a throw-away background tab in the profile's controlled Chrome that
   * reads the IP websites see, the page's clock and languages, and WebRTC candidates; compared with the profile.
   */
  checkIdentity(id: string): Promise<IdentityReport>;
  activateTab(id: string, tabId: string): Promise<void>;
  closeTab(id: string, tabId: string): Promise<void>;
  /**
   * Re-reads whether the profile looks signed in: from the running Chrome in control mode, otherwise from the
   * profile's saved cookie names on disk (only possible while no Chrome holds them).
   */
  refreshSession(id: string): Promise<SessionState>;

  subscribeFrames(listener: (frame: Frame) => void): () => void;
  getFrame(id: string): Frame | null;
  /** Viewer open on one profile: capture it faster; null returns to the normal interval. */
  setLiveFocus(id: string | null): void;

  /** Arranges every running Chrome window in a grid over the screen; resolves to how many were moved. */
  tileWindows?(): Promise<number>;

  updateSettings(patch: Partial<Settings>): Promise<Settings>;
  pickChromePath?(): Promise<string | null>;
  openDataDir?(): Promise<void>;

  // ——— batch generation (Flow driver + queue) ———
  /** Plans and queues jobs as one turn; resolves to the jobs added. */
  addJobs(input: BatchInput & { origin?: "studio" | "batch" | undefined }): Promise<JobView[]>;
  /** Queued: removed from the queue. Running: stopped (credits already taken by Flow stay taken). */
  cancelJob(id: string): Promise<void>;
  /**
   * Re-queues a failed/cancelled job; when Flow already made it, only the download is redone.
   * `force` regenerates a job whose last submit outcome is unknown (may cost credits again).
   */
  retryJob(id: string, opts?: { force?: boolean }): Promise<void>;
  /**
   * Queues a 1080p copy of a finished Veo video (0 credit) on the profile that made it; asking again for the
   * same video returns the existing request.
   */
  upscaleOutput(jobId: string, index: number): Promise<JobView>;
  /**
   * Queues an extend or prompt edit of a finished video on the profile that made it (costs credits; Flow's
   * own price gate still applies before it presses generate).
   */
  followUpOutput(jobId: string, index: number, input: FollowUpInput): Promise<JobView>;
  /** Opens a library item where it lives in Flow, in its profile's (parked) Chrome; the viewer shows the tab. */
  openOutputInFlow(outputId: string): Promise<{ profileId: string }>;
  /** Marks a library item as a favourite; kept across restarts. */
  setOutputFavorite(outputId: string, favorite: boolean): Promise<void>;
  /** Deletes the files of library items from this machine; Flow keeps its copies. */
  deleteOutputs(outputIds: string[]): Promise<void>;
  /** Removes finished jobs from the list (files in the library stay). */
  removeJobs(ids: string[]): Promise<void>;
  /** Adds the next 200 older jobs from this machine to the snapshot (history beyond the newest 400). */
  loadOlderJobs(): Promise<void>;
  setQueuePaused(paused: boolean): Promise<void>;
  /** Lets a held profile (signed out, unusual activity…) take jobs again. */
  releaseHold(profileId: string): Promise<void>;
  /** Opens the system picker and stages the chosen images on this machine. */
  pickImages(opts?: { multiple?: boolean }): Promise<AssetView[]>;
  /** URL to show a staged image (works for tokens referenced by jobs). */
  assetUrl(token: string): string;
  /** Stages image bytes made in the app (the last frame of a video for "Use as first frame"). */
  stageImageData(name: string, data: Uint8Array): Promise<AssetView>;
  /** Stages a library image as an input (same bytes, so it is the same asset). */
  outputAsAsset(outputId: string): Promise<AssetView>;
  /** Opens the system picker for one video to edit; null when cancelled. */
  pickEditVideo(): Promise<VideoAssetView | null>;
  /** Records "I have the right to use this video" for a staged video. */
  confirmAssetRights(token: string): Promise<void>;
  /** A library file was removed from disk: fetch it again from Flow (no new generation, no credits). */
  redownloadOutput(outputId: string): Promise<JobView>;

  // ——— characters & voices ———
  /** Creates (no id) or updates a character on this machine; nothing is sent to Flow. */
  saveCharacter(input: CharacterInput, id?: string): Promise<CharacterView>;
  /** Removes a character from this machine (Flow copies are left alone). */
  deleteCharacter(id: string): Promise<void>;
  /** Queues 0-credit jobs that build the characters in each profile's Flow (one per profile, AC-CHR-08). */
  syncCharacters(characterIds: string[], profileIds: string[]): Promise<JobView[]>;
  /** Playable sample of a preset voice (AC-VOI-04): kept on this machine after the first fetch, 0 credit. */
  previewVoice(voiceId: string): Promise<VoicePreview>;
  openOutput?(outputId: string): Promise<void>;
  revealOutput?(outputId: string): Promise<void>;
  /** Windows app: removes the visible logo from this saved video now (original kept), whatever the setting. */
  cleanOutputLogo?(outputId: string): Promise<void>;
  /** Windows app: shows the kept original (logo included) of a cleaned video in Explorer. */
  revealOriginal?(outputId: string): Promise<void>;
  openLibrary?(): Promise<void>;
  pickLibraryDir?(): Promise<string | null>;

  // ——— local API & MCP for agents (Settings → API & agent) ———
  /** Turns the loopback server on/off or moves it; a busy port is refused and the switch stays off. */
  setApiServer(input: { enabled: boolean; port: number }): Promise<ApiView>;
  /** Creates a key; the full key is in the result only (shown once). */
  createApiKey(input: ApiKeyDraft): Promise<NewApiKey>;
  /** Revokes a key at once: its next call gets 401. Its jobs stay in the queue (cancel them there if needed). */
  revokeApiKey(id: string): Promise<void>;
  /** Newest call-log lines first. */
  listApiAudit(): Promise<ApiAuditView[]>;
  /** Allows or stops a key over the remote address (AC-RMT-07); takes effect on its next call. */
  setApiKeyRemote(id: string, remote: boolean): Promise<void>;
  /** Remote access mode, named hostname/token and ingress port (AC-RMT-01/03/15); returns the new state. */
  setRemoteAccess(input: RemoteInput): Promise<ApiView>;
  /** Starts the tunnel again after an error (AC-RMT-05). */
  retryRemote(): Promise<ApiView>;
  /** Disconnects an OAuth-connected app at once (AC-OAU-06). */
  revokeOAuthGrant(id: string): Promise<void>;
  /** The agent guide (Markdown, no key inside) — the same text as the MCP resource flowstudio://guide. */
  agentGuide(): Promise<string>;
  /** Desktop: reads the website update manifest; null when offline or malformed (never installs anything). */
  checkUpdate?(): Promise<import("./domain/update").UpdateInfo | null>;
  /** Desktop: "Save as…" dialog for the guide; resolves to the saved path, null when cancelled. */
  saveAgentGuide?(): Promise<string | null>;
}

/** A preset voice's sample, ready to play (`cached`: played from this machine, no request made). */
export interface VoicePreview {
  voiceId: string;
  url: string;
  cached: boolean;
}

export class StudioError extends Error {
  constructor(
    message: string,
    readonly code: string = "error",
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "StudioError";
  }
}

/** Flow's home. The old labs.google/fx/tools/flow address only redirects here. */
export const FLOW_URL = "https://flow.google.com/";
/**
 * Google sign-in that comes back to Flow: the same link Flow's own "Sign in" button uses (checked 03/11/2026).
 * A `continue` to the old labs.google address now fails with Google's "400 Bad Request" page.
 */
export const GOOGLE_SIGNIN_URL =
  "https://accounts.google.com/ServiceLogin?passive=1209600&osid=1&continue=https%3A%2F%2Fflow.google.com%2F&followup=https%3A%2F%2Fflow.google.com%2F";
export const FLOW_HOME = FLOW_URL;
