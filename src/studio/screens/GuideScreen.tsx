import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { CHAPTERS, GLOSSARY, chapterArticles, chapterOf, guideArticle, guideNeighbours, pick, searchGuide } from "../guide";
import { GuideArticleBody, type LinkRenderer } from "../guide/GuideView";
import { useNav, type ScreenId, type SettingsTabId } from "../nav";
import { useStudioLocale, useStudioText } from "../ui/Locale";
import { Button, cx } from "../ui/primitives";

const SCREEN_LABEL: Record<string, { vi: string; en: string }> = {
  studio: { vi: "Studio", en: "Studio" },
  queue: { vi: "Hàng chờ", en: "Queue" },
  library: { vi: "Thư viện", en: "Library" },
  characters: { vi: "Nhân vật", en: "Characters" },
  profiles: { vi: "Hồ sơ", en: "Profiles" },
  screens: { vi: "Màn hình", en: "Browsers" },
  settings: { vi: "Cài đặt", en: "Settings" },
  "settings:general": { vi: "Cài đặt › Chung", en: "Settings › General" },
  "settings:chrome": { vi: "Cài đặt › Chrome", en: "Settings › Chrome" },
  "settings:auto": { vi: "Cài đặt › Tạo tự động", en: "Settings › Automation" },
  "settings:api": { vi: "Cài đặt › API & agent", en: "Settings › API & agent" },
  "settings:about": { vi: "Cài đặt › Giới thiệu", en: "Settings › About" },
};

