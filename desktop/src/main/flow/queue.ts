/**
 * The generation queue: jobs wait in the store; whenever a profile is free it takes the next job it may run
 * (Muse-style rotation in `planSchedule`: one job per profile, at most N profiles generating at once, profiles
 * that already hold the job's characters first), paced, with per-job and daily credit gates. Each job runs in
 * the profile's current work project (a new one every day or after N app items) or, for follow-ups, where its
 * source video is. Failures follow `decideFailure`: work moves to other profiles before Flow accepted it and is
 * only ever resumed (never generated again) after. The queue owns no Chrome: the host opens/drives them.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  doneNote,
  lostTakesNote,
  dailyGate,
  extensionIsWhole,
  decideFailure,
  kindOf,
  localDayStart,
  outputFileName,
  priceGate,
  retryMode,
  spentToday,
  usableCredits,
  variantOf,
  VARIANT_SUFFIX,
  type FlowRefs,
  type GateResult,
  type JobSpec,
  type JobStage,
} from "../../../../src/studio/domain/flow";
import { bindingState } from "../../../../src/studio/domain/character";
import { decideWorkProject, localDayKey, storeProjectOf, STORE_PROJECT_TITLE } from "../../../../src/studio/domain/project";
import { planSchedule, type OwnerCap, type QueueJob, type QueueProfile } from "../../../../src/studio/domain/schedule";
import { StudioError, type QueueView, type Settings } from "../../../../src/studio/api";
import type { TabControl } from "../chrome/tab";
import type { JobOrigin, JobRecord, ProfileRecord, Store } from "../store";
import { downloadSigned, saveMedia, isAllowedMediaUrl, DownloadError, type DownloadResult } from "./download";
import { isAsbUrl } from "./protocol";
import { FlowDriver, toFlowError, type DriverCharacter, type DriverContext, type DriverHooks, type ProjectPlan, FlowError } from "./driver";
import { Aborted } from "../chrome/tab";
import { concatenateVideos, videoSeconds } from "../media/concat";
import { isLightQualified } from "../../../../src/studio/domain/lightwait";
import { LightWatch, type LightDeps, type NetworkLease } from "./lightwatch";

export type Readiness = { ok: true } | { ok: false; reason: string; canStart: boolean };

export interface QueueHost {
  store: Store;
  now(): number;
  log(level: "info" | "warn" | "error", msg: string, meta?: Record<string, unknown>): void;
  settings(): Settings;
  readiness(profileId: string): Readiness;
  /** Opens the profile's Chrome with control; resolves once it runs. */
  startChrome(profileId: string): Promise<void>;
  workTab(profileId: string): Promise<TabControl>;
  forwarderPort(profileId: string): number | null;
  libraryDir(): string;
  uploadDir(): string;
  /** Folder Chrome saves Flow's scene exports into (defaults next to the uploads). */
  exportDir?(): string;
  changed(): void;
  /** A Flow result was just saved in the library (the logo cleaner picks videos up from here). */
  outputSaved?(outputId: string): void;
  /** Daily credit caps of API keys (owner → cap and what it already spent / has running), read every pass. */
  ownerCaps?(): Record<string, OwnerCap>;
  /** Tests inject fakes. */
  download?: (url: string, destBase: string, opts: { proxyPort: number | null; maxBytes: number; signal: AbortSignal }) => Promise<DownloadResult>;
  /** Which jobs may wait with Chrome resting/closed; default: the live-qualified scope. Dev labs widen it to qualify more. */
  lightQualified?: (spec: JobSpec) => boolean;
  createDriver?: (ctx: DriverContext, hooks: DriverHooks) => { run(): Promise<void> };
  /** "Chờ nhẹ": keeps the profile's network route for a job while its Chrome is closed (service.ts). */
  leaseNetwork?(profileId: string): NetworkLease | null;
  /** "Chờ nhẹ": closes the profile's controlled Chrome for the wait; false when not allowed now. */
  restChrome?(profileId: string): Promise<boolean>;
  /** Tests: HTTP/2 reader, sleep and shorter waits of the light watch. */
  lightOverrides?: Pick<LightDeps, "nodeRead" | "sleep" | "timing" | "random">;
  tickMs?: number;
  random?: () => number;
  /**
   * Jobs one profile may have at once (default 1). Above 1 a profile takes another job only while every job it has
   * was accepted by Flow and waits with its Chrome closed, so the page is never driven by two jobs (POC, build 2.2).
   */
  jobsPerProfile?: () => number;
}

interface Worker {
  jobId: string;
  profileId: string;
  /** Chrome was closed for this job's light wait (another job of the profile may drive the page). */
  detached?: boolean;
  abort: AbortController;
  done: Promise<void>;
  /** Last stage/progress change (watchdog). */
  progressAt: number;
  /** Generate was pressed in this run (its balance before/after is this run's to compare). */
  pressed: boolean;
  /**
   * Flow already took this job (pressed now or in an earlier run): the watchdog never interrupts it, since a resumed
   * read/download can be silent for minutes (live 04/11/2026: a dropped Veo take was checked and then cut at 120 s).
   */
  accepted: boolean;
  /** The job went straight back to the queue to be resumed in Flow's page (no pause between two jobs). */
  resumeNow?: boolean;
}

