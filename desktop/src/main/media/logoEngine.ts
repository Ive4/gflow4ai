/**
 * Electron host of the bundled logo-removal engine (@pilio/gemini-watermark-remover 1.0.46, MIT, files pinned by
 * hash in scripts/logo-engine.mjs). The engine's own prebuilt page runs in a hidden, sandboxed window on its own
 * in-memory session that can reach nothing but logoengine://engine — no network, no permissions, no Node.
 * One video at a time; the window is closed after a short idle period to free memory.
 */
import { BrowserWindow, session as electronSession, type Session } from "electron";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import type { LogoEngine } from "./logo";

export const LOGO_SCHEME = "logoengine";
export const LOGO_SCHEME_PRIVILEGES = { scheme: LOGO_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } } as const;

const PARTITION = "logo-engine";
const ORIGIN = `${LOGO_SCHEME}://engine`;
const IDLE_CLOSE_MS = 90_000;
/** No change in the engine's progress for this long = stuck. */
const STALL_MS = 3 * 60_000;
const CHUNK = 4 * 1024 * 1024;
const DENOISE_BACKEND = "allenk-fdncnn-browser-spike";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".onnx": "application/octet-stream",
  ".json": "application/json",
};

const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export interface ElectronLogoEngineOptions {
  /** Folder with video-preview.html, video-app.js, models/, onnxruntime/ (out/logo-engine). */
  dir: string;
  log: (level: "info" | "warn" | "error", msg: string, meta?: Record<string, unknown>) => void;
  /** How the engine's window renders (default offscreen); the others exist for engine checks on real Windows. */
  mode?: "offscreen" | "hidden" | "parked" | undefined;
}

export function engineAvailable(dir: string): boolean {
  return fs.existsSync(path.join(dir, "video-preview.html")) && fs.existsSync(path.join(dir, "video-app.js"));
}

