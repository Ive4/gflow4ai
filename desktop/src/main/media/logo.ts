/**
 * "去除 Gemini 水印": cleans downloaded Flow videos one at a time with the bundled engine and keeps the original.
 * The cleaned copy takes the output's place in the library only after it checks out (same length, sane size);
 * the original moves to the "含水印原文件" folder next to it. Any doubt leaves the original untouched.
 * No Electron here: the engine is injected (media/logoEngine.ts in the app, a fake in tests).
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { acceptCleaned, acceptCleanedImage, cleanBitrateMbps, logoFailure, ORIGINALS_DIR, shouldCleanLogo } from "../../../../src/studio/domain/logo";
import type { Store } from "../store";

export interface LogoEngine {
  clean(input: { file: string; kind?: "image" | "video"; mime?: string; bitrateMbps: number; signal: AbortSignal; onProgress?: (p: number) => void }): Promise<Uint8Array>;
  dispose?(): void;
}

export interface LogoCleanerDeps {
  store: Store;
  /** null = this build ships no engine (dev/test without assets). */
  engine: LogoEngine | null;
  probe: (file: string) => Promise<number | null>;
  probeImage?: (file: string) => Promise<{ width: number; height: number } | null>;
  log: (level: "info" | "warn" | "error", msg: string, meta?: Record<string, unknown>) => void;
  changed: () => void;
  /** Whole-video limit (default 20 min). */
  timeoutMs?: number;
}

export class LogoCleaner {
  private readonly queue: string[] = [];
  private running: string | null = null;
  private abort: AbortController | null = null;
  private stopped = false;

  constructor(private readonly deps: LogoCleanerDeps) {}

  get available(): boolean {
    return this.deps.engine !== null;
  }

  /** Queues a saved video (idempotent). `force` = the person asked for this one, whatever the setting. */
  enqueue(outputId: string, opts: { enabled: boolean; force?: boolean }): boolean {
    const out = this.deps.store.getOutput(outputId);
    if (!out || out.deletedAt !== null || out.originalFile) return false;
    if (!shouldCleanLogo({ enabled: opts.enabled || !!opts.force, kind: out.kind, bytes: out.bytes })) return false;
    if (this.running === outputId || this.queue.includes(outputId)) return true;
    this.deps.store.setOutputLogo(outputId, "pending", null);
    this.queue.push(outputId);
    this.deps.changed();
    void this.pump();
    return true;
  }

  /** At start: videos left "pending" when the app closed are cleaned again. */
  resume(): void {
    for (const o of this.deps.store.pendingLogoOutputs()) this.enqueue(o.id, { enabled: true, force: true });
  }

  /** Waits for the current video (tests). */
  async idle(): Promise<void> {
    while (this.running || this.queue.length) await new Promise((r) => setTimeout(r, 5));
  }

  stop(): void {
    this.stopped = true;
    this.queue.length = 0;
    this.abort?.abort();
    this.deps.engine?.dispose?.();
  }

  private async pump(): Promise<void> {
    if (this.running || this.stopped) return;
    const id = this.queue.shift();
    if (!id) return;
    this.running = id;
    try {
      await this.cleanOne(id);
    } catch (e) {
      if (this.stopped) return;
      this.deps.log("error", "logo cleaner crashed", { output: id, error: e instanceof Error ? e.stack : String(e) });
      this.finish(id, "failed", "未能去除水印 — 已保留原文件");
    } finally {
      this.running = null;
      this.abort = null;
      if (!this.stopped) {
        this.deps.changed();
        void this.pump();
      }
    }
  }

  private finish(id: string, state: "none" | "failed", note: string) {
    if (this.stopped) return;
    if (this.deps.store.getOutput(id)) this.deps.store.setOutputLogo(id, state, note);
  }

