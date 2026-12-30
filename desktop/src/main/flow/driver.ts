/**
 * Runs one job in a profile's Flow tab, the way a person would: open (or make) the app's project, build the
 * characters the job needs in the store project, pick the settings, attach images, type the prompt with Flow's
 * own character mentions, check the price Flow shows, press generate. Follow-ups work on a Flow video where it
 * is: extend from its timeline, edit from its edit view, upscale from its Download menu; an uploaded video is
 * uploaded once per project (Flow's rights dialog confirmed only for files the user confirmed).
 * Status comes from Flow's own responses in that tab (no extra requests); results download over HTTP from Flow's
 * signed URLs, an extended scene through Chrome's own download of Flow's export.
 * Every step re-reads the page and fails with a typed FlowError the queue maps to a retry policy.
 */
import fs from "node:fs";
import path from "node:path";
import {
  IMAGE_RIGHTS_HOLD,
  agreeButtonIndex,
  estimateCredits,
  durationDefault,
  isOmni,
  kindOf,
  modelById,
  upscaledMediaId,
  type FailureKind,
  type FlowRefs,
  type GateResult,
  type JobSpec,
  type JobStage,
} from "../../../../src/studio/domain/flow";
import { promptSegments, type PromptSegment } from "../../../../src/studio/domain/character";
import { RECOVERY_NOTE } from "../../../../src/studio/domain/lightwait";
import { Aborted, MOD, TabClosedError, WaitTimeout, type ObservedResponse, type TabControl } from "../chrome/tab";
import { storeTitleFor } from "../../../../src/studio/domain/project";
import type { DownloadResult } from "./download";
import { createCharacter, finishCharacter, insertMention, renameCharacter, type Act, type CharacterBuild } from "./characters";
import {
  creditsFrom,
  describeFlowError,
  extractMedia,
  isBatchExecute,
  isFailedStatus,
  isFinishedStatus,
  isVideoUploadUrl,
  parseBatchExecute,
  parseUploadedVideo,
  publicError,
  rpcIdsOf,
  sceneIdFrom,
  signedUrls,
  mergeMedia,
  MEDIA_RPC,
  asbFull,
  isAsbUrl,
  isStatusRpc,
  isMediaReady,
  SUBMIT_RPCS,
  UPSCALE_RPC,
  type MediaState,
  type RpcFrame,
  type UploadedVideo,
} from "./protocol";
import {
  ASPECT_ICON,
  menuItemExtend,
  menuItemAspect,
  menuItemUpscale,
  menuItemPrice,
  probeExpression,
  radioByDuration,
  radioByIcon,
  radioByLabel,
  type ComposerState,
  type Ctl,
  type DialogState,
  type EditViewState,
  type MenuItemState,
  type PageState,
  type PickerOption,
  type PickerState,
  type Query,
  type SettingsState,
  type TimelineState,
  type HistoryState,
  type SourceState,
} from "./ui";

