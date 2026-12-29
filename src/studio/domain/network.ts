/**
 * Network identity rules — which time zone and web languages a profile's Chrome presents.
 * Pure and shared by UI, demo API and desktop main (which re-validates).
 *
 * The goal is consistency, not disguise: Chrome stays a real Chrome; only the values a website can
 * compare against the exit IP (time zone, Intl locale, Accept-Language / navigator.languages) follow
 * the proxy's country, so "US IP but Vietnam clock" never happens. When the time zone cannot be
 * determined for a proxy, the profile does not open (fail closed), like a dead proxy.
 */
import type { ProxyCheck } from "../api";

export type FollowMode = "proxy" | "system" | "fixed";

export interface NetworkPrefs {
  timezone: { mode: FollowMode; value: string | null };
  language: { mode: FollowMode; value: string | null };
}

/** What Chrome will present; `null` = leave Chrome / the machine as they are. */
export interface NetworkIdentity {
  timezone: string | null;
  languages: string[] | null;
}

export interface AppliedNetwork extends NetworkIdentity {
  at: number;
  countryCode?: string | undefined;
  /**
   * Plain Chrome (no control connection) cannot change the clock: `timezone` is then the machine's own zone,
   * and `wantedTimezone` the zone the profile's choice would have applied, when it differs.
   */
  machineClock?: boolean | undefined;
  wantedTimezone?: string | undefined;
}

export const DEFAULT_NETWORK_PREFS: NetworkPrefs = { timezone: { mode: "proxy", value: null }, language: { mode: "proxy", value: null } };

const MODES = new Set<FollowMode>(["proxy", "system", "fixed"]);
const MAX_LANGUAGES = 6;

/** Accept-Language lists Chrome itself would hold for a default install in that country. */
const COUNTRY_LANGUAGES: Record<string, string[]> = {
  US: ["en-US", "en"], GB: ["en-GB", "en"], CA: ["en-CA", "en"], AU: ["en-AU", "en"], NZ: ["en-NZ", "en"], IE: ["en-IE", "en"],
  IN: ["en-IN", "en"], SG: ["en-SG", "en"], PH: ["en-PH", "en"], ZA: ["en-ZA", "en"], NG: ["en-NG", "en"], PK: ["en-PK", "en"],
  VN: ["vi-VN", "vi"], JP: ["ja-JP", "ja"], KR: ["ko-KR", "ko"], TW: ["zh-TW", "zh"], HK: ["zh-HK", "zh"], CN: ["zh-CN", "zh"],
  TH: ["th-TH", "th"], ID: ["id-ID", "id"], MY: ["ms-MY", "ms", "en"], KH: ["km-KH", "km"], LA: ["lo-LA", "lo"], MM: ["my-MM", "my"], BD: ["bn-BD", "bn"],
  DE: ["de-DE", "de"], AT: ["de-AT", "de"], CH: ["de-CH", "de"], FR: ["fr-FR", "fr"], BE: ["fr-BE", "fr", "nl"], LU: ["fr-LU", "fr"], NL: ["nl-NL", "nl"],
  ES: ["es-ES", "es"], MX: ["es-MX", "es"], AR: ["es-AR", "es"], CO: ["es-CO", "es"], CL: ["es-CL", "es"], PE: ["es-PE", "es"],
  BR: ["pt-BR", "pt"], PT: ["pt-PT", "pt"], IT: ["it-IT", "it"], PL: ["pl-PL", "pl"], RU: ["ru-RU", "ru"], UA: ["uk-UA", "uk"], KZ: ["ru-KZ", "ru"],
  TR: ["tr-TR", "tr"], SE: ["sv-SE", "sv"], NO: ["nb-NO", "nb"], DK: ["da-DK", "da"], FI: ["fi-FI", "fi"], CZ: ["cs-CZ", "cs"], SK: ["sk-SK", "sk"],
  HU: ["hu-HU", "hu"], RO: ["ro-RO", "ro"], BG: ["bg-BG", "bg"], GR: ["el-GR", "el"], HR: ["hr-HR", "hr"], RS: ["sr-RS", "sr"], SI: ["sl-SI", "sl"],
  LT: ["lt-LT", "lt"], LV: ["lv-LV", "lv"], EE: ["et-EE", "et"], IL: ["he-IL", "he"], AE: ["ar-AE", "ar", "en"], SA: ["ar-SA", "ar"], EG: ["ar-EG", "ar"],
};

