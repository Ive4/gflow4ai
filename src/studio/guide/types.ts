/**
 * User guide content shared by the website (/docs) and the in-app Guide screen.
 * Pure data: no React, no Node, no Electron. Every string is bilingual.
 */
export type GuideLocale = "en" | "zh";
export type L = { en: string; zh: string };

export type ChapterId =
  | "start"
  | "profiles"
  | "studio"
  | "characters"
  | "queue"
  | "library"
  | "screens"
  | "agents"
  | "settings"
  | "help";

/** App screens an article can open with "Open this screen" (settings tabs open that tab). */
export type GuideAppScreen =
  | "studio"
  | "queue"
  | "library"
  | "characters"
  | "profiles"
  | "screens"
  | "settings"
  | "settings:general"
  | "settings:chrome"
  | "settings:auto"
  | "settings:api"
  | "settings:about";

export type GuideCodeLang = "json" | "toml" | "bash" | "powershell" | "http" | "text";

export interface GuideCode {
  lang: GuideCodeLang;
  /** Copy-ready text; the same in both languages (it is what the reader pastes). */
  text: string;
  /** Where this goes, e.g. the file to edit. */
  caption?: L;
}

export interface GuideStep {
  title: L;
  /**
   * Plain text. Blank line = new paragraph. Lines starting with "- " are bullets.
   * Inline: **bold**, `code`, [label](/docs/<slug>) links to other articles.
   * UI labels in **bold** are written exactly as the app shows them in that language.
   */
  body: L;
  /** Optional callout shown under the step. */
  tip?: L;
  warning?: L;
  /** Screenshot of this step (an id from SHOT_CATALOG in ./shots), captured in both languages. */
  shot?: string;
  /** Copy-ready snippet shown under the step. */
  code?: GuideCode;
}

export interface GuideQA {
  q: L;
  a: L;
}

export interface GuideArticle {
  slug: string;
  chapter: ChapterId;
  order: number;
  title: L;
  /** One sentence, at most 200 characters. */
  summary: L;
  /** What the reader needs before starting. */
  before: L[];
  steps: GuideStep[];
  /** What the reader sees when it worked. */
  success: L;
  troubleshoot: GuideQA[];
  related: string[];
  appScreen?: GuideAppScreen;
  /** Technical reference pages may use developer vocabulary. */
  advanced?: boolean;
  updated: string;
}

export interface GuideChapter {
  id: ChapterId;
  order: number;
  title: L;
  summary: L;
}

export interface GlossaryTerm {
  id: string;
  term: L;
  definition: L;
}