/** A job that shows no progress this long before generate is pressed is stopped and moved on (spec AC-JOB-04). */
export const STALL_MS = 120_000;

const MAX_IMAGE_BYTES = 60 * 1024 * 1024;
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024;
const META_PAUSED = "queue_paused";

export class FlowQueue {
  private readonly active = new Map<string, Worker>();
  private readonly holds = new Map<string, string>();
  /** Holds caused by the user taking the profile back (released when they reopen Chrome to work). */
  private readonly manualHolds = new Set<string>();
  private readonly cooldown = new Map<string, number>();
  private readonly failures = new Map<string, number[]>();
  private readonly nextAllowed = new Map<string, number>();
  private readonly lastActive = new Map<string, number>();
  private readonly waits = new Map<string, string>();
  /** Accepted jobs the light watch handed back to Flow's page: watched there until they finish (one cycle each). */
  private readonly noLight = new Set<string>();
  /** Of those, extends whose clip Flow already reported done with Chrome closed: they only export the scene. */
  private readonly exportOnly = new Set<string>();
  /** Queued job → why it is not starting now (last scheduling pass). */
  private jobWaits: Record<string, string> = {};
  private paused: boolean;
  private stopped = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticking = false;

  constructor(private readonly host: QueueHost) {
    this.paused = host.store.getMeta(META_PAUSED) === "1";
    this.recover();
    this.timer = setInterval(() => void this.tick(), host.tickMs ?? 1500);
    this.timer.unref?.();
  }

  // ───────────── state ─────────────

  /** After a crash/quit: running jobs go back to the queue unless the generate click's outcome is unknown. */
  private recover() {
    const { store } = this.host;
    const now = this.host.now();
    for (const j of store.jobsWithStatus("running")) {
      if (j.flow && j.flow.outputs.length) store.updateJob(j.id, { status: "queued", stage: null, note: "Tiếp tục tải kết quả sau khi mở lại app", updatedAt: now });
      else if (j.pressedAt) store.updateJob(j.id, { status: "failed", stage: null, error: "App đóng lúc đang gửi lệnh tạo — kiểm tra trong Flow trước khi thử lại (có thể đã trừ credit)", errorCode: "uncertain", finishedAt: now, updatedAt: now });
      else store.updateJob(j.id, { status: "queued", stage: null, note: null, profileId: j.pinned ? j.profileId : null, updatedAt: now });
    }
  }