/** Countries with one civil time zone — their zone is used whatever zone the IP service named. */
const SINGLE_ZONE: Record<string, string> = {
  VN: "Asia/Ho_Chi_Minh", JP: "Asia/Tokyo", KR: "Asia/Seoul", SG: "Asia/Singapore", TH: "Asia/Bangkok", PH: "Asia/Manila", IN: "Asia/Kolkata",
  HK: "Asia/Hong_Kong", TW: "Asia/Taipei", CN: "Asia/Shanghai", MY: "Asia/Kuala_Lumpur", KH: "Asia/Phnom_Penh", LA: "Asia/Vientiane", BD: "Asia/Dhaka", PK: "Asia/Karachi",
  GB: "Europe/London", IE: "Europe/Dublin", DE: "Europe/Berlin", FR: "Europe/Paris", NL: "Europe/Amsterdam", BE: "Europe/Brussels", LU: "Europe/Luxembourg",
  IT: "Europe/Rome", PL: "Europe/Warsaw", CZ: "Europe/Prague", SK: "Europe/Bratislava", AT: "Europe/Vienna", CH: "Europe/Zurich", SE: "Europe/Stockholm",
  NO: "Europe/Oslo", DK: "Europe/Copenhagen", FI: "Europe/Helsinki", RO: "Europe/Bucharest", BG: "Europe/Sofia", GR: "Europe/Athens", HU: "Europe/Budapest",
  HR: "Europe/Zagreb", RS: "Europe/Belgrade", SI: "Europe/Ljubljana", LT: "Europe/Vilnius", LV: "Europe/Riga", EE: "Europe/Tallinn", TR: "Europe/Istanbul",
  IL: "Asia/Jerusalem", AE: "Asia/Dubai", SA: "Asia/Riyadh", EG: "Africa/Cairo", ZA: "Africa/Johannesburg", NG: "Africa/Lagos", NZ: "Pacific/Auckland",
  CO: "America/Bogota", PE: "America/Lima", AR: "America/Argentina/Buenos_Aires",
};

/** Web-language choices offered in the profile editor (fixed mode). */
export const LANGUAGE_PRESETS: { id: string; languages: string[] }[] = [
  { id: "en-US", languages: ["en-US", "en"] },
  { id: "en-GB", languages: ["en-GB", "en"] },
  { id: "vi-VN", languages: ["vi-VN", "vi", "en-US", "en"] },
  { id: "ja-JP", languages: ["ja-JP", "ja"] },
  { id: "ko-KR", languages: ["ko-KR", "ko"] },
  { id: "zh-TW", languages: ["zh-TW", "zh"] },
  { id: "zh-CN", languages: ["zh-CN", "zh"] },
  { id: "th-TH", languages: ["th-TH", "th"] },
  { id: "id-ID", languages: ["id-ID", "id"] },
  { id: "de-DE", languages: ["de-DE", "de"] },
  { id: "fr-FR", languages: ["fr-FR", "fr"] },
  { id: "es-ES", languages: ["es-ES", "es"] },
  { id: "es-MX", languages: ["es-MX", "es"] },
  { id: "pt-BR", languages: ["pt-BR", "pt"] },
  { id: "it-IT", languages: ["it-IT", "it"] },
  { id: "ru-RU", languages: ["ru-RU", "ru"] },
];

/** Display languages Chrome ships (Windows/Linux), as Chrome names them. */
const CHROME_UI_LOCALES = new Set(
  ("af am ar az be bg bn bs ca cs cy da de el en-GB en-US es es-419 et eu fa fi fil fr gl gu he hi hr hu hy id is it ja ka kk km kn ko ky lo lt lv " +
    "mk ml mn mr ms my nb ne nl pa pl pt-BR pt-PT ro ru si sk sl sq sr sv sw ta te th tr uk ur uz vi zh-CN zh-HK zh-TW zu").split(" "),
);
const EN_GB = new Set(["GB", "AU", "NZ", "IE", "IN", "ZA", "SG", "PK", "NG"]);

/**
 * Chrome display language for a web language, so `Intl` (which follows the display language in every page,
 * worker and process) agrees with navigator.languages — as in a real Chrome installed in that country.
 */
export function chromeUiLocale(tag: string | null | undefined): string | null {
  const c = tag ? canonicalLanguage(tag) : null;
  if (!c) return null;
  if (CHROME_UI_LOCALES.has(c)) return c;
  const [lang, region] = [c.split("-")[0]!, c.split("-").find((x, i) => i > 0 && /^[A-Z]{2}$/.test(x))];
  switch (lang) {
    case "en":
      return region && EN_GB.has(region) ? "en-GB" : "en-US";
    case "es":
      return !region || region === "ES" ? "es" : "es-419";
    case "pt":
      return region === "PT" ? "pt-PT" : "pt-BR";
    case "zh":
      return region === "TW" ? "zh-TW" : region === "HK" || region === "MO" ? "zh-HK" : "zh-CN";
    case "no":
    case "nn":
      return "nb";
    default:
      return CHROME_UI_LOCALES.has(lang) ? lang : null;
  }
}

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz || tz.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(tz)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function canonicalLanguage(tag: unknown): string | null {
  if (typeof tag !== "string" || !tag || tag.length > 35) return null;
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null;
  } catch {
    return null;
  }
}

