import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, BookOpen, ExternalLink } from 'lucide-react';
import { CHAPTERS, GLOSSARY, chapterArticles, chapterOf, guideArticle, guideNeighbours, pick, searchGuide } from '@/studio/guide';
import { GuideArticleBody, stepAnchor, type LinkRenderer, type ShotRenderer } from '@/studio/guide/GuideView';
import type { Locale } from './content';
import { SiteLink } from './links';
import { PageHero } from './Pages';
import { StepShot } from './StepShot';

const tx = (locale: Locale, en: string, vi: string) => (locale === 'vi' ? vi : en);
const linkFor = (locale: Locale): LinkRenderer => (slug, label, key) => <SiteLink key={key} path={`/docs/${slug}`} locale={locale}>{label}</SiteLink>;

function DocsSidebar({ locale, current }: { locale: Locale; current?: string }) {
  return <nav className="site-docs-nav" aria-label={tx(locale, 'Guide chapters', 'Chương hướng dẫn')}>
    <SiteLink path="/docs" locale={locale} className="site-docs-home"><BookOpen size={15}/>{tx(locale, 'All guides', 'Tất cả hướng dẫn')}</SiteLink>
    {CHAPTERS.map(ch => <div key={ch.id} className="site-docs-group"><div className="site-docs-group-title">{pick(ch.title, locale)}</div><ul>{chapterArticles(ch.id).map(a => <li key={a.slug}><SiteLink path={`/docs/${a.slug}`} locale={locale} className={a.slug === current ? 'is-current' : ''}>{pick(a.title, locale)}</SiteLink></li>)}</ul></div>)}
  </nav>;
}

export function DocsIndex({ locale }: { locale: Locale }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => searchGuide(q, locale), [q, locale]);
  return <>
    <PageHero eyebrow={tx(locale, 'Guide', 'Hướng dẫn')} title={tx(locale, 'Everything you need, step by step.', 'Mọi thứ bạn cần, từng bước một.')} description={tx(locale, 'Detailed guides for Flow Studio on Windows: install, Google profiles, creating images and videos, characters, queue, library and AI agents. The same guide lives inside the app.', 'Hướng dẫn chi tiết cho Flow Studio trên Windows: cài đặt, hồ sơ Google, tạo ảnh và video, nhân vật, hàng chờ, thư viện và AI agent. Cùng nội dung có ngay trong app.')} locale={locale}>
      <label className="site-docs-search"><Search size={18}/><span className="guide-sr">{tx(locale, 'Search the guide', 'Tìm trong hướng dẫn')}</span><input value={q} onChange={e => setQ(e.target.value)} placeholder={tx(locale, 'Search: proxy, credit, character, 403…', 'Tìm: proxy, credit, nhân vật, 403…')}/></label>
    </PageHero>
    <section className="site-section"><div className="site-container">
      {q.trim() ? <div className="site-docs-results"><p className="site-docs-count">{results.length ? tx(locale, `${results.length} guides found`, `Tìm thấy ${results.length} bài`) : tx(locale, 'No guide matches. Try a shorter word.', 'Chưa có bài phù hợp. Thử từ ngắn hơn.')}</p>{results.map(a => <SiteLink key={a.slug} path={`/docs/${a.slug}`} locale={locale} className="site-docs-card"><span className="site-docs-card-chapter">{pick(chapterOf(a.chapter)!.title, locale)}</span><strong>{pick(a.title, locale)}</strong><span>{pick(a.summary, locale)}</span></SiteLink>)}</div> :
      <div className="site-docs-chapters">{CHAPTERS.map(ch => <article key={ch.id} className="site-docs-chapter"><div className="site-docs-chapter-n">{String(ch.order).padStart(2, '0')}</div><h2>{pick(ch.title, locale)}</h2><p>{pick(ch.summary, locale)}</p><ul>{chapterArticles(ch.id).map(a => <li key={a.slug}><SiteLink path={`/docs/${a.slug}`} locale={locale}>{pick(a.title, locale)}<ArrowRight size={14}/></SiteLink></li>)}</ul></article>)}</div>}
      <section className="site-docs-glossary" aria-labelledby="glossary"><h2 id="glossary">{tx(locale, 'Glossary', 'Bảng thuật ngữ')}</h2><dl>{GLOSSARY.map(g => <div key={g.id}><dt>{pick(g.term, locale)}</dt><dd>{pick(g.definition, locale)}</dd></div>)}</dl></section>
    </div></section>
  </>;
}

