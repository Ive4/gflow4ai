/**
 * "Chờ nhẹ" for one accepted job (docs/build-2.1/spec.md). After Flow took the job, its own page keeps asking for
 * the status (`jwpduf`); the watch captures that read (URL, body, Chrome's wire headers — memory only), proves it
 * answers through the browser, then leaves Flow's heavy page:
 *
 *   light   the work tab goes to a tiny same-origin page and the read runs there (Chrome's own session/network)
 *   closed  the read also answers over HTTP/2 through the profile's own route, so Chrome is closed and the
 *           profile's network route is kept for the job (never direct for a proxied profile)
 *
 * Generation is never touched. Before leaving Flow's page, any doubt keeps the job there (`"browser"`); after it,
 * any doubt is a `light_recover` FlowError and the queue resumes the same job in Flow's page — never a new one.
 */
import { lightEligible, pollDelayMs, readVerdict, retryAfterMs, RECOVERY_NOTE, TRACK, TRACKING_LABEL, type TrackingMode } from "../../../../src/studio/domain/lightwait";
import type { JobMode } from "../../../../src/studio/domain/flow";
import { Aborted, type SentRequest } from "../chrome/tab";
import { FlowError } from "./driver";
import { browserReadExpression, coversMedia, isReadOnlyRequest, lookupUrl, mediaLookup, readH2, readRpc, statusFacts, type ReadAnswer, type ReadRequest, type ReadRoute } from "./flowread";
import { isBatchExecute, isFailedStatus, isStatusRpc, type MediaState } from "./protocol";

/** A tiny Flow page (448-byte JSON, same origin): keeps the session's origin with almost no memory (P0a live). */
export const LIGHT_URL = "https://flow.google.com/_/AiSandboxAngularFrontend/manifest.json";

export interface WatchTab {
  readonly closed: boolean;
  onRequestSent(filter: (url: string) => boolean, cb: (r: SentRequest) => void): () => void;
  evaluate<T>(expression: string): Promise<T>;
  navigate(url: string): Promise<void>;
}

/** The profile's network route kept for the job while Chrome is closed. */
export interface NetworkLease {
  route: ReadRoute;
  /** Forwarder port for downloads (null = direct profile). */
  port: number | null;
  release(): void;
  /** The person opened this profile's Chrome themselves meanwhile. */
  onTakeover(cb: () => void): () => void;
}

export interface LightDeps {
  mode: "light" | "closed";
  jobMode: JobMode;
  tab: WatchTab;
  /** Keeps the profile's network route for this job; null when it cannot (Chrome not controlled, no forwarder). */
  lease(): NetworkLease | null;
  /** Closes the profile's Chrome for the wait; false when not allowed now (window out, someone watching…). */
  closeChrome(): Promise<boolean>;
  /** The person still wants this way of waiting (switching to "Giữ Flow mở" hands the job back to Flow's page). */
  enabled?: () => boolean;
  /** When Flow accepted the job (the deadline counts from here, also across recoveries). */
  acceptedAt(): number;
  /** Shows how the job is being watched (stage note). */
  note(text: string): void;
  log(level: "info" | "warn", msg: string, meta?: Record<string, unknown>): void;
  now?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  random?: () => number;
  /** Tests: the HTTP/2 read. */
  nodeRead?: (req: ReadRequest, route: ReadRoute, signal: AbortSignal) => Promise<ReadAnswer>;
  /** Tests shorten the waits. */
  timing?: Partial<Record<"captureMs" | "detachedMaxMs" | "deadlineMs", number>>;
}

export type WatchResult = "done" | "browser";

const recover = (why: keyof typeof RECOVERY_NOTE) => new FlowError(RECOVERY_NOTE[why], "transient", "light_recover");

const defaultSleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Aborted());
    const t = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(new Aborted());
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });

export class LightWatch {
  private templates: ReadRequest[] = [];
  private offCapture: (() => void) | null = null;
  private leaseHeld: NetworkLease | null = null;
  private offTakeover: (() => void) | null = null;
  private takenOver = false;
  private mode: TrackingMode = "browser";
  private template: ReadRequest | null = null;
  private readonly now: () => number;
  private readonly sleep: (ms: number, signal: AbortSignal) => Promise<void>;
  private readonly random: () => number;
  private readonly nodeRead: (req: ReadRequest, route: ReadRoute, signal: AbortSignal) => Promise<ReadAnswer>;
  private readonly t: Record<"captureMs" | "detachedMaxMs" | "deadlineMs", number>;

