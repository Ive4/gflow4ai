/**
 * Writes the few Chrome preferences Flow Studio owns into `<userDataDir>/Default/Preferences`
 * before Chrome starts (Chrome is not running, so nothing races the write):
 * - `intl.accept_languages` / `intl.selected_languages`: the Accept-Language header and navigator.languages,
 *   exactly where Chrome's own Settings → Languages stores them (no flags, no user-agent override);
 * - `webrtc.ip_handling_policy`: same policy as the command-line switch, so WebRTC cannot leave the proxy;
 * - `Local State` → `intl.app_locale`: Chrome's display language (Settings → "Display Google Chrome in this
 *   language"), which is also the `Intl` locale of every page and worker, so it agrees with the web languages.
 * Everything else in the file is kept as Chrome wrote it. Also reports whether Chrome already remembers
 * a window placement, so a profile's window keeps its own size/position between launches.
 */
import fsDefault from "node:fs/promises";
import path from "node:path";

export interface PrefsFs {
  readFile(p: string, enc: "utf8"): Promise<string>;
  writeFile(p: string, data: string, enc: "utf8"): Promise<void>;
  rename(a: string, b: string): Promise<void>;
  mkdir(p: string, o: { recursive: true }): Promise<unknown>;
}

export interface OwnedPrefs {
  /** null = leave Chrome's language settings as they are. */
  languages: string[] | null;
  /** Chrome display language; null = leave Chrome's. */
  uiLocale?: string | null | undefined;
  proxied: boolean;
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});

export function applyOwnedPrefs(current: Json, owned: OwnedPrefs): Json {
  const next: Json = { ...current };
  if (owned.languages?.length) {
    const list = owned.languages.join(",");
    next.intl = { ...obj(current.intl), accept_languages: list, selected_languages: list };
  }
  if (owned.proxied) next.webrtc = { ...obj(current.webrtc), ip_handling_policy: "disable_non_proxied_udp" };
  return next;
}

async function readJson(fs: PrefsFs, file: string): Promise<{ raw: string | null; json: Json }> {
  let raw: string | null = null;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch {
    return { raw: null, json: {} }; // first launch
  }
  try {
    return { raw, json: obj(JSON.parse(raw)) };
  } catch {
    // Chrome would reset a corrupt file itself; keep a copy for diagnosis and start from our values.
    await fs.rename(file, `${file}.corrupt`).catch(() => {});
    return { raw: null, json: {} };
  }
}

async function writeJson(fs: PrefsFs, file: string, json: Json) {
  const tmp = `${file}.fs-tmp`;
  await fs.writeFile(tmp, JSON.stringify(json), "utf8");
  await fs.rename(tmp, file);
}

export interface PrefsResult {
  hasWindowPlacement: boolean;
  /** Where Chrome will reopen the window (its saved placement), when known. */
  windowPlacement?: { x: number; y: number; width: number; height: number } | null;
}

export async function prepareChromePrefs(userDataDir: string, owned: OwnedPrefs, fs: PrefsFs = fsDefault as unknown as PrefsFs): Promise<PrefsResult> {
  const dir = path.join(userDataDir, "Default");
  const file = path.join(dir, "Preferences");
  await fs.mkdir(dir, { recursive: true });
  if (owned.uiLocale) {
    const ls = path.join(userDataDir, "Local State");
    const { json } = await readJson(fs, ls);
    if (obj(json.intl).app_locale !== owned.uiLocale) await writeJson(fs, ls, { ...json, intl: { ...obj(json.intl), app_locale: owned.uiLocale } });
  }
  const { raw, json: current } = await readJson(fs, file);
  const wp = obj(obj(current.browser).window_placement);
  const hasWindowPlacement = !!wp.right || !!wp.bottom;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const [l, t, r, b] = [num(wp.left), num(wp.top), num(wp.right), num(wp.bottom)];
  const windowPlacement = l !== null && t !== null && r !== null && b !== null && r > l && b > t ? { x: l, y: t, width: r - l, height: b - t } : null;
  const next = applyOwnedPrefs(current, owned);
  if (raw === null || JSON.stringify(next) !== JSON.stringify(current)) await writeJson(fs, file, next);
  return { hasWindowPlacement, windowPlacement };
}