/** Languages for a fixed choice: a preset's list, or the tag plus its base language. */
export function languagesForTag(tag: string): string[] | null {
  const c = canonicalLanguage(tag);
  if (!c) return null;
  const preset = LANGUAGE_PRESETS.find((p) => p.id.toLowerCase() === c.toLowerCase());
  if (preset) return [...preset.languages];
  const base = c.split("-")[0]!;
  return base !== c ? [c, base] : [c];
}

export function languagesForCountry(countryCode: string | undefined): string[] | null {
  const l = countryCode ? COUNTRY_LANGUAGES[countryCode.toUpperCase()] : undefined;
  return l ? [...l] : null;
}

export function fallbackTimeZone(countryCode: string | undefined): string | null {
  return (countryCode && SINGLE_ZONE[countryCode.toUpperCase()]) || null;
}

/** Coerces stored / incoming JSON into valid prefs (bad parts fall back to defaults). */
export function sanitizeNetworkPrefs(raw: unknown): NetworkPrefs {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<"timezone" | "language", { mode?: unknown; value?: unknown }>>;
  const part = (p: { mode?: unknown; value?: unknown } | undefined, def: NetworkPrefs["timezone"]) => {
    const mode = MODES.has(p?.mode as FollowMode) ? (p!.mode as FollowMode) : def.mode;
    const value = mode === "fixed" && typeof p?.value === "string" && p.value.trim() ? p.value.trim() : null;
    return { mode, value };
  };
  return { timezone: part(o.timezone, DEFAULT_NETWORK_PREFS.timezone), language: part(o.language, DEFAULT_NETWORK_PREFS.language) };
}

export type NetworkErrors = { timezone?: string | undefined; language?: string | undefined };

/** Save-time validation: fixed choices must be real values. */
export function validateNetworkPrefs(p: NetworkPrefs): NetworkErrors {
  const errors: NetworkErrors = {};
  if (p.timezone.mode === "fixed" && !isValidTimeZone(p.timezone.value)) errors.timezone = "Chọn một múi giờ hợp lệ, ví dụ America/New_York";
  if (p.language.mode === "fixed" && !(p.language.value && languagesForTag(p.language.value))) errors.language = "Chọn một ngôn ngữ";
  return errors;
}

export type NetworkResolution = { ok: true; value: NetworkIdentity } | { ok: false; error: string; field: "timezone" | "language" };

/**
 * Decides the identity right before Chrome opens, from the profile's prefs and the pre-flight
 * check made through the very forwarder Chrome will use.
 */
export function resolveNetwork(prefs: NetworkPrefs, ctx: { hasProxy: boolean; check: ProxyCheck | null }): NetworkResolution {
  const errs = validateNetworkPrefs(prefs);
  if (errs.timezone) return { ok: false, error: errs.timezone, field: "timezone" };
  if (errs.language) return { ok: false, error: errs.language, field: "language" };
  const exit = ctx.hasProxy && ctx.check?.ok ? ctx.check : null;

  let timezone: string | null = null;
  if (prefs.timezone.mode === "fixed") timezone = prefs.timezone.value;
  else if (prefs.timezone.mode === "proxy" && ctx.hasProxy) {
    if (!exit) return { ok: false, error: "Chưa kiểm được proxy nên chưa biết múi giờ", field: "timezone" };
    // A single-zone country has exactly one right answer (IP services often name a neighbour with the same
    // offset, e.g. Asia/Bangkok for a Vietnamese IP); otherwise trust the service's zone.
    timezone = fallbackTimeZone(exit.countryCode) ?? (isValidTimeZone(exit.timezone) ? exit.timezone : null);
    if (!timezone) {
      const where = exit.country ?? exit.countryCode ?? "không rõ nước";
      return { ok: false, error: `Không xác định được múi giờ của IP proxy (${where}) — chọn múi giờ cố định trong Sửa hồ sơ`, field: "timezone" };
    }
  }

  let languages: string[] | null = null;
  if (prefs.language.mode === "fixed") languages = languagesForTag(prefs.language.value!);
  else if (prefs.language.mode === "proxy" && ctx.hasProxy) {
    if (!exit) return { ok: false, error: "Chưa kiểm được proxy nên chưa biết ngôn ngữ", field: "language" };
    languages = languagesForCountry(exit.countryCode) ?? ["en-US", "en"];
  }
  if (languages) languages = languages.slice(0, MAX_LANGUAGES);
  return { ok: true, value: { timezone, languages } };
}

