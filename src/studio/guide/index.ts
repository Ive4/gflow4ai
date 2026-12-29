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
  { id: "start", order: 1, title: { en: "Start here", vi: "Bắt đầu" }, summary: { en: "What GFlow4AI is, how to install it and what you see the first time.", vi: "GFlow4AI là gì, cách cài và những gì bạn thấy lần đầu." } },
  { id: "profiles", order: 2, title: { en: "Google profiles", vi: "Hồ sơ Google" }, summary: { en: "Add Google accounts in separate Chrome profiles, with their own proxy.", vi: "Thêm tài khoản Google trong hồ sơ Chrome riêng, kèm proxy riêng." } },
  { id: "studio", order: 3, title: { en: "Create in Studio", vi: "Tạo trong Studio" }, summary: { en: "Make images and videos, choose models, use references, extend and upscale.", vi: "Tạo ảnh và video, chọn model, dùng ảnh tham chiếu, kéo dài và nâng chất lượng." } },
  { id: "characters", order: 4, title: { en: "Characters & voices", vi: "Nhân vật & giọng" }, summary: { en: "Keep characters and voices on your PC and reuse them on any profile.", vi: "Lưu nhân vật và giọng trên máy, dùng lại ở mọi hồ sơ." } },
  { id: "queue", order: 5, title: { en: "Queue & rotation", vi: "Hàng chờ & xoay vòng" }, summary: { en: "Follow every job and how work is shared across accounts.", vi: "Theo dõi từng việc và cách chia việc giữa các tài khoản." } },
  { id: "library", order: 6, title: { en: "Library", vi: "Thư viện" }, summary: { en: "Find, preview, download and reuse what you made.", vi: "Tìm, xem, tải và dùng lại những gì đã tạo." } },
  { id: "screens", order: 7, title: { en: "Browsers", vi: "Màn hình" }, summary: { en: "Watch every running Chrome profile live.", vi: "Xem trực tiếp mọi hồ sơ Chrome đang chạy." } },
  { id: "agents", order: 8, title: { en: "Connect AI agents", vi: "Kết nối AI agent" }, summary: { en: "Let Claude, Codex, Cursor and others create through MCP and REST — on this PC or remotely.", vi: "Cho Claude, Codex, Cursor và agent khác tạo qua MCP và REST — trên máy này hoặc từ xa." } },
  { id: "settings", order: 9, title: { en: "Settings & updates", vi: "Cài đặt & cập nhật" }, summary: { en: "Language, appearance, concurrency, updates and backups.", vi: "Ngôn ngữ, giao diện, số việc cùng lúc, cập nhật và sao lưu." } },
  { id: "help", order: 10, title: { en: "Troubleshooting", vi: "Khắc phục sự cố" }, summary: { en: "Fix common problems, read the FAQ and look up words.", vi: "Sửa lỗi hay gặp, câu hỏi thường gặp và tra từ." } },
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

/** Accent-insensitive search over title, summary and body. */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
export function searchGuide(query: string, locale: GuideLocale): GuideArticle[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = guideArticles().map((a) => {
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
      else return { a, score: 0 };
    }
    return { a, score };
  });
  return scored.filter((x) => x.score > 0).sort((x, y) => y.score - x.score).map((x) => x.a);
}
