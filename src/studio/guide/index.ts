import type { ChapterId, GuideArticle, GuideChapter, GuideLocale, L } from "./types";
import { plainText } from "./parse";
import { START } from "./content/start";
import { PROFILES } from "./content/profiles";
import { STUDIO } from "./content/studio";
import { CHARACTERS } from "./content/characters";
import { QUEUE } from "./content/queue";
import { LIBRARY } from "./content/library";
import { SCREENS } from "./content/screens";
import { AGENTS } from "./content/agents";
import { REMOTE } from "./content/remote";
import { SETTINGS } from "./content/settings";
import { HELP } from "./content/help";
export { GLOSSARY } from "./content/glossary";
export * from "./types";
export * from "./parse";

export const pick = (l: L, locale: GuideLocale) => l[locale];

/** Same chapter order in the app and on the website. */
export const CHAPTERS: GuideChapter[] = [
  { id: "start", order: 1, title: { en: "Start here", zh: "快速开始" }, summary: { en: "What GFlow4AI is, how to install it and what you see the first time.", zh: "了解 GFlow4AI 是什么、如何安装以及首次启动时会看到什么。" } },
  { id: "profiles", order: 2, title: { en: "Google profiles", zh: "Google 配置文件" }, summary: { en: "Add Google accounts in separate Chrome profiles, with their own proxy.", zh: "在独立的 Chrome 配置文件中添加 Google 账号，并分别设置代理。" } },
  { id: "studio", order: 3, title: { en: "Create in Studio", zh: "在工作室创作" }, summary: { en: "Make images and videos, choose models, use references, extend and upscale.", zh: "生成图片和视频、选择模型、使用参考素材、延长视频和高清放大。" } },
  { id: "characters", order: 4, title: { en: "Characters & voices", zh: "角色与音色" }, summary: { en: "Keep characters and voices on your PC and reuse them on any profile.", zh: "在本地电脑保存角色与音色，并在任意配置文件中复用。" } },
  { id: "queue", order: 5, title: { en: "Queue & rotation", zh: "队列与轮换" }, summary: { en: "Follow every job and how work is shared across accounts.", zh: "跟踪每项任务进度，了解任务如何在账号间分配。" } },
  { id: "library", order: 6, title: { en: "Library", zh: "素材库" }, summary: { en: "Find, preview, download and reuse what you made.", zh: "查找、预览、下载并复用你生成的成品。" } },
  { id: "screens", order: 7, title: { en: "Browsers", zh: "浏览器" }, summary: { en: "Watch every running Chrome profile live.", zh: "实时查看每个正在运行的 Chrome 配置文件画面。" } },
  { id: "agents", order: 8, title: { en: "Connect AI agents", zh: "连接 AI Agent" }, summary: { en: "Let Claude, Codex, Cursor and others create through MCP and REST — on this PC or remotely.", zh: "让 Claude、Codex、Cursor 等通过 MCP 和 REST 在本机或远程进行创作。" } },
  { id: "settings", order: 9, title: { en: "Settings & updates", zh: "设置与更新" }, summary: { en: "Language, appearance, concurrency, updates and backups.", zh: "语言、外观、并发数、更新与备份设置。" } },
  { id: "help", order: 10, title: { en: "Troubleshooting", zh: "故障排查" }, summary: { en: "Fix common problems, read the FAQ and look up words.", zh: "解决常见问题、查看常见问题解答并查阅术语表。" } },
];

const ALL: GuideArticle[] = [...START, ...PROFILES, ...STUDIO, ...CHARACTERS, ...QUEUE, ...LIBRARY, ...SCREENS, ...AGENTS, ...REMOTE, ...SETTINGS, ...HELP];
const chapterOrder = new Map(CHAPTERS.map((c) => [c.id, c.order]));

export function guideArticles(): GuideArticle[] {
  return [...ALL].sort((a, b) => (chapterOrder.get(a.chapter) ?? 99) - (chapterOrder.get(b.chapter) ?? 99) || a.order - b.order);
}
export function guideArticle(slug: string): GuideArticle | undefined {
  return ALL.find((a) => a.slug === slug);
}
export function chapterArticles(id: ChapterId): GuideArticle[] {
  return guideArticles().filter((a) => a.chapter === id);
}
export function chapterOf(id: ChapterId): GuideChapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}
export function guideNeighbours(slug: string): { prev: GuideArticle | undefined; next: GuideArticle | undefined } {
  const all = guideArticles();
  const i = all.findIndex((a) => a.slug === slug);
  return { prev: i > 0 ? all[i - 1] : undefined, next: i >= 0 ? all[i + 1] : undefined };
}

/** Case- and width-insensitive search over title, summary and body (supports Chinese and English). */
const fold = (s: string) => s.normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const tokenize = (s: string) =>
  fold(s)
    .replace(/([\p{Script=Han}])([a-z0-9])/gu, "$1 $2")
    .replace(/([a-z0-9])([\p{Script=Han}])/gu, "$1 $2")
    .split(/[\s,，、；;]+/)
    .filter(Boolean);

function scoreArticle(a: GuideArticle, words: string[], locale: GuideLocale): number {
  const title = fold(pick(a.title, locale));
  const summary = fold(pick(a.summary, locale));
  const body = fold(
    [...a.steps.flatMap((s) => [pick(s.title, locale), plainText(pick(s.body, locale))]), ...a.troubleshoot.flatMap((x) => [pick(x.q, locale), plainText(pick(x.a, locale))])].join(" "),
  );
  let score = 0;
  for (const w of words) {
    if (title.includes(w)) score += 5;
    else if (summary.includes(w)) score += 3;
    else if (body.includes(w)) score += 1;
    else return 0;
  }
  return score;
}

export function searchGuide(query: string, locale: GuideLocale): GuideArticle[] {
  const words = tokenize(query);
  if (!words.length) return [];
  const scored = guideArticles().map((a) => {
    const primary = scoreArticle(a, words, locale);
    const fallback = primary === 0 && locale !== "en" ? scoreArticle(a, words, "en") * 0.5 : 0;
    return { a, score: primary || fallback };
  });
  return scored.filter((x) => x.score > 0).sort((x, y) => y.score - x.score).map((x) => x.a);
}