  private async cleanOne(id: string): Promise<void> {
    const { store, engine, log, probe } = this.deps;
    const out = store.getOutput(id);
    if (!out || out.deletedAt !== null || out.originalFile) return;
    if (!engine) return this.finish(id, "failed", "此应用版本未内置去水印引擎 — 已保留原文件");
    const st = await fs.stat(out.file).catch(() => null);
    if (this.stopped) return;
    if (!st?.isFile()) return this.finish(id, "failed", "结果文件已不在本机");
    const sourceMs = out.kind === "video" ? out.durationMs ?? (await probe(out.file).catch(() => null)) : null;
    const sourceImage = out.kind === "image" ? await this.deps.probeImage?.(out.file).catch(() => null) ?? null : null;
    if (this.stopped) return;
    if (out.kind === "image" && !sourceImage) return this.finish(id, "failed", "无法读取原图 — 已保留原文件");
    const started = Date.now();
    this.abort = new AbortController();
    const timer = setTimeout(() => this.abort?.abort(), this.deps.timeoutMs ?? 20 * 60_000);
    let data: Uint8Array;
    try {
      data = await engine.clean({ file: out.file, kind: out.kind, mime: out.mime, bitrateMbps: cleanBitrateMbps({ bytes: st.size, durationMs: sourceMs }), signal: this.abort.signal });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const f = logoFailure(this.abort.signal.aborted && !this.stopped ? `timeout ${msg}` : msg);
      log(f.state === "none" ? "info" : "warn", "logo not removed", { output: id, reason: msg.slice(0, 300) });
      if (this.stopped) return; // stays "pending": picked up again next start
      return this.finish(id, f.state, f.note);
    } finally {
      clearTimeout(timer);
    }
    if (this.stopped) return;
    const dir = path.dirname(out.file);
    const base = path.basename(out.file);
    const part = path.join(dir, `.${base}.logo-${id.slice(0, 8)}.part`);
    await fs.writeFile(part, data);
    const check = out.kind === "image"
      ? acceptCleanedImage({ source: sourceImage, cleaned: await this.deps.probeImage?.(part).catch(() => null) ?? null, cleanedBytes: data.byteLength })
      : acceptCleaned({ sourceMs, cleanedMs: await probe(part).catch(() => null), cleanedBytes: data.byteLength, sourceBytes: st.size });
    if (this.stopped) {
      await fs.rm(part, { force: true });
      return;
    }
    if (!check.ok) {
      await fs.rm(part, { force: true });
      log("warn", "logo cleaned copy refused", { output: id, reason: check.reason });
      return this.finish(id, "failed", `${check.reason} — 已保留原文件`);
    }
    // The output may have been deleted or downloaded again meanwhile: then the cleaned copy is dropped.
    const now = store.getOutput(id);
    if (!now || now.deletedAt !== null || now.file !== out.file || now.sha256 !== out.sha256) {
      await fs.rm(part, { force: true });
      return;
    }
    const origDir = path.join(dir, ORIGINALS_DIR);
    await fs.mkdir(origDir, { recursive: true });
    const original = await freePath(origDir, base);
    await fs.rename(out.file, original);
    try {
      await fs.rename(part, out.file);
    } catch (e) {
      await fs.rename(original, out.file).catch(() => undefined);
      await fs.rm(part, { force: true });
      throw e;
    }
    const sha256 = createHash("sha256").update(data).digest("hex");
    store.replaceOutputFile(id, { bytes: data.byteLength, sha256, originalFile: original, note: null });
    log("info", "logo removed", { output: id, ms: Date.now() - started, bytesIn: st.size, bytesOut: data.byteLength });
  }
}

async function freePath(dir: string, name: string): Promise<string> {
  const ext = path.extname(name);
  const stem = name.slice(0, name.length - ext.length);
  for (let i = 0; i < 1000; i++) {
    const p = path.join(dir, i === 0 ? name : `${stem} (${i + 1})${ext}`);
    const exists = await fs.lstat(p).then(() => true, () => false);
    if (!exists) return p;
  }
  throw new Error("no free name for the original");
}