export function createElectronLogoEngine(opts: ElectronLogoEngineOptions): LogoEngine {
  const dir = path.resolve(opts.dir);
  const mode = opts.mode ?? "offscreen";
  let ses: Session | null = null;
  let win: BrowserWindow | null = null;
  let idle: ReturnType<typeof setTimeout> | null = null;
  /** The one input file the page may read right now (token → absolute path). */
  const inputs = new Map<string, string>();

  const ensureSession = (): Session => {
    if (ses) return ses;
    const s = electronSession.fromPartition(PARTITION, { cache: false });
    s.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
    s.setPermissionCheckHandler(() => false);
    s.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !(d.url.startsWith(`${ORIGIN}/`) || d.url.startsWith("blob:") || d.url.startsWith("data:")) }));
    s.protocol.handle(LOGO_SCHEME, async (req) => {
      const u = new URL(req.url);
      if (u.host !== "engine") return new Response("Not found", { status: 404 });
      const rel = decodeURIComponent(u.pathname);
      const isolation = { "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp", "cross-origin-resource-policy": "same-origin" };
      const input = /^\/input\/([0-9a-f]{32})$/.exec(rel);
      if (input) {
        const key = input[1];
        const file = key ? inputs.get(key) : undefined;
        if (!file) return new Response("Not found", { status: 404 });
        const st = await fs.promises.stat(file).catch(() => null);
        if (!st?.isFile()) return new Response("Not found", { status: 404 });
        const body = Readable.toWeb(fs.createReadStream(file)) as unknown as ReadableStream;
        return new Response(body, { headers: { "content-type": "application/octet-stream", "content-length": String(st.size), "cache-control": "no-store", ...isolation } });
      }
      const file = path.normalize(path.join(dir, rel === "/" ? "/video-preview.html" : rel));
      if (!file.startsWith(dir + path.sep)) return new Response("Forbidden", { status: 403 });
      try {
        const data = await fs.promises.readFile(file);
        const ext = path.extname(file).toLowerCase();
        return new Response(new Uint8Array(data), {
          headers: { "content-type": MIME[ext] ?? "application/octet-stream", "x-content-type-options": "nosniff", "cache-control": "no-cache", ...(ext === ".html" ? { "content-security-policy": CSP } : {}), ...isolation },
        });
      } catch {
        return new Response("Not found", { status: 404 });
      }
    });
    ses = s;
    return s;
  };

  const ensureWindow = async (): Promise<BrowserWindow> => {
    if (win && !win.isDestroyed()) return win;
    const s = ensureSession();
    const offscreen = mode === "offscreen";
    const w = new BrowserWindow({
      show: false,
      width: 1280,
      height: 900,
      paintWhenInitiallyHidden: true,
      skipTaskbar: true,
      focusable: mode !== "parked",
      webPreferences: { session: s, sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, backgroundThrottling: false, spellcheck: false, devTools: false, offscreen },
    });
    if (offscreen) w.webContents.setFrameRate(30);
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (e, url) => {
      if (!url.startsWith(`${ORIGIN}/`)) e.preventDefault();
    });
    w.webContents.on("render-process-gone", (_e, d) => opts.log("warn", "logo engine gone", { reason: d.reason }));
    // Only the engine's own warnings/errors (it never sees file names or paths: the input is a blob).
    let logged = 0;
    w.webContents.on("console-message", (e) => {
      const ev = e as unknown as { level?: string | number; message?: string };
      const level = String(ev.level ?? "");
      if (logged >= 40 || !(level === "warning" || level === "error" || level === "2" || level === "3")) return;
      logged++;
      opts.log("warn", "logo engine console", { level, message: String(ev.message ?? "").slice(0, 400) });
    });
    w.on("closed", () => {
      if (win === w) win = null;
    });
    win = w;
    await w.loadURL(`${ORIGIN}/video-preview.html`);
    if (mode === "parked") {
      // Shown but off every display: the page renders like a visible tab, without a taskbar button or focus.
      w.setPosition(-32000, -32000);
      w.showInactive();
    }
    return w;
  };

  const scheduleIdle = () => {
    if (idle) clearTimeout(idle);
    idle = setTimeout(() => {
      idle = null;
      if (win && !win.isDestroyed()) win.destroy();
      win = null;
    }, IDLE_CLOSE_MS);
    idle.unref?.();
  };

  return {
    async clean({ file, kind = "video", mime = "video/mp4", bitrateMbps, signal, onProgress }) {
      if (idle) clearTimeout(idle);
      const token = randomBytes(16).toString("hex");
      inputs.set(token, file);
      let w: BrowserWindow | null = null;
      try {
        // A fresh page per video: the engine keeps per-file state and its own batch queue.
        if (win && !win.isDestroyed()) win.destroy();
        win = null;
        w = await ensureWindow();
        const activeWindow = w;
        const run = (js: string) => activeWindow.webContents.executeJavaScript(js, true);
        const bps = Math.round(bitrateMbps * 1_000_000);
        if (kind === "image") {
          if (signal.aborted) throw new Error("cancelled");
          const cancel = () => { if (!activeWindow.isDestroyed()) activeWindow.destroy(); };
          signal.addEventListener("abort", cancel, { once: true });
          try {
            await run(`(async () => {
              const { removeWatermarkFromImage } = await import('./logo-image.js');
              const r = await fetch(${JSON.stringify(`${ORIGIN}/input/${token}`)});
              if (!r.ok) throw new Error('input ' + r.status);
              const blob = await r.blob();
              const url = URL.createObjectURL(blob);
              try {
                const image = new Image(); image.src = url; await image.decode();
                const { canvas, meta } = await removeWatermarkFromImage(image, { adaptiveMode: 'auto' });
                if (!meta?.applied || meta.selectionDebug?.hardReject || meta.decisionPath?.decision !== 'accept' || meta.decisionPath?.detectionCandidate?.evidence?.productionEvidence !== true) throw new Error('low confidence: no watermark');
                const type = ${JSON.stringify(mime)};
                if (!['image/png','image/jpeg','image/webp'].includes(type)) throw new Error('unsupported image format');
                window.__fsOut = canvas.convertToBlob ? await canvas.convertToBlob({ type, quality: 0.98 }) : await new Promise((ok, bad) => canvas.toBlob(b => b ? ok(b) : bad(new Error('image export failed')), type, 0.98));
                if (window.__fsOut.type !== type) throw new Error('image format mismatch');
                return true;
              } finally { URL.revokeObjectURL(url); }
            })()`);
          } finally { signal.removeEventListener("abort", cancel); }
        } else {
        await run(`(async () => {
          // A hidden window paints no frames, so requestAnimationFrame never fires; the engine yields through
          // MessageChannel instead when the page reports itself hidden (its own background-tab path).
          Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
          Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
          window.__gwrDisableWebGpuDenoise = true;
          window.__gwrVideoOverrideDenoiseBackend = ${JSON.stringify(DENOISE_BACKEND)};
          window.__gwrVideoOverrideAllowLowConfidence = false;
          window.__gwrVideoOverrideBitrate = ${bps};
          const r = await fetch(${JSON.stringify(`${ORIGIN}/input/${token}`)});
          if (!r.ok) throw new Error("input " + r.status);
          const blob = await r.blob();
          const f = new File([blob], "flow-video.mp4", { type: "video/mp4" });
          const dt = new DataTransfer();
          dt.items.add(f);
          const input = document.getElementById("fileInput");
          input.files = dt.files;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        })()`);
        // The page enables its button once it has read the file.
        const readyBy = Date.now() + 30_000;
        while (!(await run(`!!document.getElementById("processBtn") && !document.getElementById("processBtn").disabled`))) {
          if (signal.aborted) throw new Error("cancelled");
          if (Date.now() > readyBy) throw new Error("engine did not accept the file (timeout)");
          await new Promise((r) => setTimeout(r, 250));
        }
        await run(`document.getElementById("processBtn").click(), true`);
        let last = "";
        let lastAt = Date.now();
        const startedAt = Date.now();
        let beatAt = startedAt;
        for (;;) {
          if (signal.aborted) {
            await run(`document.getElementById("cancelBtn")?.click(), true`).catch(() => undefined);
            throw new Error("cancelled");
          }
          const snap = (await run(`(() => {
            const s = document.getElementById("status");
            const p = globalThis.__gwrVideoCliProgress;
            return { tone: s?.dataset?.tone || "", text: s?.textContent || "", progress: typeof p?.progress === "number" ? p.progress : null, frames: p?.processedFrames ?? null, bar: document.getElementById("progressBar")?.style?.width || "" };
          })()`)) as { tone: string; text: string; progress: number | null; frames: number | null; bar: string };
          if (Date.now() - beatAt > 30_000) {
            beatAt = Date.now();
            opts.log("info", "logo engine working", { mode, bar: snap.bar, progress: snap.progress, frames: snap.frames, s: Math.round((Date.now() - startedAt) / 1000) });
          }
          if (snap.tone === "error") throw new Error(snap.text || "engine error");
          if (snap.tone === "success" && (await run(`(() => { const a = document.getElementById("downloadBtn"); return !!a?.href && a.href.startsWith("blob:") && a.getAttribute("aria-disabled") !== "true"; })()`))) break;
          const key = `${snap.progress}|${snap.frames}|${snap.bar}|${snap.text}`;
          if (key !== last) {
            last = key;
            lastAt = Date.now();
            if (snap.progress !== null) onProgress?.(snap.progress);
          } else if (Date.now() - lastAt > STALL_MS) {
            throw new Error(`engine made no progress (timeout) at ${snap.progress ?? "-"}: ${snap.text.slice(0, 200)}`);
          }
          await new Promise((r) => setTimeout(r, 1000));
        }
        await run(`(async () => {
          const a = document.getElementById("downloadBtn");
          window.__fsOut = await (await fetch(a.href)).blob();
          return true;
        })()`);
        }
        if (signal.aborted) throw new Error("cancelled");
        const size = (await run(`window.__fsOut.size`)) as number;
        const parts: Buffer[] = [];
        for (let at = 0; at < size; at += CHUNK) {
          const b64 = (await run(`(async () => {
            const part = window.__fsOut.slice(${at}, ${Math.min(size, at + CHUNK)});
            const r = new FileReader();
            return await new Promise((ok, bad) => { r.onerror = () => bad(r.error); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.readAsDataURL(part); });
          })()`)) as string;
          parts.push(Buffer.from(b64, "base64"));
        }
        const out = Buffer.concat(parts);
        if (out.length !== size) throw new Error("engine output incomplete");
        return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
      } finally {
        inputs.delete(token);
        if (w && !w.isDestroyed()) await w.webContents.executeJavaScript("window.__fsOut = null; true", true).catch(() => undefined);
        scheduleIdle();
      }
    },
    dispose() {
      if (idle) clearTimeout(idle);
      if (win && !win.isDestroyed()) win.destroy();
      win = null;
    },
  };
}