  constructor(private readonly d: LightDeps) {
    this.now = d.now ?? Date.now;
    this.sleep = d.sleep ?? defaultSleep;
    this.random = d.random ?? Math.random;
    this.nodeRead = d.nodeRead ?? ((req, route, signal) => readH2(req, route, signal, { timeoutMs: TRACK.requestTimeoutMs }));
    this.t = { captureMs: TRACK.captureMs, detachedMaxMs: TRACK.detachedMaxMs, deadlineMs: TRACK.deadlineMs, ...d.timing };
  }

  /** How the job is watched now. */
  get tracking(): TrackingMode {
    return this.mode;
  }

  /** Download route while Chrome is closed (undefined = not in charge, use the running Chrome's forwarder). */
  downloadPort(): number | null | undefined {
    return this.mode === "closed" && this.leaseHeld ? this.leaseHeld.port : undefined;
  }

  /** Starts listening to the page's read requests (before generate is pressed, so the first polls are seen). */
  arm(): void {
    if (this.offCapture) return;
    this.offCapture = this.d.tab.onRequestSent(isBatchExecute, (r) => {
      if (!isReadOnlyRequest(r) || !isStatusRpc(readRpc(r))) return;
      this.templates.push({ url: r.url, body: r.body, headers: r.headers });
      if (this.templates.length > 8) this.templates.shift();
    });
  }

  /**
   * Watches the accepted job until every output is done. `"browser"`: nothing changed, keep watching in Flow's
   * page. `"done"`: `known` holds every output as done, with its signed URL when Flow gave one.
   */
  async watch(a: { ids: string[]; kind: "image" | "video"; known: Map<string, MediaState>; saved: ReadonlySet<string>; projectId: string; signal: AbortSignal }): Promise<WatchResult> {
    const refs = { projectId: a.projectId, outputs: a.ids.map((mediaId) => ({ mediaId, itemId: null })) };
    if (!lightEligible(this.d.jobMode, refs, a.saved)) return "browser";
    this.arm();
    const accepted = this.d.acceptedAt();
    // 1. The page's own status read for exactly this job's media.
    const tpl = await this.capture(a.ids, accepted, a.signal);
    if (!tpl) {
      this.d.log("info", "light wait: no status read to reuse, staying in flow", { mode: this.d.mode });
      return "browser";
    }
    this.template = tpl;
    // 2. Control read through the browser: the read must answer as this session before anything changes.
    const control = await this.browserRead(tpl);
    const cv = readVerdict(statusFacts(control, a.ids, a.kind, new Map()));
    if (cv !== "running" && cv !== "done") {
      this.d.log("info", "light wait: control read not usable, staying in flow", { verdict: cv, code: control.code });
      return "browser";
    }
    // 3. Closed mode: the same read over HTTP/2 through the profile's route must also answer.
    let closed = false;
    if (this.d.mode === "closed") {
      const lease = this.d.lease();
      if (lease) {
        const viaNode = await this.nodeRead(tpl, lease.route, a.signal).catch(() => ({ code: 0, body: "", retryAfter: null, via: "none" as const }));
        const nv = readVerdict(statusFacts(viaNode, a.ids, a.kind, new Map()));
        if (nv === "running" || nv === "done") {
          this.leaseHeld = lease;
          closed = true;
        } else {
          lease.release();
          this.d.log("info", "light wait: http/2 control read not usable, keeping chrome light", { verdict: nv, code: viaNode.code, via: viaNode.via });
        }
      }
    }
    // 4. Leave Flow's heavy page. From here every doubt resumes the same job in Flow.
    if (this.d.tab.closed) return "browser";
    await this.d.tab.navigate(LIGHT_URL);
    this.mode = "light";
    if (closed) {
      this.offTakeover = this.leaseHeld!.onTakeover(() => {
        this.takenOver = true;
      });
      const shut = await this.d.closeChrome().catch(() => false);
      if (shut) this.mode = "closed";
      else {
        this.offTakeover();
        this.offTakeover = null;
        this.leaseHeld!.release();
        this.leaseHeld = null;
      }
    }
    this.d.log("info", "light wait started", { tracking: this.mode, outputs: a.ids.length });
    const leftAt = this.now();
    try {
      await this.poll(tpl, a, accepted, leftAt);
      await this.resolveUrls(tpl, a);
    } catch (e) {
      if (e instanceof FlowError || e instanceof Aborted || a.signal.aborted) throw e;
      this.d.log("warn", "light wait error", { error: e instanceof Error ? e.message : String(e) });
      throw recover("unknown");
    }
    return "done";
  }