/**
 * Identity of a plain Chrome: the same web/display languages as a controlled launch (they are Chrome settings),
 * but the machine's clock. The zone the profile would have used is reported, never silently assumed; a zone that
 * cannot be resolved does not block a plain launch, because the clock is not changed there anyway.
 */
export function resolvePlainNetwork(
  prefs: NetworkPrefs,
  ctx: { hasProxy: boolean; check: ProxyCheck | null },
  machineTimezone: string | null,
): { ok: true; value: NetworkIdentity & { machineClock: true; wantedTimezone?: string | undefined } } | { ok: false; error: string; field: "timezone" | "language" } {
  const lang = resolveNetwork({ ...prefs, timezone: { mode: "system", value: null } }, ctx);
  if (!lang.ok) return lang;
  const tz = resolveNetwork({ ...prefs, language: { mode: "system", value: null } }, ctx);
  const machine = isValidTimeZone(machineTimezone) ? machineTimezone : null;
  const wanted = tz.ok ? tz.value.timezone : null;
  return {
    ok: true,
    value: { timezone: machine, languages: lang.value.languages, machineClock: true, ...(wanted && wanted !== machine ? { wantedTimezone: wanted } : {}) },
  };
}

/**
 * Plain Chrome only: the machine's clock shows a different UTC offset from the zone the profile wanted
 * (e.g. a US proxy on a UTC+7 machine). Same-offset neighbours (Asia/Bangkok vs Asia/Saigon) are not a mismatch.
 */
export function clockMismatch(a: Pick<AppliedNetwork, "timezone" | "machineClock" | "wantedTimezone"> | null, at: number = Date.now()): { machine: string; wanted: string } | null {
  if (!a?.machineClock || !a.wantedTimezone) return null;
  const wanted = zoneOffset(a.wantedTimezone, at);
  const machine = a.timezone ? zoneOffset(a.timezone, at) : "";
  if (wanted && machine && wanted === machine) return null;
  return { machine: machine || "giờ máy", wanted: wanted || a.wantedTimezone };
}

/**
 * A rotating proxy can come back from a re-check in another country than the one the running Chrome
 * was opened with. The clock already follows (see the service's followExit), but the person should
 * see that the account's country moved — Google notices that too. `null` = nothing to warn about.
 */
export function countryDrift(applied: Pick<AppliedNetwork, "countryCode"> | null, check: Pick<ProxyCheck, "ok" | "checkedAt" | "countryCode" | "country" | "error"> | null): { from: string; to: string; toName?: string | undefined } | null {
  const from = applied?.countryCode?.toUpperCase();
  const to = check?.ok ? check.countryCode?.toUpperCase() : undefined;
  if (!from || !to || from === to) return null;
  return { from, to, ...(check?.country ? { toName: check.country } : {}) };
}

export function sameIdentity(a: NetworkIdentity | null, b: NetworkIdentity | null): boolean {
  if (!a || !b) return a === b;
  return a.timezone === b.timezone && (a.languages ?? []).join(",") === (b.languages ?? []).join(",");
}

/** "GMT-8" style offset of a zone at `at`, or "" when unknown. */
export function zoneOffset(tz: string, at: number = Date.now()): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName");
    return part?.value.replace("GMT", "UTC").replace("-", "−") ?? "";
  } catch {
    return "";
  }
}

export function zoneCity(tz: string): string {
  return (tz.split("/").at(-1) ?? tz).replace(/_/g, " ");
}

export function languageLabel(tag: string): string {
  try {
    return new Intl.DisplayNames(["vi"], { type: "language" }).of(tag) ?? tag;
  } catch {
    return tag;
  }
}

/** One-line description for cards: "Giờ Los Angeles (UTC−8) · Tiếng Anh (Mỹ)". */
export function describeIdentity(id: NetworkIdentity & { machineClock?: boolean | undefined }, at?: number): string {
  const off = id.timezone ? zoneOffset(id.timezone, at) : "";
  const tz = id.machineClock ? `Giờ của máy${off ? ` (${off})` : ""}` : id.timezone ? `Giờ ${zoneCity(id.timezone)}${off ? ` (${off})` : ""}` : "Giờ của máy";
  const lang = id.languages?.[0] ? languageLabel(id.languages[0]) : "ngôn ngữ của Chrome";
  return `${tz} · ${lang}`;
}

/** Every IANA zone this runtime knows (for the fixed-zone picker). */
export function allTimeZones(): string[] {
  const f = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
  try {
    return f ? f("timeZone") : [];
  } catch {
    return [];
  }
}
