import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { translateZh } from "./i18n";

/**
 * App language. Simplified Chinese is the source language of every string; English comes either from the second
 * argument of `t(zh, en)` or, for text produced by domain rules / the main process, from the ZH→EN dictionary.
 */
export type StudioLocale = "en" | "zh";
export const STUDIO_LOCALES: readonly StudioLocale[] = ["zh", "en"];
/** Where the desktop renderer remembers the chosen language (Settings › General). */
export const LOCALE_STORAGE_KEY = "gflow.locale";

type Ctx = { locale: StudioLocale; setLocale: (l: StudioLocale) => void };
const LocaleContext = createContext<Ctx>({ locale: "zh", setLocale: () => {} });

export function StudioLocaleProvider({ locale, setLocale, children }: { locale: StudioLocale; setLocale?: (l: StudioLocale) => void; children: ReactNode }) {
  const value = useMemo<Ctx>(() => ({ locale, setLocale: setLocale ?? (() => {}) }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useStudioLocale(): StudioLocale {
  return useContext(LocaleContext).locale;
}

export function useSetStudioLocale(): (l: StudioLocale) => void {
  return useContext(LocaleContext).setLocale;
}

/** Pick the text for a locale; with no English given, translate known app/domain text via the dictionary. */
export function textFor(locale: StudioLocale, zh: string, en?: string): string {
  if (locale === "zh") return zh;
  return en ?? translateZh(zh);
}

export type StudioText = (zh: string, en?: string) => string;

/** `t('简体中文', 'English')` for UI copy; `t(domainLabel)` for text produced elsewhere (dictionary). */
export function useStudioText(): StudioText {
  const locale = useStudioLocale();
  return useCallback((zh: string, en?: string) => textFor(locale, zh, en), [locale]);
}

/** Read the remembered desktop language; Simplified Chinese unless English was chosen. */
export function storedLocale(): StudioLocale {
  try {
    return globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

export function rememberLocale(l: StudioLocale): void {
  try {
    globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, l);
  } catch {
    /* storage unavailable: the choice lasts for this session */
  }
}