const shotFor = (locale: Locale): ShotRenderer => (id) => <StepShot id={id} locale={locale}/>;

function DocsToc({ slug, locale, inline = false }: { slug: string; locale: Locale; inline?: boolean }) {
  const a = guideArticle(slug)!;
  const items: { href: string; n?: number; label: string }[] = [
    ...(a.before.length ? [{ href: '#guide-before', label: tx(locale, 'Before you start', 'Trước khi bắt đầu') }] : []),
    ...a.steps.map((s, i) => ({ href: '#' + stepAnchor(i + 1), n: i + 1, label: pick(s.title, locale) })),
    { href: '#guide-success', label: tx(locale, 'When it worked', 'Khi đã xong') },
    ...(a.troubleshoot.length ? [{ href: '#guide-trouble', label: tx(locale, 'If something goes wrong', 'Nếu gặp trục trặc') }] : []),
  ];
  const list = <ol>{items.map(x => <li key={x.href}><a href={x.href}>{x.n ? <span>{x.n}</span> : null}{x.label}</a></li>)}</ol>;
  if (inline) return <details className="site-docs-toc-inline"><summary>{tx(locale, 'On this page', 'Trong bài này')} · {tx(locale, `${a.steps.length} steps`, `${a.steps.length} bước`)}</summary><nav aria-label={tx(locale, 'On this page', 'Trong bài này')}>{list}</nav></details>;
  return <nav className="site-docs-toc" aria-label={tx(locale, 'On this page', 'Trong bài này')}>
    <div className="site-docs-toc-title">{tx(locale, 'On this page', 'Trong bài này')}</div>
    {list}
  </nav>;
}

export function DocArticlePage({ slug, locale }: { slug: string; locale: Locale }) {
  const a = guideArticle(slug);
  if (!a) return null;
  const ch = chapterOf(a.chapter);
  const { prev, next } = guideNeighbours(slug);
  const link = linkFor(locale);
  const pictures = a.steps.filter(s => s.shot).length;
  return <section className="site-section site-docs"><div className="site-container site-docs-layout has-toc">
    <DocsSidebar locale={locale} current={slug}/>
    <article className="site-docs-main">
      <div className="site-breadcrumb"><SiteLink path="/docs" locale={locale}>{tx(locale, 'Guide', 'Hướng dẫn')}</SiteLink><span>/</span><span>{ch ? pick(ch.title, locale) : ''}</span></div>
      <h1>{pick(a.title, locale)}</h1>
      <div className="site-docs-meta">
        {a.advanced && <span className="site-docs-badge">{tx(locale, 'Technical reference', 'Tham chiếu kỹ thuật')}</span>}
        <span>{tx(locale, `${a.steps.length} steps`, `${a.steps.length} bước`)}{pictures ? tx(locale, ` · ${pictures} screenshots`, ` · ${pictures} ảnh chụp`) : ''}</span>
        <span>{tx(locale, 'Updated', 'Cập nhật')} <time dateTime={a.updated}>{a.updated}</time></span>
        {a.appScreen && <SiteLink path="/studio" locale={locale}><ExternalLink size={13}/>{tx(locale, 'Try the web sample', 'Thử bản mẫu trên web')}</SiteLink>}
      </div>
      <DocsToc slug={slug} locale={locale} inline/>
      <GuideArticleBody article={a} locale={locale} link={link} shot={shotFor(locale)}/>
      <nav className="site-docs-pager" aria-label={tx(locale, 'Previous and next guide', 'Bài trước và bài sau')}>
        {prev ? <SiteLink path={`/docs/${prev.slug}`} locale={locale}><ArrowLeft size={15}/><span><small>{tx(locale, 'Previous', 'Bài trước')}</small>{pick(prev.title, locale)}</span></SiteLink> : <span/>}
        {next ? <SiteLink path={`/docs/${next.slug}`} locale={locale} className="is-next"><span><small>{tx(locale, 'Next', 'Bài sau')}</small>{pick(next.title, locale)}</span><ArrowRight size={15}/></SiteLink> : <span/>}
      </nav>
    </article>
    <DocsToc slug={slug} locale={locale}/>
  </div></section>;
}