  /** A fresh signed URL for a refused download (the page's own lookup, once). */
  async refreshUrl(mediaId: string, kind: "image" | "video", signal: AbortSignal): Promise<string | null> {
    if (!this.template || this.mode === "browser") return null;
    const ans = await this.read(mediaLookup(this.template, mediaId), signal).catch(() => null);
    return ans ? lookupUrl(ans, mediaId, kind) : null;
  }

  dispose(): void {
    this.offCapture?.();
    this.offCapture = null;
    this.offTakeover?.();
    this.offTakeover = null;
    this.leaseHeld?.release();
    this.leaseHeld = null;
    this.templates = [];
    this.template = null;
  }

  private async capture(ids: string[], accepted: number, signal: AbortSignal): Promise<ReadRequest | null> {
    for (;;) {
      const hit = [...this.templates].reverse().find((r) => coversMedia(r, ids));
      if (hit) return hit;
      if (this.now() - accepted > this.t.captureMs || this.d.tab.closed) return null;
      await this.sleep(500, signal);
    }
  }

  private async browserRead(req: ReadRequest): Promise<ReadAnswer> {
    if (this.d.tab.closed) return { code: 0, body: "", retryAfter: null, via: "none" };
    try {
      const r = await this.d.tab.evaluate<{ code: number; body: string; retryAfter: string | null }>(browserReadExpression(req));
      return { code: Number(r?.code ?? 0), body: String(r?.body ?? ""), retryAfter: r?.retryAfter ?? null, via: "browser" };
    } catch {
      return { code: 0, body: "", retryAfter: null, via: "none" };
    }
  }

  private read(req: ReadRequest, signal: AbortSignal): Promise<ReadAnswer> {
    if (this.mode === "closed") return this.nodeRead(req, this.leaseHeld!.route, signal).catch(() => ({ code: 0, body: "", retryAfter: null, via: "none" as const }));
    return this.browserRead(req);
  }

  private async poll(tpl: ReadRequest, a: { ids: string[]; kind: "image" | "video"; known: Map<string, MediaState>; signal: AbortSignal }, accepted: number, leftAt: number) {
    let n = 0;
    let retries = 0;
    let wait = pollDelayMs(n++, this.random);
    for (;;) {
      this.d.note(`${TRACKING_LABEL[this.mode]} · kiểm lại lúc ${new Date(this.now() + wait).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
      await this.sleep(wait, a.signal);
      if (this.takenOver) throw recover("user");
      if (this.d.enabled && !this.d.enabled()) throw recover("off");
      const t = this.now();
      if (t - accepted > this.t.deadlineMs) throw recover("deadline");
      if (this.mode === "closed" && t - leftAt > this.t.detachedMaxMs) throw recover("deadline");
      if (this.mode === "light" && this.d.tab.closed) throw recover("retry");
      const ans = await this.read(tpl, a.signal);
      if (a.signal.aborted) throw new Aborted();
      const v = readVerdict(statusFacts(ans, a.ids, a.kind, a.known));
      switch (v) {
        case "done":
          this.d.log("info", "light wait: flow reports done", { tracking: this.mode, reads: n });
          return;
        case "running":
          retries = 0;
          wait = pollDelayMs(n++, this.random);
          break;
        case "failed":
          throw new FlowError("Flow báo tạo không thành công (có thể nội dung bị chặn)", "generation", "status_failed");
        case "rate":
          wait = retryAfterMs(ans.retryAfter, this.now());
          this.d.log("info", "light wait: flow asks to slow down", { waitMs: wait });
          break;
        case "retry":
          if (retries >= TRACK.retryMs.length) throw recover("retry");
          wait = TRACK.retryMs[retries++]!;
          break;
        case "auth":
        case "unknown":
          this.d.log("warn", "light wait: read refused, back to flow", { verdict: v, code: ans.code, via: ans.via, tracking: this.mode });
          throw recover(v);
      }
    }
  }

  /** Every output gets its signed URL from the page's own media lookup when the status did not carry it. */
  private async resolveUrls(tpl: ReadRequest, a: { ids: string[]; kind: "image" | "video"; known: Map<string, MediaState>; signal: AbortSignal }) {
    for (const id of a.ids) {
      const m = a.known.get(id);
      // A take Flow reported as failed has nothing to fetch; the driver records it as not made.
      if (m?.urls[a.kind] || (m && isFailedStatus(m.status))) continue;
      const ans = await this.read(mediaLookup(tpl, id), a.signal);
      const url = lookupUrl(ans, id, a.kind);
      if (url && m) a.known.set(id, { ...m, urls: { ...m.urls, [a.kind]: url } });
      // With Chrome still open the driver can read the link from Flow's edit view; closed, it cannot.
      else if (!url && this.mode === "closed") throw recover("download");
    }
  }
}
