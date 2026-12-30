/** Finds an installed Chrome Stable (never Electron's Chromium) and reads its version from the install folder. */
import fs from "node:fs";
import path from "node:path";

export interface ChromeInstall {
  found: boolean;
  path: string | null;
  version: string | null;
}

export function chromeCandidates(env: NodeJS.ProcessEnv, platform: NodeJS.Platform): string[] {
  if (platform === "win32") {
    const roots = [env["PROGRAMFILES"], env["PROGRAMFILES(X86)"], env["LOCALAPPDATA"], "C:\\Program Files", "C:\\Program Files (x86)"].filter(
      (r): r is string => !!r,
    );
    return [...new Set(roots.map((r) => path.win32.join(r, "Google", "Chrome", "Application", "chrome.exe")))];
  }
  if (platform === "darwin") {
    const home = env["HOME"];
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      ...(home ? [path.posix.join(home, "Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome")] : []),
    ];
  }
  return ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/opt/google/chrome/chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
}

const VERSION_DIR = /^\d+\.\d+\.\d+\.\d+$/;

function cmpVersion(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 4; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Chrome on Windows keeps "Application\\<version>\\" next to chrome.exe. */
export function readVersion(exe: string, readdir: (p: string) => string[] = (p) => fs.readdirSync(p)): string | null {
  try {
    const dirs = readdir(path.dirname(exe)).filter((d) => VERSION_DIR.test(d));
    return dirs.sort(cmpVersion).at(-1) ?? null;
  } catch {
    return null;
  }
}

/** Resolves a macOS `.app` bundle path to its Chrome binary inside `Contents/MacOS/`. */
export function resolveDarwinAppBinary(override: string): string {
  const trimmed = override.replace(/\/+$/, "");
  return /\.app$/i.test(trimmed) ? path.posix.join(trimmed, "Contents", "MacOS", "Google Chrome") : override;
}

export function locateChrome(override: string | null, env = process.env, platform = process.platform, exists: (p: string) => boolean = (p) => fs.existsSync(p)): ChromeInstall {
  const list = override
    ? [platform === "darwin" ? resolveDarwinAppBinary(override) : override]
    : chromeCandidates(env, platform);
  for (const p of list) {
    if (exists(p)) return { found: true, path: p, version: readVersion(p) };
  }
  return { found: false, path: override, version: null };
}