/** Hướng dẫn: the same guide as the website /docs, offline and inside the app. */
export function GuideScreen({ initial }: { initial?: string | undefined }) {
  const locale = useStudioLocale();
  const nav = useNav();
  const t = useStudioText();
  const [slug, setSlug] = useState<string | null>(initial && guideArticle(initial) ? initial : null);
  const [q, setQ] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const results = useMemo(() => searchGuide(q, locale), [q, locale]);
  const open = (s: string | null) => {
    setSlug(s);
    setQ("");
    requestAnimationFrame(() => top.current?.closest(".scroll-area")?.scrollTo({ top: 0 }));
  };
  const link: LinkRenderer = (s, label, key) => (
    <a
      key={key}
      href={`#guide-${s}`}
      onClick={(e) => {
        e.preventDefault();
        open(s);
      }}
    >
      {label}
    </a>
  );
  const a = slug ? guideArticle(slug) : undefined;
  const { prev, next } = slug ? guideNeighbours(slug) : {};

  return (
    <div ref={top} className="studio-guide mx-auto flex w-full max-w-[1400px] gap-8 px-8 pb-12 pt-10 max-[1100px]:px-5">
      <aside className="glass sticky top-6 hidden max-h-[calc(100vh-48px)] w-[270px] shrink-0 overflow-auto rounded-panel p-4 min-[900px]:block" aria-label={t("Mục lục hướng dẫn", "Guide contents")}>
        <button type="button" onClick={() => open(null)} className={cx("mb-3 flex w-full items-center gap-2 rounded-field px-3 py-2 text-left text-sm font-semibold", !slug ? "bg-brand-soft text-brand-ink" : "text-ink hover:bg-canvas-deep")}>
          <BookOpen className="size-4" aria-hidden />
          {t("Tất cả hướng dẫn", "All guides")}
        </button>
        {CHAPTERS.map((ch) => (
          <div key={ch.id} className="mb-3">
            <div className="px-3 pb-1 text-[11px] font-bold uppercase text-ink-3">{pick(ch.title, locale)}</div>
            <ul>
              {chapterArticles(ch.id).map((x) => (
                <li key={x.slug}>
                  <button type="button" onClick={() => open(x.slug)} aria-current={x.slug === slug ? "page" : undefined} className={cx("w-full rounded-field px-3 py-1.5 text-left text-[13px] leading-snug", x.slug === slug ? "bg-brand-soft font-semibold text-brand-ink" : "text-ink-2 hover:bg-canvas-deep hover:text-ink")}>
                    {pick(x.title, locale)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            {a ? (
              <button type="button" onClick={() => open(null)} className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-ink">
                <ArrowLeft className="size-4" aria-hidden />
                {t("Hướng dẫn", "Guide")} · {pick(chapterOf(a.chapter)!.title, locale)}
              </button>
            ) : null}
            <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{a ? pick(a.title, locale) : t("Hướng dẫn sử dụng", "User guide")}</h1>
            {!a && <p className="mt-1 text-sm text-ink-2">{t("Từng bước cho mọi màn hình trong app. Dùng được cả khi không có mạng.", "Step by step for every screen in the app. Works offline.")}</p>}
          </div>
          <label className="glass flex h-11 w-[340px] max-w-full items-center gap-2 rounded-field px-3 text-ink-3">
            <Search className="size-4" aria-hidden />
            <span className="guide-sr">{t("Tìm trong hướng dẫn", "Search the guide")}</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm: proxy, credit, 403…", "Search: proxy, credit, 403…")} className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" />
          </label>
        </header>

        {q.trim() ? (
          <div className="grid max-w-[820px] gap-2">
            <p className="text-sm text-ink-2">{results.length ? t(`Tìm thấy ${results.length} bài`, `${results.length} guides found`) : t("Chưa có bài phù hợp. Thử từ ngắn hơn.", "No guide matches. Try a shorter word.")}</p>
            {results.map((x) => (
              <button key={x.slug} type="button" onClick={() => open(x.slug)} className="glass rounded-tile p-4 text-left hover:shadow-float">
                <span className="block text-[11px] font-bold uppercase text-brand-ink">{pick(chapterOf(x.chapter)!.title, locale)}</span>
                <span className="block font-semibold text-ink">{pick(x.title, locale)}</span>
                <span className="block text-sm text-ink-2">{pick(x.summary, locale)}</span>
              </button>
            ))}
          </div>
        ) : a ? (
          <article className="glass max-w-[860px] rounded-panel p-8 max-[700px]:p-5">
            <GuideArticleBody
              article={a}
              locale={locale}
              link={link}
              extra={
                a.appScreen ? (
                  <div className="mb-6">
                    <Button variant="secondary" icon={<ExternalLink className="size-4" aria-hidden />} onClick={() => {
                      const [screen, tab] = a.appScreen!.split(":") as [ScreenId, SettingsTabId | undefined];
                      nav.go(screen, tab);
                    }}>
                      {t("Mở màn", "Open")} {pick(SCREEN_LABEL[a.appScreen] ?? { vi: a.appScreen, en: a.appScreen }, locale)}
                    </Button>
                  </div>
                ) : null
              }
            />
            <nav className="mt-10 grid grid-cols-2 gap-3 max-[700px]:grid-cols-1" aria-label={t("Bài trước và bài sau", "Previous and next guide")}>
              {prev ? (
                <button type="button" onClick={() => open(prev.slug)} className="flex items-center gap-3 rounded-tile border border-line-strong p-4 text-left hover:border-brand">
                  <ArrowLeft className="size-4 shrink-0 text-ink-3" aria-hidden />
                  <span><span className="block text-[11px] text-ink-3">{t("Bài trước", "Previous")}</span><span className="text-sm font-semibold text-ink">{pick(prev.title, locale)}</span></span>
                </button>
              ) : <span />}
              {next ? (
                <button type="button" onClick={() => open(next.slug)} className="flex items-center justify-end gap-3 rounded-tile border border-line-strong p-4 text-right hover:border-brand">
                  <span><span className="block text-[11px] text-ink-3">{t("Bài sau", "Next")}</span><span className="text-sm font-semibold text-ink">{pick(next.title, locale)}</span></span>
                  <ArrowRight className="size-4 shrink-0 text-ink-3" aria-hidden />
                </button>
              ) : <span />}
            </nav>
          </article>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
              {CHAPTERS.map((ch) => (
                <section key={ch.id} className="glass rounded-panel p-5">
                  <div className="text-xs font-bold text-spark-3">{String(ch.order).padStart(2, "0")}</div>
                  <h2 className="mt-1 text-lg font-semibold text-ink">{pick(ch.title, locale)}</h2>
                  <p className="mb-3 mt-1 text-sm leading-relaxed text-ink-2">{pick(ch.summary, locale)}</p>
                  <ul className="border-t border-line">
                    {chapterArticles(ch.id).map((x) => (
                      <li key={x.slug}>
                        <button type="button" onClick={() => open(x.slug)} className="flex w-full items-center justify-between gap-2 border-b border-line py-2.5 text-left text-sm font-medium text-ink hover:text-brand-ink">
                          {pick(x.title, locale)}
                          <ArrowRight className="size-3.5 shrink-0" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <section className="mt-10">
              <h2 className="mb-3 text-xl font-semibold text-ink">{t("Bảng thuật ngữ", "Glossary")}</h2>
              <dl className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
                {GLOSSARY.map((g) => (
                  <div key={g.id} className="glass rounded-tile p-4">
                    <dt className="font-semibold text-ink">{pick(g.term, locale)}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-ink-2">{pick(g.definition, locale)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