  view(): QueueView {
    const now = this.host.now();
    const active: Record<string, string> = {};
    for (const w of this.active.values()) if (!(w.profileId in active)) active[w.profileId] = w.jobId;
    const holds: Record<string, string> = {};
    for (const [pid, why] of this.waits) holds[pid] = why;
    for (const [pid, until] of this.cooldown) if (until > now) holds[pid] = `Nghỉ sau lỗi tới ${new Date(until).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
    for (const [pid, why] of this.holds) holds[pid] = why;
    return { paused: this.paused, active, holds, waiting: { ...this.jobWaits } };
  }

  isHeld(profileId: string): boolean {
    return this.holds.has(profileId);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.host.store.setMeta(META_PAUSED, paused ? "1" : "0");
    this.host.changed();
    if (!paused) void this.tick();
  }

  /** The user reopened the profile's Chrome to work: lift a hold they caused by closing it. */
  releaseManualHold(profileId: string) {
    if (this.manualHolds.has(profileId)) this.releaseHold(profileId);
  }

  releaseHold(profileId: string) {
    this.manualHolds.delete(profileId);
    this.holds.delete(profileId);
    this.cooldown.delete(profileId);
    this.failures.delete(profileId);
    this.nextAllowed.delete(profileId);
    this.host.changed();
    void this.tick();
  }

  // ───────────── user actions ─────────────

  add(
    jobs: {
      profileId: string | null;
      pool: string[];
      pinned: boolean;
      spec: JobRecord["spec"];
      estimate: number;
      parentOutputId?: string | null;
      origin?: JobOrigin | undefined;
      /** "ui" (default) or the API key that sent it (`key:<id>`), with its idempotency key and request hash. */
      owner?: string | undefined;
      idempotencyKey?: string | undefined;
      requestHash?: string | undefined;
    }[],
  ): string[] {
    const batchId = randomUUID();
    const rows = jobs.map((j) => ({ ...j, id: randomUUID(), batchId }));
    this.host.store.insertJobs(rows, this.host.now());
    this.host.changed();
    void this.tick();
    return rows.map((r) => r.id);
  }

  /**
   * A finished job's file was removed from this machine: fetch it again from Flow on the profile that holds it.
   * Only the download runs (the job keeps its Flow refs), so it costs no credit.
   */
  redownload(jobId: string) {
    const { store } = this.host;
    const j = store.getJob(jobId);
    if (!j) throw new StudioError("Không tìm thấy việc", "not_found");
    if (j.status !== "done" || !j.flow?.outputs.length || !j.profileId) throw new StudioError("Việc này không tải lại được từ Flow", "invalid");
    const now = this.host.now();
    store.updateJob(jobId, { status: "queued", stage: null, note: "Tải lại từ Flow — không tạo mới, không tốn credit", error: null, errorCode: null, attempts: 0, notBefore: null, finishedAt: null, updatedAt: now });
    this.host.changed();
    void this.tick();
  }

  cancel(jobId: string) {
    const j = this.host.store.getJob(jobId);
    if (!j) throw new StudioError("Không tìm thấy việc", "not_found");
    if (j.status === "queued") {
      const now = this.host.now();
      this.host.store.updateJob(jobId, { status: "cancelled", stage: null, note: null, finishedAt: now, updatedAt: now });
      this.host.changed();
      return;
    }
    if (j.status !== "running") return;
    for (const w of this.active.values()) if (w.jobId === jobId) w.abort.abort();
  }

  retry(jobId: string, force = false) {
    const { store } = this.host;
    const j = store.getJob(jobId);
    if (!j) throw new StudioError("Không tìm thấy việc", "not_found");
    if (j.status !== "failed" && j.status !== "cancelled") throw new StudioError("Việc này không ở trạng thái thử lại được", "invalid");
    const saved = store.outputsFor([jobId]).length;
    const mode = retryMode({ flow: j.flow, outputsSaved: saved, submitUncertain: j.pressedAt !== null && !j.flow });
    const now = this.host.now();
    if (mode === "blocked" && !force) {
      throw new StudioError("Không chắc Flow đã nhận lệnh lần trước. Kiểm tra trong Flow; nếu chưa có kết quả, bấm Tạo lại (có thể tốn credit).", "uncertain");
    }
    if (mode === "confirm" && !force) {
      throw new StudioError("Flow đã tạo xong việc này và mọi kết quả đã lưu. Tạo lại là một lần tạo mới và có thể tốn credit — cần xác nhận.", "confirm_paid");
    }
    if (mode === "resume") {
      store.updateJob(jobId, { status: "queued", stage: null, note: "Chỉ tải lại kết quả, không tạo mới", error: null, errorCode: null, attempts: 0, notBefore: null, finishedAt: null, updatedAt: now });
    } else {
      store.updateJob(jobId, {
        status: "queued",
        stage: null,
        note: null,
        error: null,
        errorCode: null,
        attempts: 0,
        notBefore: null,
        flow: null,
        pressedAt: null,
        submittedAt: null,
        price: null,
        charged: null,
        creditsAfter: null,
        finishedAt: null,
        startedAt: null,
        profileId: j.pinned ? j.profileId : null,
        updatedAt: now,
      });
    }
    this.host.changed();
    void this.tick();
  }

  remove(ids: string[]) {
    this.host.store.deleteJobs(ids);
    this.host.changed();
  }

  /**
   * The user took the profile back (closed its Chrome, opened it for sign-in…): stop its job and give it no
   * new work until released. A job Flow already accepted stays on it and resumes later.
   */
  hold(profileId: string, reason: string) {
    this.holds.set(profileId, reason);
    this.manualHolds.add(profileId);
    for (const w of this.workersOf(profileId)) w.abort.abort("hold");
    this.host.changed();
  }

  /** The profile is about to be deleted: stop its worker. */
  async forgetProfile(profileId: string) {
    const ws = this.workersOf(profileId);
    for (const w of ws) w.abort.abort();
    await Promise.allSettled(ws.map((w) => w.done));
    this.holds.delete(profileId);
    this.manualHolds.delete(profileId);
    this.cooldown.delete(profileId);
    this.waits.delete(profileId);
  }

  async shutdown() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    // Leave running jobs as "running": recover() puts them back (or flags an unknown submit) on next start.
    for (const w of this.active.values()) w.abort.abort();
    await Promise.allSettled([...this.active.values()].map((w) => w.done));
  }

  // ───────────── scheduling ─────────────

  async tick(): Promise<void> {
    if (this.stopped || this.ticking) return;
    this.watchdog();
    if (this.paused) return;
    this.ticking = true;
    try {
      this.schedule();
    } catch (e) {
      this.host.log("error", "queue tick failed", { error: e instanceof Error ? e.stack : String(e) });
    } finally {
      this.ticking = false;
    }
  }

  /** Stops pre-submit attempts that stopped moving, so a job never sits "running" on a profile without progress. */
  private watchdog() {
    const now = this.host.now();
    for (const w of this.active.values()) {
      const pid = w.profileId;
      if (w.pressed || w.accepted || w.abort.signal.aborted || now - w.progressAt < STALL_MS) continue;
      this.host.log("warn", "job stalled before submit", { job: w.jobId, profile: pid, idleMs: now - w.progressAt });
      w.abort.abort("stall");
    }
  }

  private schedule() {
    const { store } = this.host;
    const now = this.host.now();
    const queued = store.queuedJobs();
    const records = store.list();
    if (!queued.length) {
      this.waits.clear();
      this.jobWaits = {};
      return;
    }
    const s = this.host.settings();
    const spent = store.submittedSince(localDayStart(now));
    const characters = new Map(store.listCharacters(true).map((c) => [c.id, c]));
    this.waits.clear();
    const profiles: QueueProfile[] = records.map((rec) => {
      const id = rec.id;
      let blocked: string | null = this.holds.get(id) ?? null;
      const cool = this.cooldown.get(id) ?? 0;
      if (!blocked && cool > now) blocked = `Nghỉ sau lỗi tới ${new Date(cool).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
      if (!blocked && (this.nextAllowed.get(id) ?? 0) > now) blocked = "Đang nghỉ giữa hai việc";
      if (!blocked && !this.workersOf(id).length) {
        const r = this.host.readiness(id);
        // A closed Chrome the queue may open itself still takes work (the worker opens it).
        if (!r.ok && !(r.canStart && s.autoStartChrome)) {
          blocked = r.reason;
          this.waits.set(id, r.reason);
        }
      }
      const store_ = storeProjectOf(store.projectsOf(id));
      const ready = store_
        ? store
            .bindingsOf({ profileId: id })
            .filter((b) => b.projectId === store_.flowProjectId && b.flowCharacterRef && bindingState(b, characters.get(b.characterId)?.contentHash ?? "") === "ready")
            .map((b) => b.characterId)
        : [];
      return {
        id,
        name: rec.name,
        busy: this.busy(id),
        blocked,
        credits: usableCredits(rec.flow, now),
        spentToday: spentToday(spent, id, now),
        lastActiveAt: this.lastActive.get(id) ?? rec.lastOpenedAt,
        readyCharacters: ready,
      };
    });
    const jobs: QueueJob[] = queued.map((j) => ({
      id: j.id,
      profileId: j.profileId,
      pool: j.pool,
      // A job kept on its profile (Flow accepted it there, or a follow-up of a video in it) waits for that profile.
      pinned: j.pinned || j.profileId !== null,
      pinReason: j.spec.source || j.flow ? "source" : "batch",
      notBefore: j.notBefore,
      estimate: j.estimate,
      characters: j.spec.characters ?? [],
      // An API key's daily cap applies to new generations only; finishing a download Flow already charged never waits.
      ...(j.owner !== "ui" && !j.flow && j.pressedAt === null ? { owner: j.owner } : {}),
    }));
    const ownerCaps = this.host.ownerCaps?.();
    const plan = planSchedule(jobs, profiles, { maxConcurrent: s.maxConcurrent, running: this.active.size, dailyCap: s.dailyCreditCap, ...(ownerCaps ? { ownerCaps } : {}) }, now);
    for (const f of plan.fail) {
      store.updateJob(f.jobId, { status: "failed", error: f.error, errorCode: "profile_gone", finishedAt: now, updatedAt: now });
      this.host.changed();
    }
    const waits = JSON.stringify(plan.waiting);
    if (waits !== JSON.stringify(this.jobWaits)) {
      this.jobWaits = plan.waiting;
      this.host.changed();
    }
    const byId = new Map(records.map((r) => [r.id, r]));
    for (const a of plan.assign) {
      const job = queued.find((j) => j.id === a.jobId)!;
      this.startWorker(a.profileId, job, byId.get(a.profileId)!);
    }
  }

  private workersOf(profileId: string): Worker[] {
    return [...this.active.values()].filter((w) => w.profileId === profileId);
  }

  /** No room for another job: at the per-profile limit, or one of its jobs still needs (or may need) the page. */
  private busy(profileId: string): boolean {
    const ws = this.workersOf(profileId);
    if (!ws.length) return false;
    const s = this.host.settings();
    // Only "Tắt Chrome" frees the page for another job; any other wait mode keeps one job per profile.
    const max = this.host.jobsPerProfile ? this.host.jobsPerProfile() : s.waitMode === "closed" ? (s.jobsPerProfile ?? 1) : 1;
    if (ws.length >= Math.max(1, Math.floor(max)) || ws.some((w) => !w.accepted || !w.detached || w.abort.signal.aborted)) return true;
    // A job handed back to Flow's page reopened Chrome: nobody else drives it until that Chrome is closed again.
    return this.host.readiness(profileId).ok;
  }

  private startWorker(profileId: string, job: JobRecord, profile: ProfileRecord) {
    const abort = new AbortController();
    let key = profileId;
    for (let n = 2; this.active.has(key); n++) key = `${profileId}#${n}`;
    const w: Worker = { jobId: job.id, profileId, abort, done: Promise.resolve(), progressAt: this.host.now(), pressed: false, accepted: !!job.flow || !!job.pressedAt };
    this.active.set(key, w);
    w.done = this.work(profileId, job, profile, w).finally(() => {
      this.active.delete(key);
      if (w.resumeNow) this.nextAllowed.delete(profileId);
      else {
        const pace = this.host.settings().pacingSec * 1000;
        const r = this.host.random?.() ?? Math.random();
        this.nextAllowed.set(profileId, this.host.now() + Math.round(pace * (0.8 + 0.4 * r)));
      }
      this.host.changed();
    });
  }

  private async work(profileId: string, job: JobRecord, profile: ProfileRecord, w: Worker): Promise<void> {
    const { store } = this.host;
    const { abort } = w;
    const now = () => this.host.now();
    const set = (patch: Parameters<Store["updateJob"]>[1]) => {
      w.progressAt = now();
      store.updateJob(job.id, { ...patch, updatedAt: now() });
      this.host.changed();
    };
    set({ status: "running", profileId, stage: "waiting", note: null, error: null, errorCode: null, startedAt: now() });
    this.lastActive.set(profileId, now());
    let tab: TabControl | null = null;
    let light: LightWatch | null = null;
    let price: number | null = null;
    /** Balance Flow reported in this run before generate was pressed (to compare with what it took). */
    let creditsBefore: number | null = null;
    /** Flow made only some takes of this job (AC-DHT-21): shown with the done note. */
    let lostNote: string | null = null;
    try {
      const ready = this.host.readiness(profileId);
      if (!ready.ok) {
        set({ stage: "opening", note: "Mở Chrome của hồ sơ" });
        try {
          await this.host.startChrome(profileId);
        } catch (e) {
          if (e instanceof StudioError && e.code === "limit") {
            set({ status: "queued", stage: null, note: e.message, profileId: job.pinned ? profileId : null });
            return;
          }
          throw new FlowError(`Không mở được Chrome: ${e instanceof Error ? e.message : String(e)}`, "chrome", e instanceof StudioError ? e.code : "chrome");
        }
      }
      if (abort.signal.aborted) throw new Aborted();
      tab = await this.host.workTab(profileId);
      // Files the user removed from the machine are not "saved": a redownload fetches them again.
      const saved = new Set(store.outputsFor([job.id]).filter((o) => o.deletedAt === null).map((o) => o.mediaId));
      const kind = kindOf(job.spec.mode);
      const s = this.host.settings();
      const projects = store.projectsOf(profileId);
      // Work project of this job: where its source video is (follow-ups, resumes), else the current one.
      let plan: ProjectPlan;
      let retire: string | null = null;
      if (job.flow) plan = { kind: "source", projectId: job.flow.projectId };
      else if (job.spec.source) plan = { kind: "source", projectId: job.spec.source.projectId };
      else {
        const d = decideWorkProject(projects, now(), s.workItemsLimit);
        plan = d.action === "use" ? { kind: "work", use: d.flowProjectId, title: "" } : { kind: "work", use: null, title: d.title };
        retire = d.action === "create" ? d.retire : null;
      }
      const storeRow = storeProjectOf(projects);
      const characters: DriverCharacter[] = [];
      for (const cid of job.spec.characters ?? []) {
        const c = store.getCharacter(cid);
        if (!c || c.deletedAt !== null) throw new FlowError("Nhân vật đã bị xoá — bỏ nhân vật khỏi câu lệnh rồi thử lại", "content", "character_deleted");
        const portrait = store.getAsset(c.portrait);
        if (!portrait) throw new FlowError(`Ảnh chân dung của ${c.name} không còn trên máy`, "content", "portrait_missing");
        const binding = storeRow ? store.bindingsOf({ characterId: cid, profileId }).find((b) => b.projectId === storeRow.flowProjectId) : undefined;
        const ready = binding && binding.flowCharacterRef && bindingState(binding, c.contentHash) === "ready" ? binding.flowCharacterRef : null;
        // A failed build of this exact content already has its Flow character: finish that one.
        const resume = !ready && binding?.state === "failed" && binding.contentHash === c.contentHash ? binding.flowCharacterRef : null;
        characters.push({
          id: cid,
          name: c.name,
          ref: ready,
          resumeRef: resume,
          staleRef: !ready && !resume && binding?.flowCharacterRef ? binding.flowCharacterRef : null,
          build: { name: c.name, personality: c.personality, portraitFile: portrait.file, voice: c.voice },
        });
      }
      let workProject: string | null = null;
      // "Chờ nhẹ": only for a job generated in this run (a resumed one is watched in Flow's page), and only for
      // what passed live checks (LIGHT_QUALIFIED); anything else keeps waiting in the full Flow tab.
      if (s.waitMode !== "full" && !job.flow && !this.noLight.has(job.id) && (this.host.lightQualified ?? isLightQualified)(job.spec)) {
        light = new LightWatch({
          mode: s.waitMode,
          jobMode: job.spec.mode,
          tab,
          lease: () => this.host.leaseNetwork?.(profileId) ?? null,
          closeChrome: async () => {
            const shut = (await this.host.restChrome?.(profileId)) ?? false;
            if (shut) w.detached = true;
            return shut;
          },
          enabled: () => this.host.settings().waitMode !== "full",
          acceptedAt: () => store.getJob(job.id)?.submittedAt ?? now(),
          note: (text) => set({ stage: "generating", note: text }),
          log: (level, msg, meta) => this.host.log(level, msg, { profile: profileId, job: job.id, ...meta }),
          now,
          ...(this.host.lightOverrides ?? {}),
        });
      }
      const sourceOutput = job.spec.source ? store.outputsFor([job.spec.source.jobId]).find((o) => o.index === job.spec.source?.index) : undefined;
      const sourceFile = sourceOutput?.originalFile ?? sourceOutput?.file;
      const ctx: DriverContext = {
        light,
        tab,
        job: { id: job.id, spec: job.spec, flow: job.flow, saved },
        project: plan,
        store: { projectId: storeRow?.flowProjectId ?? null, title: STORE_PROJECT_TITLE },
        characters,
        checkPrice: (live, estimate, fixed) => this.gate(profileId, job, live, estimate, kind, fixed),
        agreeImageRights: () => this.host.settings().agreeImageRights !== false,
        asset: (token) => {
          const a = store.getAsset(token);
          return a ? { file: a.file, ext: path.extname(a.file).slice(1).toLowerCase() || (a.kind === "video" ? "mp4" : "jpg"), kind: a.kind ?? "image", rightsConfirmed: a.rightsConfirmedAt != null } : null;
        },
        uploadRef: (token, pid) => store.getUploadRef(token, profileId, pid),
        uploadDir: this.host.uploadDir(),
        exportDir: this.host.exportDir?.() ?? path.join(path.dirname(this.host.uploadDir()), "exports", profileId),
        destBase: (index) => {
          const day = new Date(job.createdAt);
          const folder = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
          // An upscaled copy is named after the video it came from, so the two sort side by side.
          const src = job.spec.mode === "video_upscale" ? job.spec.source : undefined;
          const suffix = VARIANT_SUFFIX[variantOf(job.spec)];
          const name = outputFileName({ createdAt: job.createdAt, prompt: job.spec.prompt, jobId: src?.jobId ?? job.id, index: src?.index ?? index, ext: "x", ...(suffix ? { suffix } : {}) });
          return path.join(this.host.libraryDir(), folder, name.replace(/\.x$/, ""));
        },
        download: async (url, destBase, signal) => {
          const maxBytes = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
          // While Chrome is closed for the wait, the job's own lease keeps the profile's route.
          const leased = light?.downloadPort();
          const proxyPort = leased !== undefined ? leased : this.host.forwarderPort(profileId);
          // A proxied profile never downloads directly (that would show the machine's own IP).
          if (profile.proxy && proxyPort === null) throw new DownloadError("Chưa có đường proxy của hồ sơ — em chưa tải để không lộ IP thật");
          // Flow's 12/2026 result links (`…/asb/<token>`) answer only to the signed-in browser (live 29/12/2026:
          // every cookie-less request ended in 403), so they are loaded through the profile's own Chrome — same
          // cookies, proxy and IP as the page. With Chrome closed the driver hands the job back to Flow's page.
          if (isAsbUrl(url)) {
            if (!tab || tab.closed) throw new DownloadError("Kết quả này chỉ tải được qua Chrome của hồ sơ (403)");
            const r = await tab.fetchStream(url, signal);
            if (r.status !== 200) {
              r.stream.resume();
              throw new DownloadError(`Chrome không tải được kết quả (mã ${r.status})`);
            }
            return saveMedia(r.stream, destBase, { maxBytes, declared: r.declared });
          }
          try {
            const r = await (this.host.download ?? downloadSigned)(url, destBase, { proxyPort, maxBytes, signal });
            if (r.via === "h2") this.host.log("info", "download via http/2", { job: job.id, profile: profileId });
            return r;
          } catch (e) {
            // Some Flow media links (e.g. Omni videos) refuse every cookie-less request (HTTP/1.1, then HTTP/2): load
            // them through the profile's own Chrome instead (same cookies, proxy and IP as the page). Only Google media
            // hosts are allowed. With Chrome closed for "chờ nhẹ" the driver hands the job back to Chrome instead.
            if (!(e instanceof DownloadError) || !/\((401|403)\)/.test(e.message) || !isAllowedMediaUrl(url) || !tab || tab.closed) throw e;
            this.host.log("info", "download via browser", { job: job.id, profile: profileId });
            const r = await tab.fetchStream(url, signal);
            if (r.status !== 200) {
              r.stream.resume();
              throw new DownloadError(`Chrome cũng không tải được kết quả (mã ${r.status})`);
            }
            return saveMedia(r.stream, destBase, { maxBytes, declared: r.declared });
          }
        },
        saveFile: async (file, destBase) => {
          const size = fs.statSync(file).size;
          return saveMedia(fs.createReadStream(file), destBase, { maxBytes: MAX_VIDEO_BYTES, declared: size });
        },
        ...(sourceFile && fs.existsSync(sourceFile) ? { joinExtension: async (clip: DownloadResult, destBase: string, signal: AbortSignal) => {
          // Flow 12/2026 hands back the whole extended video: joining the original in front would repeat it.
          const [clipSec, sourceSec] = await Promise.all([videoSeconds(clip.file), videoSeconds(sourceFile)]);
          const whole = extensionIsWhole(clipSec, sourceSec, job.spec.durationSec ?? 4);
          this.host.log("info", whole ? "extension is the whole video, kept as is" : "extension clip joined to the original", { job: job.id, profile: profileId, clipSec: Math.round(clipSec * 10) / 10, sourceSec: Math.round(sourceSec * 10) / 10 });
          if (whole) {
            const saved = await saveMedia(fs.createReadStream(clip.file), destBase, { maxBytes: MAX_VIDEO_BYTES, declared: fs.statSync(clip.file).size });
            fs.rmSync(clip.file, { force: true });
            return saved;
          }
          const temp = `${destBase}-joining.mp4`;
          try {
            await concatenateVideos([sourceFile, clip.file], temp, signal);
            return await saveMedia(fs.createReadStream(temp), destBase, { maxBytes: MAX_VIDEO_BYTES, declared: fs.statSync(temp).size });
          } finally { fs.rmSync(temp, { force: true }); }
        } } : {}),
        signal: abort.signal,
        log: (level, msg, meta) => this.host.log(level, msg, { profile: profileId, ...meta }),
      };
      const hooks: DriverHooks = {
        stage: (stage: JobStage, note?: string | null) => set({ stage, note: note ?? null }),
        projectReady: ({ id, role, created, title }) => {
          if (role === "work") workProject = id;
          if (!created) return;
          const t = now();
          if (role === "store") {
            const old = storeProjectOf(store.projectsOf(profileId));
            if (old && old.flowProjectId !== id) store.retireProject(profileId, old.flowProjectId, t);
          } else if (retire && retire !== id) store.retireProject(profileId, retire, t);
          store.addProject({ profileId, flowProjectId: id, role, title: title ?? "", localDay: localDayKey(t), appItems: 0, createdAt: t, retiredAt: null });
          if (role === "work") store.setFlowProject(profileId, id);
          this.host.log("info", "flow project created", { profile: profileId, role, renamed: title !== null });
        },
        projectBroken: (id) => {
          const t = now();
          store.retireProject(profileId, id, t);
          store.forgetUploads(profileId, id);
          for (const b of store.bindingsOf({ profileId })) if (b.projectId === id && b.state === "ready") store.putBinding({ ...b, state: "stale", syncedAt: t });
          if (retire === id) retire = null;
        },
        characterCreated: (characterId, ref, storeProjectId) => {
          const c = store.getCharacter(characterId);
          store.putBinding({ characterId, profileId, projectId: storeProjectId, flowCharacterRef: ref, flowVoiceRef: null, contentHash: c?.contentHash ?? "", state: "failed", error: "Đang dựng dở", syncedAt: now() });
        },
        characterBuilt: (characterId, ref, storeProjectId) => {
          const c = store.getCharacter(characterId);
          store.putBinding({ characterId, profileId, projectId: storeProjectId, flowCharacterRef: ref, flowVoiceRef: null, contentHash: c?.contentHash ?? "", state: "ready", error: null, syncedAt: now() });
          this.host.changed();
        },
        characterFailed: (characterId, error) => {
          const c = store.getCharacter(characterId);
          const sid = storeProjectOf(store.projectsOf(profileId))?.flowProjectId;
          if (!c || !sid) return;
          const prev = store.bindingsOf({ characterId, profileId }).find((b) => b.projectId === sid);
          // A build of an older content stays as it was (stale, renamed later); only this content's build is marked failed.
          if (prev && prev.contentHash !== c.contentHash) store.putBinding({ ...prev, error, syncedAt: now() });
          else store.putBinding({ characterId, profileId, projectId: sid, flowCharacterRef: prev?.flowCharacterRef ?? null, flowVoiceRef: prev?.flowVoiceRef ?? null, contentHash: c.contentHash, state: "failed", error, syncedAt: now() });
          this.host.changed();
        },
        uploaded: (token, pid, mediaId, itemId) => store.putUpload(token, profileId, pid, mediaId, now(), itemId),
        uploadGone: (token, pid) => store.forgetUpload(token, profileId, pid),
        credits: (n) => {
          if (!w.pressed) creditsBefore = n;
          store.setFlowCredits(profileId, n, now());
          this.host.changed();
        },
        pressing: (p) => {
          w.pressed = true;
          price = p;
          set({ pressedAt: now(), price: p });
        },
        submitted: (refs: FlowRefs, creditsAfter) => {
          job = { ...job, flow: refs };
          w.accepted = true;
          set({ flow: refs, submittedAt: now(), charged: price, creditsAfter });
          // Items the app made in its work project count towards rolling it over.
          if (plan.kind === "work" && refs.projectId === workProject) store.countProjectItems(profileId, refs.projectId, refs.outputs.length);
          this.host.log("info", "flow accepted job", { job: job.id, profile: profileId, outputs: refs.outputs.length, price, creditsAfter });
        },
        output: ({ index, mediaId, result }) => {
          const t = now();
          if (store.reviveOutput({ jobId: job.id, index, mediaId, file: result.file, bytes: result.bytes, sha256: result.sha256, mime: result.mime, createdAt: t })) {
            const revived = store.outputsFor([job.id]).find((o) => o.index === index && o.mediaId === mediaId && o.deletedAt === null);
            if (revived) this.host.outputSaved?.(revived.id);
            this.host.changed();
            return;
          }
          const outputId = randomUUID();
          store.insertOutput({
            id: outputId,
            jobId: job.id,
            index,
            kind: result.kind,
            file: result.file,
            bytes: result.bytes,
            sha256: result.sha256,
            mime: result.mime,
            mediaId,
            createdAt: now(),
            projectId: job.flow?.projectId ?? null,
            variant: variantOf(job.spec),
          });
          this.host.outputSaved?.(outputId);
          this.host.changed();
        },
        lost: (mediaIds, total) => {
          lostNote = lostTakesNote(total - mediaIds.length, total);
          this.host.log("warn", "flow made only some takes", { job: job.id, profile: profileId, made: total - mediaIds.length, total });
        },
      };
      const driver = this.host.createDriver ? this.host.createDriver(ctx, hooks) : new FlowDriver(ctx, hooks);
      await driver.run();
      const fin = store.getJob(job.id);
      // Only the run that pressed generate saw the balance before and after Flow took the credits; a resumed
      // run (download only) has no "before" of its own, so it adds no note (live 03/11: false "Flow trừ 0").
      const credit = fin && w.pressed ? doneNote({ estimate: fin.estimate, charged: fin.charged, creditsBefore, creditsAfter: fin.creditsAfter }) : null;
      const note = [lostNote, credit].filter(Boolean).join(" · ") || null;
      set({ status: "done", stage: null, note, finishedAt: now() });
      this.failures.delete(profileId);
      this.host.log("info", "job done", { job: job.id, profile: profileId });
    } catch (raw) {
      const stalled = abort.signal.reason === "stall" && !w.pressed && !w.accepted;
      const e = stalled ? new FlowError("Flow không phản hồi 2 phút — em dừng lần này và chuyển việc sang hồ sơ khác", "transient", "stall") : toFlowError(raw);
      const cur = store.getJob(job.id);
      if (!cur) return; // removed meanwhile
      if (e instanceof Aborted) {
        if (this.stopped) return; // app quitting: recover() decides on next start
        if (abort.signal.reason === "hold") {
          const back = cur.flow ? {} : { pressedAt: null };
          set({ status: "queued", stage: null, note: "Hồ sơ đang tạm dừng", profileId: cur.flow || job.pinned ? profileId : null, ...back });
          return;
        }
        const charged = cur.flow ? " Flow đã nhận lệnh nên credit đã trừ và Flow có thể vẫn tạo xong; Thử lại sẽ chỉ tải kết quả." : "";
        set({ status: "cancelled", stage: null, note: null, error: `Đã huỷ.${charged}`, errorCode: "cancelled", finishedAt: now() });
        return;
      }
      if (e instanceof FlowError && e.code === "light_recover" && cur.flow) {
        // Same job, same profile, at once, in Flow's own page — Flow already has it, nothing is generated again.
        this.noLight.add(job.id);
        w.resumeNow = true;
        this.host.log("info", "light wait handed back to flow", { job: job.id, profile: profileId, reason: e.message });
        set({ status: "queued", stage: null, note: e.message, profileId, notBefore: null });
        return;
      }
      const submitted = !!cur.flow;
      const recent = this.failures.get(profileId) ?? [];
      const d = decideFailure({ kind: e.kind, submitted, pinned: job.pinned, attempts: cur.attempts, recentProfileFailures: recent, now: now() });
      if (e.kind === "chrome" || e.kind === "transient") this.failures.set(profileId, [...recent.filter((t) => now() - t < 15 * 60_000), now()]);
      if (d.hold) this.holds.set(profileId, d.hold);
      if (d.cooldownUntil) this.cooldown.set(profileId, d.cooldownUntil);
      this.host.log("warn", "job failed", { job: job.id, profile: profileId, kind: e.kind, code: e.code, error: e.message, decision: d.job });
      // A click Flow never answered (not_sent) cost nothing: forget it so the job is not flagged uncertain.
      const pressed = e.code === "not_sent" ? { pressedAt: null, price: null } : {};
      if (d.job === "requeue") {
        set({
          status: "queued",
          stage: null,
          note: e.message,
          profileId: d.keepProfile ? profileId : null,
          notBefore: d.notBefore,
          attempts: d.countAttempt ? cur.attempts + 1 : cur.attempts,
          ...pressed,
        });
      } else {
        set({ status: "failed", stage: null, note: null, error: e.message, errorCode: e.code, finishedAt: now(), ...pressed });
      }
    } finally {
      light?.dispose();
      tab?.dispose();
      if (store.getJob(job.id)?.status !== "queued") this.noLight.delete(job.id);
    }
  }

  /**
   * Last check right before generate is pressed: per-job cap, the profile's daily cap and — for jobs an API key
   * created — that key's daily cap, all with the price Flow shows now (TECH-01: the scheduler only saw estimates).
   * A passing key job records the live price at once, so a parallel job of the same key counts it.
   */
  private gate(profileId: string, job: JobRecord, live: number | null, estimate: number, kind: "image" | "video", fixed?: { price: number; label: string }): GateResult {
    const { store } = this.host;
    const s = this.host.settings();
    const p = priceGate({ live, estimate, cap: s.jobCreditCap, kind, fixed });
    if (!p.ok) return p;
    const now = this.host.now();
    const d = dailyGate({ spent: spentToday(store.submittedSince(localDayStart(now)), profileId, now), price: p.price, cap: s.dailyCreditCap });
    if (!d.ok || job.owner === "ui") return d;
    const cur = store.getJob(job.id);
    // A job Flow already took is only being resumed: its credits were counted when it was accepted.
    if (!cur || cur.flow) return d;
    const cap = this.host.ownerCaps?.()[job.owner];
    if (cap && cap.cap > 0) {
      const own = cur.submittedAt === null && cur.status === "running" ? (cur.price ?? cur.estimate) : 0;
      const others = Math.max(0, cap.spent - own);
      if (others + d.price > cap.cap) {
        return { ok: false, code: "daily_cap", message: `Khoá API “${cap.name}” đã dùng ${others}/${cap.cap} credit hôm nay — việc này cần ${d.price}` };
      }
    }
    store.updateJob(job.id, { price: d.price, updatedAt: now });
    return d;
  }
}