export const FLOW_ORIGIN = "https://flow.google.com";
export const projectUrl = (id: string) => `${FLOW_ORIGIN}/project/${id}`;
export const editUrl = (projectId: string, itemId: string) => `${projectUrl(projectId)}/edit/${itemId}`;
export const sceneUrl = (projectId: string, sceneId: string) => `${projectUrl(projectId)}/scene/${sceneId}`;
const PROJECT_IN_URL = /^https:\/\/flow\.google\.com\/project\/([0-9a-f-]{36})(?:[/?#]|$)/;
const SCENE_IN_URL = /\/scene\/([0-9a-f-]{36})(?:[/?#]|$)/;

export class FlowError extends Error {
  constructor(
    message: string,
    readonly kind: FailureKind,
    readonly code: string = kind,
  ) {
    super(message);
    this.name = "FlowError";
  }
}

const uiChanged = (what: string) => new FlowError(`Flow 界面与预期不符：${what}`, "transient", "ui_changed");

export interface DriverJob {
  id: string;
  spec: JobSpec;
  /** Set when Flow already accepted this job (resume: wait + download only). */
  flow: FlowRefs | null;
  /** Media already saved in the library. */
  saved: ReadonlySet<string>;
  /** Flow already reported every output done in this app session (light watch, Chrome closed): resume skips the wait. */
  outputsDone?: boolean;
}

export interface DriverHooks {
  stage(stage: JobStage, note?: string | null): void;
  /**
   * The project the job works in is open. `created`: the app just made it (record it, retire the one it
   * replaces); `title` is null when Flow did not take the new name.
   */
  projectReady(p: { id: string; role: "work" | "store"; created: boolean; title: string | null }): void;
  /** A project the app recorded no longer opens in Flow (deleted): stop using it. */
  projectBroken(id: string): void;
  /** Flow made the character from its portrait (not named/voiced yet): a retry finishes this one, not a new one. */
  characterCreated(characterId: string, flowRef: string, storeProjectId: string): void;
  characterBuilt(characterId: string, flowRef: string, storeProjectId: string): void;
  characterFailed(characterId: string, error: string): void;
  /** A video from this machine is now in that Flow project (reused by later jobs there). */
  uploaded(token: string, projectId: string, mediaId: string, itemId: string): void;
  /** An earlier upload is gone from Flow: upload again. */
  uploadGone(token: string, projectId: string): void;
  credits(n: number): void;
  /** Right before generate is pressed (persist it: a crash after the click leaves the outcome unknown). */
  pressing(price: number): void;
  submitted(refs: FlowRefs, creditsAfter: number | null): void;
  output(o: { index: number; mediaId: string; result: DownloadResult }): void;
  /** Flow made only some takes of the job (the others failed or were dropped by Flow); the saved ones stand. */
  lost?(mediaIds: string[], total: number): void;
}

/** Where a job runs: the profile's current work project (or a new one), or the project of its source video. */
export type ProjectPlan = { kind: "work"; use: string | null; title: string } | { kind: "source"; projectId: string };

export interface DriverCharacter {
  id: string;
  name: string;
  /** Flow's id of this profile's up-to-date build in the store project; null = build it first. */
  ref: string | null;
  /** An outdated build of it in the store project, renamed out of the way before the new one is made. */
  staleRef: string | null;
  /** A build of this exact content that stopped half way (made, not finished): finished instead of made again. */
  resumeRef?: string | null | undefined;
  build: CharacterBuild;
}

export interface DriverAsset {
  file: string;
  ext: string;
  kind: "image" | "video";
  /** The user confirmed they may use this file (needed before Flow's video rights dialog is confirmed). */
  rightsConfirmed: boolean;
}

export interface DriverContext {
  tab: TabControl;
  job: DriverJob;
  project: ProjectPlan;
  /** The profile's store project (characters, voices); null id = none yet. */
  store: { projectId: string | null; title: string };
  /** Characters the job uses (from `spec.characters`). */
  characters: DriverCharacter[];
  /** Combined per-job + daily credit gate for the live price (`fixed`: Flow's known price when it shows none). */
  checkPrice(live: number | null, estimate: number, fixed?: { price: number; label: string }): GateResult;
  asset(token: string): DriverAsset | null;
  uploadRef(token: string, projectId: string): { mediaId: string; itemId: string | null } | null;
  /** Folder for the uniquely named copies handed to Flow's file chooser. */
  uploadDir: string;
  /** Folder Chrome saves Flow's scene exports into before they move to the library. */
  exportDir: string;
  destBase(index: number): string;
  download(url: string, destBase: string, signal: AbortSignal): Promise<DownloadResult>;
  /** Moves a file Chrome saved into the library (type check + hash), like a finished download. */
  saveFile(file: string, destBase: string, signal: AbortSignal): Promise<DownloadResult>;
  /** Local source + accepted extension, remuxed without changing encoded packets. */
  joinExtension?(clip: DownloadResult, destBase: string, signal: AbortSignal): Promise<DownloadResult>;
  signal: AbortSignal;
  log(level: "info" | "warn", msg: string, meta?: Record<string, unknown>): void;
  /** Setting "agreeImageRights": answer Flow's image-rights question for the user (absent = never). */
  agreeImageRights?(): boolean;
  /** Overall waits (tests shorten them). */
  timeouts?: Partial<typeof TIMEOUTS>;
  /** "轻量等待" (build 2.1): watches a freshly accepted job outside Flow's heavy page; absent = Flow's page only. */
  light?: LightWatchLike | null;
}

/** What the driver needs of a LightWatch (lightwatch.ts). */
export interface LightWatchLike {
  readonly tracking: "browser" | "light" | "closed";
  arm(): void;
  watch(a: { ids: string[]; kind: "image" | "video"; known: Map<string, MediaState>; saved: ReadonlySet<string>; projectId: string; signal: AbortSignal }): Promise<"done" | "browser">;
  refreshUrl(mediaId: string, kind: "image" | "video", signal: AbortSignal): Promise<string | null>;
}

export const TIMEOUTS = {
  /** Opening Flow: the composer (or sign-in/home) must show within this, else the job moves on (spec AC-JOB-03). */
  open: 45_000,
  page: 60_000,
  ui: 8_000,
  upload: 120_000,
  submit: 75_000,
  image: 4 * 60_000,
  video: 25 * 60_000,
  nudge: 3 * 60_000,
  /** A take Flow stopped mentioning while the job's other takes are done: Flow's project is asked about it after this. */
  silent: 60_000,
  url: 40_000,
  /** Flow's 1080p upscale took ~50 s in the PoC. */
  upscale: 10 * 60_000,
  /** Flow assembling a scene for download (a 30 s scene took ~1 min on 03/11/2026). */
  export: 6 * 60_000,
};

/** Upload name for a staged image: stable per image so Flow's picker can find it again. */
export const uploadName = (token: string, ext: string) => `fs-${token.slice(0, 12)}.${ext}`;

type Feed = { frames: RpcFrame[]; body: string; url: string; at: number };

export class FlowDriver implements Act {
  private readonly t: typeof TIMEOUTS;
  private readonly feed: Feed[] = [];
  private readonly requested: string[][] = [];
  private readonly offs: (() => void)[] = [];
  private credits: number | null = null;
  /** Store project id once known (characters are mentioned from it). */
  private storeId: string | null;

  constructor(
    private readonly ctx: DriverContext,
    private readonly hooks: DriverHooks,
  ) {
    this.t = { ...TIMEOUTS, ...ctx.timeouts };
    this.storeId = ctx.store.projectId;
  }

  // ───────────── Act (shared with characters.ts) ─────────────

  get tab() {
    return this.ctx.tab;
  }
  get signal() {
    return this.ctx.signal;
  }
  get uiMs() {
    return this.t.ui;
  }
  get pageMs() {
    return this.t.page;
  }
  get uploadMs() {
    return this.t.upload;
  }

  check() {
    if (this.ctx.signal.aborted) throw new Aborted();
    // "轻量等待" closed Chrome on purpose: the rest of the job (download) goes without a tab.
    if (this.tab.closed && this.ctx.light?.tracking !== "closed") throw new TabClosedError();
  }

  page(): Promise<PageState> {
    return this.tab.evaluate<PageState>(probeExpression({ kind: "page" }));
  }

  probe<T>(q: Query): Promise<T> {
    return this.tab.evaluate<T>(probeExpression(q));
  }

  private settings(): Promise<SettingsState> {
    return this.probe<SettingsState>({ kind: "settings" });
  }

  private picker(): Promise<PickerState> {
    return this.probe<PickerState>({ kind: "picker" });
  }

  /**
   * Polls `probe` until it gives a value. A FlowError the probe throws (signed out, Flow said failed, a question only
   * a person may answer) ends the wait with that error; TabControl alone would swallow it and time out instead.
   */
  async wait<T>(probe: () => Promise<T | null | undefined | false>, ms: number, what: string): Promise<T> {
    let stop: FlowError | null = null;
    const v = await this.tab.waitFor(
      async () => {
        try {
          return await probe();
        } catch (e) {
          if (!(e instanceof FlowError)) throw e;
          stop = e;
          return true as T;
        }
      },
      ms,
      { signal: this.ctx.signal, what },
    );
    if (stop) throw stop;
    return v;
  }

  async click(c: { x: number; y: number }, settleMs = 450) {
    this.check();
    await this.tab.click(c.x, c.y);
    await this.tab.sleep(settleMs, this.ctx.signal);
  }

  fail(message: string, kind: "transient" | "content", code: string): Error {
    return new FlowError(message, kind, code);
  }

  log(level: "info" | "warn", msg: string, meta?: Record<string, unknown>) {
    this.ctx.log(level, msg, { job: this.ctx.job.id, ...meta });
  }

  // ───────────── network feed ─────────────

  private listen() {
    this.offs.push(
      this.tab.onResponse(isBatchExecute, (r: ObservedResponse) => {
        const frames = parseBatchExecute(r.body);
        this.feed.push({ frames, body: r.body, url: r.url, at: Date.now() });
        for (const f of frames) {
          const c = creditsFrom(f);
          if (c !== null && c !== this.credits) {
            this.credits = c;
            this.hooks.credits(c);
          }
        }
      }),
      this.tab.onRequest(isBatchExecute, (url) => this.requested.push(rpcIdsOf(url))),
    );
  }

  private unlisten() {
    for (const off of this.offs.splice(0)) off();
  }

  // ───────────── steps ─────────────

  async run(): Promise<void> {
    await this.tab.enableNetwork();
    this.listen();
    // Fresh jobs only: the page's first status reads come right after generate is pressed.
    if (!this.ctx.job.flow) this.ctx.light?.arm();
    try {
      await this.tab.activate().catch(() => {});
      await this.tab.ensureWindowShown().catch(() => {});
      this.hooks.stage("opening");
      const job = this.ctx.job;
      const spec = job.spec;
      if (spec.mode === "video_upscale") return await this.upscale();
      // "同步到配置文件": build the characters in this profile's store project; nothing is generated.
      if (spec.mode === "character_sync") {
        await this.prepareCharacters();
        return;
      }
      let refs = job.flow;
      let known = new Map<string, MediaState>();
      if (!refs) {
        // An extension queued before Flow 12/2026 asked for the old Veo extend, which Flow no longer has.
        if (spec.mode === "video_extend" && spec.model !== "omni-1.2-flash") throw new FlowError("Flow 已更改视频延长方式 — 请从素材库重新发起延长；未扣除积分", "content", "extend_legacy");
        if (spec.model === "omni-1.2-flash" && spec.mode === "video_extend" && !this.ctx.joinExtension) throw new FlowError("本机已找不到用于拼接的原视频 — 请先重新下载原视频", "content", "source_file_missing");
        const chars = await this.prepareCharacters();
        let r: { refs: FlowRefs; known: Map<string, MediaState> };
        if (spec.mode === "video_extend") r = await this.extend();
        else if (spec.mode === "video_edit" && spec.source) r = await this.edit(spec.source.projectId, spec.source.itemId);
        else {
          const pid = await this.openWork();
          if (spec.mode === "video_edit") r = await this.editUpload(pid);
          else r = await this.generate(pid, chars);
        }
        refs = r.refs;
        known = r.known;
      }
      // An extend whose clip Flow already reported done (Chrome was closed for the wait) only needs the export.
      if (!(spec.mode === "video_extend" && job.flow && job.outputsDone)) await this.waitOutputs(refs.projectId, refs, known);
      if (spec.mode === "video_extend" && spec.model !== "omni-1.2-flash") {
        // Chrome closed for "轻量等待" while Flow made the clip: the scene is assembled only in Flow's page, so the
        // same job goes back there just to export it (no second press, no second wait).
        if (this.tab.closed && this.ctx.light?.tracking === "closed") throw new FlowError(RECOVERY_NOTE.export, "transient", "light_export");
        await this.downloadScene(refs);
      } else await this.downloadAll(refs.projectId, refs, known);
    } finally {
      this.unlisten();
      await this.tab.disableNetwork();
    }
  }

  // ───────────── projects ─────────────

  /** The work project of a new job: the current one if it still opens, else a new one named by the app. */
  private async openWork(): Promise<string> {
    const plan = this.ctx.project;
    this.hooks.stage("project");
    if (plan.kind === "source") {
      const id = await this.openExisting(plan.projectId);
      if (!id) throw new FlowError("原视频所属项目已不在 Flow 中（可能已被删除）", "content", "source_missing");
      this.hooks.projectReady({ id, role: "work", created: false, title: null });
      return id;
    }
    if (plan.use) {
      const id = await this.openExisting(plan.use);
      if (id) {
        this.hooks.projectReady({ id, role: "work", created: false, title: null });
        return id;
      }
      this.log("warn", "work project gone from flow", { project: plan.use });
      this.hooks.projectBroken(plan.use);
    }
    return this.createProject(plan.title, "work");
  }

  /** Opens a recorded project; null when Flow shows its home instead (the project was deleted). */
  private async openExisting(id: string): Promise<string | null> {
    const now = await this.page().catch(() => null);
    const there = now?.composer?.textbox && PROJECT_IN_URL.exec(now.url)?.[1] === id && !/\/(edit|scene|character)\//.test(now.url);
    if (!there) await this.tab.navigate(projectUrl(id));
    const st = await this.wait(
      async () => {
        const s = await this.page();
        if ((s.signIn && !s.account) || s.challenge) return s;
        if (s.composer?.textbox && s.composer.trigger && PROJECT_IN_URL.test(s.url)) return s;
        // Flow's home (its New project button, no composer): the project did not open.
        if ((s.home || s.newProject) && !s.composer?.textbox) return s;
        return null;
      },
      this.t.open,
      "打开 Flow 页面",
    );
    this.assertAccount(st);
    const m = PROJECT_IN_URL.exec(st.url);
    return st.composer?.textbox && m?.[1] === id ? id : null;
  }

  /** Makes a project from Flow's home and gives it the app's title (rename failures are reported, not fatal for work). */
  private async createProject(title: string, role: "work" | "store"): Promise<string> {
    // Flow's home: the old one shows a "+" button at once; since 12/2026 the "New project" tile sits under the
    // Projects tab, below the fold (and home has a prompt box of its own, which is never a project composer).
    const isHome = (s: PageState) => !!(s.home || s.newProject) && !s.composer?.textbox;
    const now = await this.page().catch(() => null);
    if (!now || !isHome(now)) await this.tab.navigate(`${FLOW_ORIGIN}/`);
    const home = await this.wait(
      async () => {
        const s = await this.page();
        if ((s.signIn && !s.account) || s.challenge) return s;
        return isHome(s) && (s.newProject || s.projectsTab) ? s : null;
      },
      this.t.open,
      "Flow 首页",
    ).catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw uiChanged("未找到“新建项目”按钮");
      throw e;
    });
    this.assertAccount(home);
    this.log("info", "creating flow project", { role });
    if (!home.newProject && home.projectsTab && !home.projectsTab.checked) await this.click(home.projectsTab, 700);
    const findNew = async () => {
      const b = await this.probe<Ctl | null>({ kind: "newProject" });
      return b && b.inView && !b.disabled ? b : null;
    };
    await this.wait(findNew, this.t.ui * 2, "“新建项目”按钮").catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw uiChanged("未找到“新建项目”按钮");
      throw e;
    });
    // The tile was scrolled into view: read its place again once the page has settled.
    await this.tab.sleep(400, this.ctx.signal);
    const tile = await findNew();
    if (!tile) throw uiChanged("未找到“新建项目”按钮");
    await this.click(tile, 800);
    // An account whose Flow remembers Agent mode shows the composer without its settings button until
    // generate() turns the agent off (live 04/11/2026, casapartment) — the project is ready either way.
    const made = await this.wait(
      async () => {
        const s = await this.page();
        return PROJECT_IN_URL.test(s.url) && s.composer?.textbox && (s.composer.trigger || s.composer.agent) ? s : null;
      },
      this.t.page,
      "创建新的 Flow 项目",
    ).catch(async (e: unknown) => {
      // Flow made the project but its page never got ready: keep it as this profile's work project so the retry
      // reuses it instead of leaving one more empty project in the account each time.
      const url = await this.page().then((s) => s.url).catch(() => "");
      const made = PROJECT_IN_URL.exec(url)?.[1];
      if (made && role === "work" && e instanceof WaitTimeout) {
        this.hooks.projectReady({ id: made, role, created: true, title: null });
        throw uiChanged("新项目未显示提示词输入框");
      }
      throw e;
    });
    const id = PROJECT_IN_URL.exec(made.url)![1]!;
    if (role === "store") title = storeTitleFor(id);
    const renamed = await this.renameProject(title).catch((e: unknown) => {
      this.log("warn", "could not rename flow project", { error: e instanceof Error ? e.message : String(e) });
      return false;
    });
    this.hooks.projectReady({ id, role, created: true, title: renamed ? title : null });
    if (role === "store" && !renamed) throw new FlowError("无法在 Flow 中命名资源库项目", "transient", "store_rename");
    return id;
  }

  /** Renames the open project through its title field (Enter commits; Flow keeps it after reload). */
  private async renameProject(title: string): Promise<boolean> {
    const s = await this.page();
    if (!s.title) return false;
    if (s.title.value === title) return true;
    await this.click(s.title, 250);
    await this.tab.key("a", MOD.ctrl);
    await this.tab.insertText(title);
    await this.tab.key("Enter");
    await this.wait(async () => ((await this.page()).title?.value === title ? true : null), this.t.ui, "重命名项目");
    return true;
  }

  /** The store project, made when missing or gone. */
  private async ensureStore(): Promise<string> {
    if (this.storeId) {
      const id = await this.openExisting(this.storeId);
      if (id) {
        // Older stores carry the plain base name (or none when the rename failed); the picker needs the unique one.
        const ok = await this.renameProject(storeTitleFor(id)).catch((e: unknown) => {
          if (e instanceof Aborted) throw e;
          return false;
        });
        if (!ok) throw new FlowError("无法在 Flow 中命名资源库项目", "transient", "store_rename");
        return id;
      }
      this.log("warn", "store project gone from flow", { project: this.storeId });
      this.hooks.projectBroken(this.storeId);
      this.storeId = null;
    }
    this.storeId = await this.createProject(this.ctx.store.title, "store");
    return this.storeId;
  }

  // ───────────── characters ─────────────

  /** Builds the job's characters this profile does not have yet; returns local id → Flow character id. */
  private async prepareCharacters(): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    const need: DriverCharacter[] = [];
    for (const c of this.ctx.characters) {
      if (c.ref) out.set(c.id, c.ref);
      else need.push(c);
    }
    if (!need.length) {
      // The store's title is checked before "@" searches it by name (built characters skip the build above).
      if (out.size) await this.ensureStore();
      return out;
    }
    this.hooks.stage("assets", `正在创建角色 ${need.map((c) => c.name).join("、")}`);
    let store = await this.ensureStore();
    for (const c of need) {
      this.hooks.stage("assets", `正在创建角色 ${c.name}`);
      // Making a character from a portrait is free and Flow shows no price for it: the balance Flow reports is
      // the only signal, so a drop during the build stops the job before anything is generated (AC-CHR-09).
      const before = this.credits;
      try {
        if (c.staleRef) {
          await renameCharacter(this, projectUrl(store), c.staleRef, `${c.name} · 旧`).catch((e: unknown) => {
            if (e instanceof Aborted) throw e;
            this.log("warn", "could not rename outdated character", { error: e instanceof Error ? e.message : String(e) });
          });
        }
        let ref: string | null = c.resumeRef ?? null;
        if (ref) {
          try {
            await finishCharacter(this, projectUrl(store), ref, c.build);
          } catch (e) {
            if (!(e instanceof FlowError && e.code === "character_missing")) throw e;
            ref = null; // the half-made one is gone: make a new one
          }
        }
        if (!ref) {
          try {
            ref = await createCharacter(this, projectUrl(store), c.build, this.ctx.uploadDir);
          } catch (e) {
            if (!(e instanceof FlowError && e.code === "store_missing")) throw e;
            // The store project was deleted between two steps: make it again once.
            this.hooks.projectBroken(store);
            this.storeId = null;
            store = await this.ensureStore();
            ref = await createCharacter(this, projectUrl(store), c.build, this.ctx.uploadDir);
          }
          this.hooks.characterCreated(c.id, ref, store);
          await finishCharacter(this, projectUrl(store), ref, c.build);
        }
        if (before !== null && this.credits !== null && this.credits < before) {
          throw new FlowError(`创建角色 ${c.name} 时 Flow 扣除了 ${before - this.credits} 积分 — 已停止，未生成视频`, "price", "character_price");
        }
        this.hooks.characterBuilt(c.id, ref, store);
        out.set(c.id, ref);
      } catch (e) {
        if (!(e instanceof Aborted)) this.hooks.characterFailed(c.id, e instanceof Error ? e.message : String(e));
        throw e;
      }
    }
    return out;
  }

  /** Prompt segments with Flow mentions for the job's characters; characters not named in it come first. */
  private segments(spec: JobSpec, refs: Map<string, string>): PromptSegment[] {
    const chars = this.ctx.characters.filter((c) => (spec.characters ?? []).includes(c.id));
    const segs = promptSegments(spec.prompt, chars);
    const named = new Set(segs.filter((x) => x.kind === "character").map((x) => (x as { id: string }).id));
    const lead: PromptSegment[] = [];
    for (const c of chars) if (!named.has(c.id)) lead.push({ kind: "character", id: c.id, name: c.name }, { kind: "text", text: " " });
    const all = [...lead, ...segs];
    for (const x of all) if (x.kind === "character" && !refs.has(x.id)) throw new FlowError(`角色 ${x.name} 尚未在此配置文件中创建完成`, "transient", "character_missing");
    return all;
  }

  // ───────────── upscaled copies (Veo 1080p, Omni 360p → 720p) ─────────────

  /**
   * Upscaled copy of a finished video, as a person gets it: open the video in Flow, Download → 1080p (Veo) or
   * 720p (Omni 360p). Flow makes `<mediaId>_upsampled` / `<mediaId>_720p_upsampled` and fetches its signed URL,
   * which the app downloads over the profile's proxy.
   * Chrome's own download of the same file is denied meanwhile, so it is not saved twice. It costs no credit,
   * so a resumed job simply asks Flow again (Flow returns the copy it already made).
   */
  private async upscale(): Promise<void> {
    const src = this.ctx.job.spec.source;
    if (!src) throw new FlowError("Flow 中缺少原视频", "content", "no_source");
    const to = this.ctx.job.spec.upscaleTo ?? "1080p";
    const want = upscaledMediaId(src.mediaId, to);
    if (this.ctx.job.saved.has(want)) return;
    if (this.ctx.job.flow) {
      const url = await this.urlFromEditView(src.projectId, want, src.itemId, "video");
      const result = await this.ctx.download(url, this.ctx.destBase(0), this.ctx.signal);
      if (result.kind !== "video") throw new FlowError("下载的高清放大文件不是视频", "transient", "download_kind");
      this.hooks.output({ index: 0, mediaId: want, result });
      return;
    }
    let url: string | null = null;
    const offReq = this.tab.onRequest(
      (u) => u.startsWith(`https://flow-content.google/video/${want}?`),
      (u) => {
        url ??= u;
      },
    );
    await this.tab.setDownloads("deny");
    try {
      await this.tab.navigate(`${projectUrl(src.projectId)}/edit/${src.itemId}`);
      const btn = await this.wait(
        async () => {
          const s = await this.page();
          this.assertAccount(s);
          if (!/\/edit\//.test(s.url) && PROJECT_IN_URL.test(s.url) && s.ready === "complete") return "gone" as const;
          const e = await this.tab.evaluate<EditViewState>(probeExpression({ kind: "edit" }));
          return e.download && !e.download.disabled ? e.download : null;
        },
        this.t.page,
        "在 Flow 中打开原视频",
      ).catch((e: unknown) => {
        if (e instanceof WaitTimeout) throw new FlowError("无法在 Flow 中打开原视频（可能已被删除）", "content", "source_missing");
        throw e;
      });
      if (btn === "gone") throw new FlowError("原视频已不在 Flow 中（可能已被删除）", "content", "source_missing");
      // After an extend/edit Flow opens the newest version and its download menu upscales THAT one: open ours first.
      await this.ensureVersionOpen(src.mediaId);
      this.hooks.stage("submitting", `正在 Flow 中选择 ${to} 版本`);
      const mark = this.feed.length;
      await this.click(btn, 700);
      const item = await this.wait(async () => menuItemUpscale(await this.tab.evaluate<MenuItemState[]>(probeExpression({ kind: "menu" })), to), this.t.ui, `${to} 选项`).catch((e: unknown) => {
        if (e instanceof WaitTimeout) throw new FlowError(`Flow 未对此视频提供 ${to} 选项`, "content", "upscale_missing");
        throw e;
      });
      if (item.disabled) throw new FlowError(`Flow 不允许将此视频放大至 ${to}（需要付费方案）`, "content", "upscale_disabled");
      const shown = menuItemPrice(item);
      if (shown !== null && shown > 0 && this.ctx.job.spec.model !== "omni-1.2-flash") {
        await this.tab.key("Escape").catch(() => {});
        throw new FlowError(`Flow 对高清放大版本收取积分（${shown} 积分）— 未点击`, "price", "upscale_price");
      }
      // Flow's menu states no price for the Omni 1.2 copy (read live 29/12/2026: "720p Upscaled", no number, no
      // tooltip): the measured price from the registry must fit the caps instead, like extend.
      const est = estimateCredits(this.ctx.job.spec);
      const gate = this.ctx.job.spec.model === "omni-1.2-flash" ? this.ctx.checkPrice(shown, est, { price: est, label: `${to} 版本` }) : { ok: true as const, price: 0 };
      if (!gate.ok) throw new FlowError(gate.message, "price", gate.code);
      this.hooks.pressing(gate.price);
      await this.click(item, 600);
      this.hooks.stage("generating", `Flow 正在高清放大至 ${to}`);
      const refs: FlowRefs = { projectId: src.projectId, outputs: [{ mediaId: want, itemId: src.itemId }] };
      let known: MediaState | undefined;
      let reported = false;
      let cursor = mark;
      const deadline = Date.now() + this.t.upscale;
      for (;;) {
        this.check();
        for (const entry of this.feed.slice(cursor)) {
          const pe = publicError(entry.body);
          if (pe) throw this.flowError(pe);
          for (const f of entry.frames) {
            if (f.rpc === UPSCALE_RPC && f.error !== null) throw this.submitError(f.error);
            const m = extractMedia(f.data).find((x) => x.mediaId === want);
            if (m) {
              known = mergeMedia(known, m);
              if (!reported) {
                reported = true;
                this.hooks.submitted(refs, f.rpc === UPSCALE_RPC ? creditsFrom(f) : null);
              }
            }
            url ??= signedUrls(f.data).get(want)?.video ?? null;
          }
        }
        cursor = this.feed.length;
        if (known && isFailedStatus(known.status)) throw new FlowError(`Flow 无法将此视频放大至 ${to}`, "generation", "status_failed");
        if (url) break;
        if (Date.now() > deadline) throw new FlowError(`Flow 高清放大至 ${to} 耗时过长 — 稍后将重试`, "transient", "upscale_timeout");
        const s = await this.page().catch(() => null);
        if (s) this.assertAccount(s);
        await this.tab.sleep(1000, this.ctx.signal);
      }
      if (!reported) this.hooks.submitted(refs, null);
      this.hooks.stage("downloading");
      let result: DownloadResult;
      try {
        result = await this.ctx.download(url, this.ctx.destBase(0), this.ctx.signal);
      } catch (e) {
        if (this.ctx.signal.aborted) throw new Aborted();
        throw new FlowError(e instanceof Error ? e.message : String(e), "transient", "download");
      }
      if (result.kind !== "video") {
        fs.rmSync(result.file, { force: true });
        throw new FlowError("下载的文件不是视频", "transient", "download_kind");
      }
      this.hooks.output({ index: 0, mediaId: want, result });
    } finally {
      offReq();
      await this.tab.setDownloads("default").catch((e: unknown) => this.ctx.log("warn", "could not give Chrome its downloads back", { error: e instanceof Error ? e.message : String(e) }));
    }
  }

  assertAccount(s: PageState) {
    if (s.challenge) throw new FlowError("Google 显示了 reCAPTCHA 验证 — 请打开此配置文件的 Chrome 完成验证后点击“继续运行”", "unusual", "challenge");
    if (s.signIn && !s.account) throw new FlowError("Google 要求重新登录", "signed_out");
  }

  /** The composer; `settings` = the main composer (with its settings button), else any (edit/extend). */
  private async composer(settings = true): Promise<ComposerState> {
    const s = await this.page();
    this.assertAccount(s);
    if (!s.composer?.textbox || !s.composer.generate || (settings && !s.composer.trigger)) throw uiChanged("未找到提示词输入框");
    return s.composer;
  }

  private async generate(pid: string, chars: Map<string, string>): Promise<{ refs: FlowRefs; known: Map<string, MediaState> }> {
    const spec = this.ctx.job.spec;
    const model = modelById(spec.model);
    if (!model) throw new FlowError("模型不再受支持", "content", "model");
    const segs = this.segments(spec, chars);

    // Close any open overlay, clear what the last job left in the composer, turn the agent off (in agent mode Flow
    // hides the settings button, so that is only required once the agent is off).
    await this.tab.key("Escape").catch(() => {});
    let c = await this.composer(false);
    if (c.clear) {
      await this.click(c.clear);
      c = await this.composer(false);
    }
    if (c.agent) {
      this.log("info", "turning flow agent mode off", {});
      await this.click(c.agent);
      c = await this.composer(false);
      if (c.agent) throw uiChanged("无法关闭 Agent 模式");
    }
    c = await this.composer();

    this.hooks.stage("settings");
    const shownCost = await this.applySettings(spec, model.menu);

    const images = [...(spec.mode === "video_frames" ? [spec.startImage, spec.endImage] : spec.mode === "video_ingredients" || spec.mode === "image" ? (spec.refImages ?? []) : [])].filter((x): x is string => !!x);
    if (images.length) {
      this.hooks.stage("images");
      c = await this.composer();
      if (c.chips.length) throw uiChanged("输入框中残留了上次的图片");
      if (spec.mode === "video_frames") {
        await this.attachImage(spec.startImage!, "start");
        if (spec.endImage) await this.attachImage(spec.endImage, "end");
      } else {
        for (const t of spec.refImages ?? []) await this.attachImage(t, "ref");
      }
    }

    this.hooks.stage("prompt");
    await this.typePrompt(segs, chars, true);
    await this.checkIngredients(model.label);

    this.hooks.stage("price");
    c = await this.composer();
    const live = (await this.tooltipCost(c.generate!)) ?? shownCost;
    const gate = this.ctx.checkPrice(live, estimateCredits(spec));
    if (!gate.ok) throw new FlowError(gate.message, "price", gate.code);
    return this.press(pid, gate.price, true);
  }

  /** Flow marks ingredients the chosen model does not take (and locks generate): stop before pressing (AC-OPT-08). */
  private async checkIngredients(model: string) {
    const c = await this.composer(false);
    const bad = c.invalid.length + c.mentions.filter((m) => m.invalid).length;
    if (bad) throw new FlowError(`模型 ${model} 不支持其中 ${bad} 个素材 — 请减少图片/角色或更换模型`, "content", "ingredient_rejected");
  }

  /** Presses generate and reads Flow's answer: the job's media ids (the moment credits are charged). */
  private async press(pid: string, price: number, settings: boolean): Promise<{ refs: FlowRefs; known: Map<string, MediaState>; frame: RpcFrame }> {
    this.hooks.stage("submitting");
    const c = await this.composer(settings);
    if (!c.generate || c.generate.disabled) throw uiChanged("生成按钮处于禁用状态");
    const feedMark = this.feed.length;
    const reqMark = this.requested.length;
    this.hooks.pressing(price);
    await this.click(c.generate, 200);

    const submit = await this.awaitSubmit(feedMark, reqMark);
    const media = extractMedia(submit.data).filter((m) => m.itemId);
    if (!media.length) throw new FlowError("Flow 已接收指令但未返回结果 ID — 重试前请在 Flow 中确认", "uncertain", "no_media");
    const refs: FlowRefs = { projectId: pid, outputs: media.map((m) => ({ mediaId: m.mediaId, itemId: m.itemId })) };
    if (this.ctx.job.spec.mode === "video_extend") {
      const url = (await this.page().catch(() => null))?.url ?? "";
      refs.sceneId = sceneIdFrom(submit.data, media[0]!.mediaId) ?? SCENE_IN_URL.exec(url)?.[1] ?? this.ctx.job.spec.source?.sceneId ?? null;
    }
    this.hooks.submitted(refs, creditsFrom(submit));
    return { refs, known: new Map(media.map((m) => [m.mediaId, m])), frame: submit };
  }

  // ───────────── follow-ups on a Flow video ─────────────

  /**
   * Extend: open the video (or its scene) where it is, select its last clip, "+" → Extend, type what happens
   * next. Flow adds an 8 s Veo 3.1 Lite clip to the scene (10 credits on 03/11/2026, shown in the tooltip).
   */
  private async extend(): Promise<{ refs: FlowRefs; known: Map<string, MediaState> }> {
    const spec = this.ctx.job.spec;
    const src = spec.source;
    if (!src) throw new FlowError("Flow 中缺少原视频", "content", "no_source");
    this.hooks.stage("project", "正在 Flow 中打开原视频");
    await this.tab.navigate(src.sceneId ? sceneUrl(src.projectId, src.sceneId) : editUrl(src.projectId, src.itemId));
    const tl = await this.openTimeline();
    await this.assertSourceVersion(src.mediaId);
    const last = tl.clips.find((c) => c.last) ?? tl.clips[tl.clips.length - 1]!;
    if (!last.selected) await this.click(last, 500);
    const add = await this.wait(async () => (await this.probe<TimelineState>({ kind: "timeline" })).add, this.t.ui, "添加视频片段按钮").catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw uiChanged("未找到添加视频片段按钮");
      throw e;
    });
    await this.click(add, 700);
    const items = await this.wait(async () => {
      const v = await this.probe<MenuItemState[]>({ kind: "menu" });
      return v.length ? v : null;
    }, this.t.ui, "添加片段菜单");
    const item = menuItemExtend(items);
    if (!item || item.disabled) {
      await this.tab.key("Escape").catch(() => {});
      throw new FlowError("Flow 不允许延长此视频", "content", item ? "extend_disabled" : "extend_missing");
    }
    await this.click(item, 800);
    await this.wait(async () => {
      const s = await this.page();
      return s.composer?.textbox && s.composer.generate && s.composer.extend ? true : null;
    }, this.t.ui * 2, "延长提示词输入框");

    {
      const c = await this.composer(false);
      if (!c.trigger) throw uiChanged("未找到延长时长选项");
      await this.click(c.trigger, 400);
      await this.pickDuration(spec.durationSec ?? 4);
      await this.tab.key("Escape");
    }
    this.hooks.stage("prompt");
    await this.typePrompt([{ kind: "text", text: spec.prompt }], new Map(), false);
    this.hooks.stage("price");
    const c = await this.composer(false);
    const live = await this.tooltipCost(c.generate!);
    const gate = this.ctx.checkPrice(live, estimateCredits(spec));
    if (!gate.ok) throw new FlowError(gate.message, "price", gate.code);
    return this.press(src.projectId, gate.price, false);
  }

  /** The video's timeline in its edit/scene view; "source_missing" when Flow shows the project or home instead. */
  private async openTimeline(): Promise<TimelineState> {
    const r = await this.wait(
      async () => {
        const s = await this.page();
        this.assertAccount(s);
        if (!/\/(edit|scene)\//.test(s.url) && s.ready === "complete" && (s.home || s.newProject || PROJECT_IN_URL.test(s.url))) return "gone" as const;
        const t = await this.probe<TimelineState>({ kind: "timeline" });
        return t.clips.length ? t : null;
      },
      this.t.page,
      "在 Flow 中打开原视频",
    ).catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw new FlowError("无法在 Flow 中打开原视频（可能已被删除）", "content", "source_missing");
      throw e;
    });
    if (r === "gone") throw new FlowError("原视频已不在 Flow 中（可能已被删除）", "content", "source_missing");
    return r;
  }

  /** Edit with a prompt in the item's edit view (Flow edits with Omni 1.1 Flash; its tooltip shows the price). */
  private async edit(pid: string, itemId: string): Promise<{ refs: FlowRefs; known: Map<string, MediaState> }> {
    const spec = this.ctx.job.spec;
    this.hooks.stage("project", "正在 Flow 中打开视频");
    const open = async () => {
      await this.tab.navigate(editUrl(pid, itemId));
      return this.wait(
        async () => {
          const s = await this.page();
          this.assertAccount(s);
          if (!/\/edit\//.test(s.url) && s.ready === "complete" && (s.home || s.newProject || PROJECT_IN_URL.test(s.url))) return "gone" as const;
          return s.composer?.textbox && s.composer.generate ? s : null;
        },
        this.t.page,
        "打开待编辑的视频",
      );
    };
    // A video uploaded a moment ago opens blank until Flow has processed it (seen live 03/11/2026; it opened
    // normally minutes later): load it once more before calling it missing.
    const st = await open()
      .catch((e: unknown) => {
        if (!(e instanceof WaitTimeout)) throw e;
        this.log("warn", "edit view did not load, opening it again", { item: itemId });
        return open();
      })
      .catch((e: unknown) => {
        if (e instanceof WaitTimeout) throw new FlowError("无法在 Flow 中打开待编辑的视频（可能已被删除）", "content", "source_missing");
        throw e;
      });
    if (st === "gone") throw new FlowError("待编辑的视频已不在 Flow 中（可能已被删除）", "content", "source_missing");
    if (spec.source) await this.assertSourceVersion(spec.source.mediaId);
    this.hooks.stage("prompt");
    await this.typePrompt([{ kind: "text", text: spec.prompt }], new Map(), false);
    this.hooks.stage("price");
    const c = await this.composer(false);
    const live = await this.tooltipCost(c.generate!);
    const gate = this.ctx.checkPrice(live, estimateCredits(spec));
    if (!gate.ok) throw new FlowError(gate.message, "price", gate.code);
    const r = await this.press(pid, gate.price, false);
    // An edit is a new version of the same item.
    r.refs.outputs = r.refs.outputs.map((o) => ({ ...o, itemId: o.itemId ?? itemId }));
    return r;
  }

  private async assertSourceVersion(mediaId: string) {
    // The player loads its video a moment after the timeline shows: wait for Flow to name what it has open.
    const source = await this.wait(async () => {
      const v = await this.probe<SourceState>({ kind: "source" });
      return v.mediaIds.length && v.model ? v : null;
    }, this.t.ui * 2, "Flow 当前打开的视频版本").catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw uiChanged("无法确认 Omni 1.2 编辑/延长模型");
      throw e;
    });
    if (!source.model.includes("Omni 1.2 Flash")) throw uiChanged("无法确认 Omni 1.2 编辑/延长模型");
    if (!source.mediaIds.includes(mediaId) && (await this.openSourceVersion(mediaId))) return;
    if (!source.mediaIds.includes(mediaId)) throw new FlowError("Flow 当前选中了其他视频版本 — 请在 Flow 历史记录中选择正确的原视频后重试；未扣除积分", "content", "source_version_changed");
  }

  /** Upscale path (any model): when Flow names the open version and it is another one, pick ours from the history. */
  private async ensureVersionOpen(mediaId: string) {
    const open = await this.wait(async () => {
      const v = await this.probe<SourceState | null>({ kind: "source" });
      return v && v.mediaIds.length ? v : null;
    }, this.t.ui, "Flow 当前打开的视频版本").catch((e: unknown) => {
      if (e instanceof WaitTimeout) return null;
      throw e;
    });
    if (!open || open.mediaIds.includes(mediaId)) return;
    if (await this.openSourceVersion(mediaId)) return;
    throw new FlowError("Flow 当前选中了其他视频版本 — 请在 Flow 历史记录中选择正确的原视频后重试；未扣除积分", "content", "source_version_changed");
  }

  /**
   * After an extend or an edit Flow opens the newest version of the item. The job is about one exact version, so
   * pick it in the edit view's history (one click per tile, 0 credit) and confirm by the media id the player loads.
   */
  private async openSourceVersion(mediaId: string): Promise<boolean> {
    const read = () => this.probe<HistoryState | null>({ kind: "history" });
    let h = await read();
    if (h && !h.tiles.length && h.toggle && !h.toggle.disabled) {
      await this.click(h.toggle, 700);
      h = await read();
    }
    if (!h || h.tiles.length < 2) return false;
    for (let i = 0; i < h.tiles.length; i++) {
      if (h.tiles[i]!.selected) continue;
      const at = await this.probe<HistoryState | null>({ kind: "history", index: i });
      const tile = at?.tiles[i];
      if (!tile || !tile.inView) continue;
      await this.click(tile, 900);
      const hit = await this.wait(async () => ((await this.probe<SourceState>({ kind: "source" })).mediaIds.includes(mediaId) ? true : null), this.t.ui, "目标视频版本").catch((e: unknown) => {
        if (e instanceof WaitTimeout) return false;
        throw e;
      });
      if (hit) {
        this.log("info", "opened the source version from history", { tile: i, of: h.tiles.length });
        return true;
      }
    }
    return false;
  }

  /** Edit a video from this machine: uploaded once into the work project, then edited there. */
  private async editUpload(pid: string): Promise<{ refs: FlowRefs; known: Map<string, MediaState> }> {
    const token = this.ctx.job.spec.editVideo;
    if (!token) throw new FlowError("尚未选择要编辑的视频", "content", "no_source");
    let itemId = this.ctx.uploadRef(token, pid)?.itemId ?? null;
    if (itemId) {
      try {
        return await this.edit(pid, itemId);
      } catch (e) {
        if (!(e instanceof FlowError && e.code === "source_missing")) throw e;
        this.log("warn", "uploaded video gone from flow, uploading again", { project: pid });
        this.hooks.uploadGone(token, pid);
        await this.tab.navigate(projectUrl(pid));
      }
    }
    itemId = await this.uploadVideo(pid, token);
    return this.edit(pid, itemId);
  }

  /** Uploads a video through the composer's picker; confirms Flow's rights dialog only for confirmed files. */
  private async uploadVideo(pid: string, token: string): Promise<string> {
    const asset = this.ctx.asset(token);
    if (!asset || !fs.existsSync(asset.file)) throw new FlowError("待编辑的视频已不在本机 — 请重新选择后再新建任务", "content", "asset_missing");
    if (asset.kind !== "video") throw new FlowError("所选文件不是视频", "content", "asset_kind");
    if (!asset.rightsConfirmed) throw new FlowError("尚未确认此视频的使用权 — 请重新选择并勾选确认", "content", "rights");
    this.hooks.stage("assets", "正在上传视频到 Flow");
    const name = uploadName(token, asset.ext);
    const upload = path.join(this.ctx.uploadDir, name);
    if (!fs.existsSync(upload)) {
      fs.mkdirSync(this.ctx.uploadDir, { recursive: true });
      fs.copyFileSync(asset.file, upload);
    }
    await this.tab.key("Escape").catch(() => {});
    let c = await this.composer();
    if (!c.add && c.trigger) {
      // The composer is left in Frames mode (start/end slots, no "+"): Image mode has the "+" that opens the
      // asset picker. Nothing is generated; the next job sets its own mode.
      await this.click(c.trigger, 600);
      await this.wait(async () => ((await this.settings()).radios.length ? true : null), this.t.ui, "设置面板");
      await this.pickRadio((st) => radioByIcon(st, "image"), "图片类型");
      await this.tab.key("Escape");
      await this.wait(async () => ((await this.settings()).radios.length ? null : true), this.t.ui, "关闭设置面板");
      c = await this.composer();
    }
    if (!c.add) throw uiChanged("未找到添加素材按钮");
    await this.click(c.add, 700);
    const p = await this.wait(async () => {
      const x = await this.picker();
      return x.open && x.upload ? x : null;
    }, this.t.ui, "Flow 文件选择框");
    let got: UploadedVideo | null = null;
    const off = this.tab.onResponse(isVideoUploadUrl, (r) => {
      got ??= parseUploadedVideo(r.body);
    });
    try {
      this.log("info", "uploading video to flow", { name });
      await this.tab.withFileChooser([upload], () => this.click(p.upload!, 200));
      const dlg = await this.wait(
        async () => {
          if (got) return "uploaded" as const;
          const d = await this.probe<DialogState>({ kind: "dialog" });
          return d.open && d.buttons.length >= 2 ? d : null;
        },
        this.t.ui * 2,
        "Flow 使用权确认弹窗",
      );
      if (dlg !== "uploaded") {
        // Buttons: Cancel · Agree, don't show again · Agree. The plain Agree (last) keeps Flow asking next time.
        const agree = dlg.buttons[dlg.buttons.length - 1]!;
        if (agree.disabled) throw uiChanged("使用权同意按钮处于禁用状态");
        await this.click(agree, 600);
      }
      const up = await this.wait(async () => got, this.t.upload, "上传视频到 Flow");
      this.hooks.uploaded(token, pid, up.mediaId, up.itemId);
      await this.tab.key("Escape").catch(() => {});
      return up.itemId;
    } finally {
      off();
    }
  }

  /** An extended video is the whole Flow scene: Flow assembles it and hands it to Chrome as a download. */
  private async downloadScene(refs: FlowRefs) {
    const out = refs.outputs[0];
    if (!out || this.ctx.job.saved.has(out.mediaId)) return;
    if (!refs.sceneId) throw new FlowError("Flow 中缺少场景 ID，无法下载延长版本", "transient", "no_scene");
    this.hooks.stage("downloading", "Flow 正在合成完整场景");
    const url = sceneUrl(refs.projectId, refs.sceneId);
    const now = await this.page().catch(() => null);
    if (!now?.url.startsWith(url)) await this.tab.navigate(url);
    const btn = await this.wait(
      async () => {
        const s = await this.page();
        this.assertAccount(s);
        const e = await this.probe<EditViewState>({ kind: "edit" });
        return e.downloadAny && !e.downloadAny.disabled ? e.downloadAny : null;
      },
      this.t.page,
      "下载场景按钮",
    ).catch((e: unknown) => {
      if (e instanceof WaitTimeout) throw uiChanged("未找到下载场景按钮");
      throw e;
    });
    let file: string;
    try {
      file = await this.tab.captureDownload(this.ctx.exportDir, () => this.click(btn, 300), this.t.export, this.ctx.signal);
    } catch (e) {
      if (e instanceof WaitTimeout) throw new FlowError("Flow 合成场景耗时过长 — 稍后将重新尝试下载（不会重新生成）", "transient", "export_timeout");
      throw e;
    }
    let result: DownloadResult;
    try {
      result = await this.ctx.saveFile(file, this.ctx.destBase(0), this.ctx.signal);
    } catch (e) {
      if (this.ctx.signal.aborted) throw new Aborted();
      throw new FlowError(e instanceof Error ? e.message : String(e), "transient", "download");
    } finally {
      fs.rmSync(file, { force: true });
    }
    if (result.kind !== "video") {
      fs.rmSync(result.file, { force: true });
      throw new FlowError("Flow 导出的文件不是视频", "transient", "download_kind");
    }
    this.hooks.output({ index: 0, mediaId: out.mediaId, result });
  }

  /** Where Flow keeps polling a job's media (a resumed job reopens it there). */
  private resumeUrl(pid: string, refs: FlowRefs): string {
    const spec = this.ctx.job.spec;
    if (spec.mode === "video_extend" && refs.sceneId) return sceneUrl(pid, refs.sceneId);
    if (spec.mode === "video_extend" && this.ctx.job.spec.model === "omni-1.2-flash") {
      const item = refs.outputs[0]?.itemId ?? this.ctx.job.spec.source?.itemId;
      if (item) return editUrl(pid, item);
    }
    const item = refs.outputs[0]?.itemId;
    if (spec.mode === "video_edit" && item) return editUrl(pid, item);
    return projectUrl(pid);
  }

  private async applySettings(spec: JobSpec, menu: string): Promise<number | null> {
    const c = await this.composer();
    await this.click(c.trigger!, 600);
    await this.wait(async () => ((await this.settings()).radios.length ? true : null), this.t.ui, "设置面板");

    await this.pickRadio((s) => radioByIcon(s, kindOf(spec.mode) === "image" ? "image" : "videocam"), "图片/视频类型");
    if (kindOf(spec.mode) === "video") await this.pickRadio((s) => radioByIcon(s, spec.mode === "video_ingredients" ? "chrome_extension" : "crop_free"), "首尾帧/素材模式");
    // Video keeps aspect radios; images pick the ratio from a menu whose list depends on the model (12/2026).
    if (kindOf(spec.mode) === "video") await this.pickAspect(spec.aspect);

    let st = await this.settings();
    if (!st.model) throw uiChanged("未找到模型选择按钮");
    if (!st.model.text.includes(menu)) {
      await this.click(st.model, 500);
      const items = await this.wait(async () => {
        const v = await this.tab.evaluate<MenuItemState[]>(probeExpression({ kind: "menu" }));
        return v.length ? v : null;
      }, this.t.ui, "模型列表");
      const item = items.find((i) => i.label === menu) ?? items.find((i) => i.label.startsWith(menu));
      if (!item) {
        await this.tab.key("Escape");
        throw new FlowError(`此账号在 Flow 中不可用模型 ${menu}`, "content", "model_missing");
      }
      await this.click(item, 600);
      await this.wait(async () => ((await this.settings()).model?.text.includes(menu) ? true : null), this.t.ui, `选择模型 ${menu}`);
    }
    if (kindOf(spec.mode) === "image") await this.pickAspect(spec.aspect);
    if (kindOf(spec.mode) === "video" && isOmni(spec.model)) {
      const res = spec.resolution ?? "360p";
      const dur = spec.durationSec ?? durationDefault(spec.model);
      await this.pickRadio((s) => radioByLabel(s, res), `分辨率 ${res}`, res);
      if (modelById(spec.model)?.durationControl === "slider") await this.pickDuration(dur);
      else await this.pickRadio((s) => radioByDuration(s, dur), `时长 ${dur} 秒`, `${dur} 秒`);
    }
    await this.pickRadio((s) => radioByLabel(s, `x${spec.count}`), `输出数量 x${spec.count}`, `x${spec.count}`);
    st = await this.settings();
    const cost = st.cost;
    await this.tab.key("Escape");
    await this.wait(async () => ((await this.settings()).radios.length ? null : true), this.t.ui, "关闭设置面板");
    return cost;
  }

  /** Aspect ratio: radios (video, older image panel) or the image panel's ratio menu. */
  private async pickAspect(aspect: string) {
    const st = await this.settings();
    if (radioByIcon(st, ASPECT_ICON[aspect] ?? "") || !st.aspect) return this.pickRadio((s) => radioByIcon(s, ASPECT_ICON[aspect] ?? ""), `比例 ${aspect}`);
    const shows = (s: SettingsState) => s.aspect?.text.split(" ")[0] === aspect;
    if (shows(st)) return;
    await this.click(st.aspect, 500);
    const items = await this.wait(async () => {
      const v = await this.probe<MenuItemState[]>({ kind: "menu" });
      return v.some((i) => /^\d+:\d+/.test(i.label)) ? v : null;
    }, this.t.ui, "比例列表");
    const item = menuItemAspect(items, aspect);
    if (!item || item.disabled) {
      await this.tab.key("Escape").catch(() => {});
      throw new FlowError(`Flow 未对此模型提供 ${aspect} 比例`, "content", "option_locked");
    }
    await this.click(item, 500);
    await this.wait(async () => (shows(await this.settings()) ? true : null), this.t.ui, `选择比例 ${aspect}`);
  }

  private async pickDuration(seconds: number) {
    let range = (await this.settings()).duration;
    if (!range || range.seconds === null || range.step !== 1 || !Number.isInteger(range.value)) throw uiChanged("无法读取 Omni 1.2 时长滑块");
    const offset = range.seconds - range.value;
    const target = seconds - offset;
    if (range.disabled || target < range.min || target > range.max) throw new FlowError(`此账号不支持选择 ${seconds} 秒`, "content", "option_locked");
    await this.click(range, 150);
    range = (await this.settings()).duration;
    if (!range || range.seconds === null) throw uiChanged("时长滑块已消失");
    const delta = seconds - range.seconds;
    for (let i = 0; i < Math.abs(delta); i++) await this.tab.key(delta > 0 ? "ArrowRight" : "ArrowLeft");
    await this.wait(async () => { const s = await this.settings(); return s.duration?.seconds === seconds && s.duration.value === target ? true : null; }, this.t.ui, `确认 ${seconds} 秒`);
    await this.tab.sleep(350, this.ctx.signal);
  }

  /**
   * Picks one settings choice. `option` names a model option (resolution, duration, outputs) whose absence is
   * Flow not offering it to this account right now (AC-OPT-05: a temporary error before generating, 0 credit);
   * a missing structural control (image/video, frames/ingredients, aspect) means Flow's UI changed.
   */
  private async pickRadio(find: (s: SettingsState) => Ctl | null, what: string, option?: string) {
    const r = find(await this.settings());
    if (!r) {
      if (option) {
        await this.tab.key("Escape").catch(() => {});
        throw new FlowError(`Flow 不提供选项 ${option}`, "transient", "option_missing");
      }
      throw uiChanged(`未找到选项 ${what}`);
    }
    if (r.checked) return;
    if (r.disabled) throw new FlowError(`当前设置下 Flow 不允许选择 ${what}`, "content", "option_locked");
    await this.click(r, 350);
    await this.wait(async () => (find(await this.settings())?.checked ? true : null), this.t.ui, `选择 ${what}`);
  }

  private async attachImage(token: string, role: "start" | "end" | "ref") {
    const asset = this.ctx.asset(token);
    if (!asset || !fs.existsSync(asset.file)) throw new FlowError("输入图片已不在本机 — 请重新选择图片后再新建任务", "content", "asset_missing");
    const name = uploadName(token, asset.ext);
    const upload = path.join(this.ctx.uploadDir, name);
    if (!fs.existsSync(upload)) {
      fs.mkdirSync(this.ctx.uploadDir, { recursive: true });
      fs.copyFileSync(asset.file, upload);
    }
    const c = await this.composer();
    const before = c.chips.length;
    const isAttached = async () => {
      const s = await this.page();
      return !s.picker && (s.composer?.chips.length ?? 0) > before;
    };
    const slot = role === "ref" ? c.add : role === "start" ? c.empty[0] : c.empty[c.empty.length - 1];
    if (!slot) throw uiChanged(role === "ref" ? "未找到添加素材按钮" : "未找到首尾帧槽位");
    await this.click(slot, 700);
    await this.wait(async () => ((await this.picker()).open ? true : null), this.t.ui, "图片选择框");

    let opt = await this.findOption(name);
    let searched = false;
    if (!opt) {
      const p = await this.picker();
      if (p.search) {
        await this.click(p.search, 200);
        await this.tab.insertText(name);
        searched = true;
        await this.tab.sleep(1500, this.ctx.signal);
        opt = await this.findOption(name);
      }
    }
    if (!opt) {
      if (searched) {
        await this.tab.key("a", MOD.ctrl);
        await this.tab.key("Backspace");
        await this.tab.sleep(600, this.ctx.signal);
      }
      const p = await this.picker();
      if (!p.upload) throw uiChanged("未找到上传图片按钮");
      this.ctx.log("info", "uploading image to flow", { job: this.ctx.job.id, name });
      await this.tab.withFileChooser([upload], () => this.click(p.upload!, 200));
      let agreed = 0;
      let attached = false;
      const found = await this.wait(async () => {
        // Flow's own rights question for images, the only two-button dialog an image upload opens. It is told by
        // its shape, never its words, because accounts show Flow in any language (build 2.4 AC-FIX-10): agreed
        // for the user when the setting is on, else left open for the account's owner (build 2.0 AC-OPT-09).
        const d = await this.probe<DialogState>({ kind: "dialog" });
        if (d.open && d.buttons.length === 2) {
          const pick = this.ctx.agreeImageRights?.() ? agreeButtonIndex(d.buttons) : null;
          if (pick === null || agreed >= 2) throw new FlowError(IMAGE_RIGHTS_HOLD, "consent", "image_rights");
          agreed++;
          this.ctx.log("info", "agreed to flow's image-rights question (setting on)", { job: this.ctx.job.id });
          await this.click(d.buttons[pick]!, 600);
          return null;
        }
        const o = await this.findOption(name);
        if (!o) {
          // 12/2026: after some uploads Flow adds the image to the prompt itself and closes the picker.
          return (await isAttached()) ? (attached = true) : null;
        }
        if (!o.thumb && !o.selected) await this.click(o, 400); // the picture shows only for the selected row
        return o && o.thumb && (/^https:\/\/flow-content\.google\/image\//.test(o.thumb) || isAsbUrl(o.thumb)) ? o : null;
      }, this.t.upload, "上传图片到 Flow");
      if (attached || found === true) return;
      opt = found;
    }
    opt = (await this.findOption(name)) ?? opt;
    if (!opt.selected) {
      await this.click(opt, 400);
      await this.wait(async () => ((await this.findOption(name))?.selected || (await isAttached()) ? true : null), this.t.ui, "选择图片").catch(() => true);
    }
    // 12/2026: in the ingredients picker a click on a row adds it to the prompt and closes the picker.
    if (await isAttached()) return;
    const p = await this.picker();
    if (!p.add || p.add.disabled) throw uiChanged("“添加到提示词”按钮处于禁用状态");
    await this.click(p.add, 700);
    await this.wait(
      async () => {
        const s = await this.page();
        return !s.picker && (s.composer?.chips.length ?? 0) > before ? true : null;
      },
      this.t.ui * 2,
      "将图片添加到提示词",
    );
  }

  private findOption(title: string): Promise<PickerOption | null> {
    return this.tab.evaluate<PickerOption | null>(probeExpression({ kind: "option", title }));
  }

  /**
   * Types the prompt: text runs as typed text ("@" in plain text is sent as "＠" so it does not open Flow's
   * picker), each character as Flow's own mention picked from the store project.
   */
  private async typePrompt(segs: PromptSegment[], refs: Map<string, string>, settings: boolean) {
    let c = await this.composer(settings);
    await this.click(c.textbox!, 250);
    if (c.text) {
      await this.tab.key("a", MOD.ctrl);
      await this.tab.key("Backspace");
    }
    for (const seg of segs) {
      if (seg.kind === "text") {
        if (seg.text) await this.tab.typeText(safeText(seg.text), this.ctx.signal);
      } else {
        await insertMention(this, this.storeId ? storeTitleFor(this.storeId) : this.ctx.store.title, seg.name, refs.get(seg.id)!);
      }
    }
    const want = norm(segs.map((x) => (x.kind === "text" ? safeText(x.text) : x.name)).join("")).replace(/@/g, "").slice(0, 60);
    await this.wait(async () => {
      c = await this.composer(settings);
      return norm(c.text).replace(/@/g, "").startsWith(want) ? true : null;
    }, this.t.ui, "输入提示词");
  }

  private async tooltipCost(btn: Ctl): Promise<number | null> {
    await this.tab.hover(btn.x - 60, btn.y - 50);
    await this.tab.sleep(250, this.ctx.signal);
    await this.tab.hover(btn.x, btn.y);
    await this.tab.sleep(1200, this.ctx.signal);
    const v = await this.tab.evaluate<number | null>(probeExpression({ kind: "tooltip" })).catch(() => null);
    await this.tab.hover(btn.x - 120, btn.y - 120);
    return v;
  }

  /** Waits for Flow's answer to the generate click. */
  private async awaitSubmit(feedMark: number, reqMark: number): Promise<RpcFrame> {
    const deadline = Date.now() + this.t.submit;
    let snack: string | null = null;
    for (;;) {
      this.check();
      for (const entry of this.feed.slice(feedMark)) {
        const pe = publicError(entry.body);
        const f = entry.frames.find((x) => x.rpc in SUBMIT_RPCS);
        if (pe && (f || /UNUSUAL|SAFETY|POLICY|QUOTA|CREDIT/.test(pe))) throw this.flowError(pe);
        if (!f) continue;
        if (f.error !== null) throw this.submitError(f.error);
        return f;
      }
      const sent = this.requested.slice(reqMark).some((ids) => ids.some((id) => id in SUBMIT_RPCS));
      const s = await this.page().catch(() => null);
      if (s) {
        this.assertAccount(s);
        snack = s.snack ?? snack;
      }
      if (!sent && snack && Date.now() > deadline - this.t.submit + 4000) {
        // Flow refused before sending anything (nothing charged): safe to try again later.
        throw new FlowError(`Flow 未接收指令：${snack}`, /credit|quota|积分|额度/i.test(snack) ? "quota" : "transient", "not_sent");
      }
      if (Date.now() > deadline) {
        this.log("warn", "no answer to generate", {
          sent: this.requested.slice(reqMark).flat(),
          seen: this.feed.slice(feedMark).flatMap((e) => e.frames.map((f) => f.rpc)),
          net: { ...this.tab.net },
        });
        if (!sent) throw new FlowError("已点击生成但 Flow 未发出请求", "transient", "not_sent");
        throw new FlowError("已点击生成但 Flow 无响应 — 重试前请在 Flow 中确认（可能已扣除积分）", "uncertain", "no_answer");
      }
      await this.tab.sleep(500, this.ctx.signal);
    }
  }

  private submitError(code: number): FlowError {
    if (code === 8) return new FlowError("Flow 提示额度/积分已用完", "quota", `rpc_${code}`);
    if (code === 7 || code === 16) return new FlowError("Flow 拒绝访问 — Google 登录会话可能已过期", "signed_out", `rpc_${code}`);
    if (code === 3 || code === 9) return new FlowError("Flow 拒绝此内容（提示词或图片）", "content", `rpc_${code}`);
    return new FlowError(`Flow 接收指令时报错（代码 ${code}）`, "transient", `rpc_${code}`);
  }

  private flowError(code: string): FlowError {
    const kind: FailureKind = /UNUSUAL/.test(code) ? "unusual" : /QUOTA|CREDIT|INSUFFICIENT/.test(code) ? "quota" : /SAFETY|POLICY|BLOCK|RAI|HARM/.test(code) ? "content" : "generation";
    return new FlowError(describeFlowError(code), kind, code);
  }

  /** Follows Flow's status responses for our media until no output is still being made. */
  private async waitOutputs(pid: string, refs: FlowRefs, known: Map<string, MediaState>) {
    const ids = refs.outputs.map((o) => o.mediaId).filter((id) => !this.ctx.job.saved.has(id));
    if (!ids.length) return;
    this.hooks.stage("generating");
    const kind = kindOf(this.ctx.job.spec.mode);
    const limit = Date.now() + (kind === "image" ? this.t.image : this.t.video);
    let cursor = 0;
    let lastNews = Date.now();
    /** When Flow last said anything about each take in this run. */
    const heard = new Map(ids.map((id) => [id, Date.now()]));
    const resumed = !!this.ctx.job.flow;
    if (resumed) await this.tab.navigate(this.resumeUrl(pid, refs));
    else if (this.ctx.light && (await this.ctx.light.watch({ ids, kind, known, saved: this.ctx.job.saved, projectId: pid, signal: this.ctx.signal })) === "done") return;
    for (;;) {
      this.check();
      for (const entry of this.feed.slice(cursor)) {
        for (const f of entry.frames) {
          for (const m of extractMedia(f.data)) {
            if (!ids.includes(m.mediaId)) continue;
            known.set(m.mediaId, mergeMedia(known.get(m.mediaId), m));
            lastNews = Date.now();
            heard.set(m.mediaId, lastNews);
          }
        }
        const pe = publicError(entry.body);
        if (pe && /UNUSUAL/.test(pe)) throw this.flowError(pe);
      }
      cursor = this.feed.length;
      // A take Flow reports as failed is over; the job fails only when Flow made none (AC-DHT-21).
      const open = ids.filter((id) => !isFailedStatus(known.get(id)?.status ?? null));
      if (!open.length) throw new FlowError("Flow 报告生成失败（内容可能被拦截）", "generation", "status_failed");
      if (open.every((id) => isMediaReady(known.get(id), kind))) return;
      // A take Flow dropped is never mentioned again (Veo ×2, seen live 04/11/2026): when every other take is done
      // and that one has been silent for a while, the download step asks Flow's project whether it still exists.
      const ready = open.filter((id) => isMediaReady(known.get(id), kind));
      if (ready.length && open.every((id) => ready.includes(id) || Date.now() - heard.get(id)! > this.t.silent)) return;
      // Resumed jobs: statuses may never be re-polled by the page once done; the download step reads them.
      if (resumed && Date.now() - lastNews > 45_000) return;
      if (Date.now() > limit) throw new FlowError("Flow 生成耗时过长 — 稍后将重新获取结果", "transient", "generate_timeout");
      if (Date.now() - lastNews > this.t.nudge) {
        // The page stopped polling (sleep, reload…): reopening the project makes it ask again.
        this.ctx.log("info", "no flow status for a while, reopening project", { job: this.ctx.job.id });
        lastNews = Date.now();
        await this.tab.navigate(this.resumeUrl(pid, refs));
      }
      await this.tab.sleep(1000, this.ctx.signal);
    }
  }

  private async downloadAll(pid: string, refs: FlowRefs, known: Map<string, MediaState>) {
    this.hooks.stage("downloading");
    let movedAway = false;
    const lost: string[] = [];
    for (const [index, out] of refs.outputs.entries()) {
      if (this.ctx.job.saved.has(out.mediaId)) continue;
      this.check();
      const kind = kindOf(this.ctx.job.spec.mode);
      // Flow said this take failed: nothing to fetch, the others still count (AC-DHT-21).
      if (isFailedStatus(known.get(out.mediaId)?.status ?? null)) {
        lost.push(out.mediaId);
        continue;
      }
      let url = known.get(out.mediaId)?.urls[kind] ?? null;
      if (!url && kind === "image") {
        const seen = (await this.tab.evaluate<Record<string, string>>(probeExpression({ kind: "images" })).catch(() => ({}) as Record<string, string>))[out.mediaId] ?? null;
        url = seen && isAsbUrl(seen) ? asbFull(seen, "image") : seen;
      }
      // Chrome closed for "轻量等待" and no signed link: Flow's page takes the same job back (never a second press).
      if ((!url || isAsbUrl(url)) && this.tab.closed) throw new FlowError(RECOVERY_NOTE.download, "transient", "light_recover");
      if (!url) {
        if (!out.itemId) throw new FlowError("缺少结果 ID，无法在 Flow 中打开", "transient", "no_item");
        movedAway = true;
        try {
          url = await this.urlFromEditView(pid, out.mediaId, out.itemId, kind);
        } catch (e) {
          const failed = e instanceof FlowError && e.code === "status_failed";
          if (!failed && !(e instanceof FlowError && e.code === "no_url" && (await this.droppedByFlow(pid, refs, out.mediaId)))) throw e;
          this.log("warn", failed ? "flow reports this take failed" : "flow dropped this take (not in its project any more)", { item: out.itemId });
          lost.push(out.mediaId);
          continue;
        }
      }
      let result: DownloadResult;
      try {
        result = await this.ctx.download(url, this.ctx.destBase(index) + (this.ctx.job.spec.model === "omni-1.2-flash" && this.ctx.job.spec.mode === "video_extend" ? "-clip" : ""), this.ctx.signal);
      } catch (e) {
        if (this.ctx.signal.aborted) throw new Aborted();
        const msg = e instanceof Error ? e.message : String(e);
        const light = this.ctx.light;
        if (!light || light.tracking === "browser") throw new FlowError(msg, "transient", "download");
        // Watched outside Flow's page: a refused link is looked up once more, then Flow's page takes over the job.
        const fresh = /[（(](401|403)[）)]/.test(msg) ? await light.refreshUrl(out.mediaId, kind, this.ctx.signal).catch(() => null) : null;
        try {
          if (!fresh || fresh === url) throw e;
          this.ctx.log("info", "light wait: signed link refreshed once", { job: this.ctx.job.id });
          result = await this.ctx.download(fresh, this.ctx.destBase(index), this.ctx.signal);
        } catch {
          if (this.ctx.signal.aborted) throw new Aborted();
          if (light.tracking === "closed") throw new FlowError(RECOVERY_NOTE.download, "transient", "light_recover");
          throw new FlowError(msg, "transient", "download");
        }
      }
      if (result.kind !== kindOf(this.ctx.job.spec.mode)) {
        fs.rmSync(result.file, { force: true });
        throw new FlowError("下载的文件类型不匹配（图片/视频）", "transient", "download_kind");
      }
      if (this.ctx.job.spec.model === "omni-1.2-flash" && this.ctx.job.spec.mode === "video_extend") {
        if (!this.ctx.joinExtension) throw new FlowError("本机已找不到用于拼接的原视频", "content", "source_file_missing");
        try { result = await this.ctx.joinExtension(result, this.ctx.destBase(index), this.ctx.signal); }
        catch (e) { throw new FlowError(e instanceof Error ? e.message : String(e), "transient", "join_extension"); }
      }
      this.hooks.output({ index, mediaId: out.mediaId, result });
    }
    if (lost.length) {
      if (lost.length === refs.outputs.length) throw new FlowError("Flow 报告此任务未生成任何结果", "generation", "status_failed");
      this.hooks.lost?.(lost, refs.outputs.length);
    }
    if (movedAway) await this.tab.navigate(projectUrl(pid)).catch(() => {});
  }

  /**
   * True only when Flow's own project listing, opened fresh, shows another take of this job but not this one:
   * Flow dropped it (and refunded it, seen live). A single take, or a listing without the others, proves nothing.
   */
  private async droppedByFlow(pid: string, refs: FlowRefs, mediaId: string): Promise<boolean> {
    const others = refs.outputs.map((o) => o.mediaId).filter((id) => id !== mediaId);
    if (!others.length) return false;
    const listed = new Set<string>();
    const mark = this.feed.length;
    const collect = () => {
      for (const entry of this.feed.slice(mark)) {
        for (const f of entry.frames) {
          // Status polls and single lookups name only what the page asks about; the listing is what the project holds.
          if (isStatusRpc(f.rpc) || f.rpc === MEDIA_RPC) continue;
          for (const m of extractMedia(f.data)) listed.add(m.mediaId);
        }
      }
    };
    await this.tab.navigate(projectUrl(pid));
    try {
      await this.wait(
        async () => {
          collect();
          return others.some((id) => listed.has(id)) || null;
        },
        this.t.url,
        "项目结果列表",
      );
    } catch (e) {
      if (e instanceof WaitTimeout) return false;
      throw e;
    }
    // Later pages of the listing arrive a moment after the first.
    await this.tab.sleep(3000, this.ctx.signal);
    collect();
    return !listed.has(mediaId);
  }

  /** Opening a result makes Flow fetch its signed URL; read it from the request (or the media response). */
  private async urlFromEditView(pid: string, mediaId: string, itemId: string, kind: "image" | "video"): Promise<string> {
    let found: string | null = null;
    const offReq = this.tab.onRequest(
      (u) => u.startsWith(`https://flow-content.google/${kind}/${mediaId}?`),
      (u) => {
        found ??= u;
      },
    );
    let mark = this.feed.length;
    const look = () =>
      this.wait(
        async () => {
          if (found) return found;
          for (const entry of this.feed.slice(mark)) {
            for (const f of entry.frames) {
              const hit = signedUrls(f.data).get(mediaId)?.[kind];
              if (hit) return hit;
              const m = extractMedia(f.data).find((x) => x.mediaId === mediaId);
              if (m && isFailedStatus(m.status)) throw new FlowError("Flow 报告生成失败", "generation", "status_failed");
            }
          }
          const s = await this.page().catch(() => null);
          if (s) this.assertAccount(s);
          return null;
        },
        this.t.url,
        "结果下载链接",
      );
    try {
      await this.tab.navigate(`${projectUrl(pid)}/edit/${itemId}`);
      try {
        return await look();
      } catch (e) {
        if (!(e instanceof WaitTimeout)) throw e;
        // A new version (edit) can be "done" a little before Flow serves it: open the view once more (seen
        // live 03/11/2026: the next try a few minutes later got the link at once).
        this.log("info", "no signed url yet, reopening the result", { item: itemId });
        await this.tab.sleep(10_000, this.ctx.signal);
        mark = this.feed.length;
        await this.tab.navigate(`${projectUrl(pid)}/edit/${itemId}`);
        return await look();
      }
    } catch (e) {
      if (e instanceof WaitTimeout) throw new FlowError("暂未从 Flow 获取到下载链接（可能尚未生成完成）", "transient", "no_url");
      throw e;
    } finally {
      offReq();
    }
  }
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
/** "@" typed into Flow's composer opens its asset picker; plain text keeps a look-alike instead. */
const safeText = (s: string) => s.replace(/@/g, "＠");

/** Maps anything thrown while driving to a FlowError the queue understands. */
export function toFlowError(e: unknown): FlowError | Aborted {
  if (e instanceof FlowError || e instanceof Aborted) return e;
  if (e instanceof TabClosedError) return new FlowError("Flow 标签页或 Chrome 中途关闭", "transient", "tab_closed");
  if (e instanceof WaitTimeout) return new FlowError(e.message, "transient", "timeout");
  return new FlowError(e instanceof Error ? e.message : String(e), "transient", "error");
}
