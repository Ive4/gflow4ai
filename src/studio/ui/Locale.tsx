import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { translateVi } from "./i18n";

/**
 * App language. Vietnamese is the source language of every string; English comes either from the second
 * argument of `t(vi, en)` or, for text produced by domain rules / the main process, from the VI→EN dictionary.
 */
export type StudioLocale = "en" | "vi";
export const STUDIO_LOCALES: readonly StudioLocale[] = ["vi", "en"];
/** Where the desktop renderer remembers the chosen language (Settings › General). */
export const LOCALE_STORAGE_KEY = "gflow.locale";

type Ctx = { locale: StudioLocale; setLocale: (l: StudioLocale) => void };
const LocaleContext = createContext<Ctx>({ locale: "vi", setLocale: () => {} });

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
export function textFor(locale: StudioLocale, vi: string, en?: string): string {
  if (locale === "vi") return vi;
  return en ?? translateVi(vi);
}

export type StudioText = (vi: string, en?: string) => string;

/** `t('Tiếng Việt', 'English')` for UI copy; `t(domainLabel)` for text produced elsewhere (dictionary). */
export function useStudioText(): StudioText {
  const locale = useStudioLocale();
  return useCallback((vi: string, en?: string) => textFor(locale, vi, en), [locale]);
}

/** Read the remembered desktop language; Vietnamese unless English was chosen. */
export function storedLocale(): StudioLocale {
  try {
    return globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY) === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}

export function rememberLocale(l: StudioLocale): void {
  try {
    globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, l);
  } catch {
    /* storage unavailable: the choice lasts for this session */
  }
}
