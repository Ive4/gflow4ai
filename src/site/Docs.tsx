import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, BookOpen, ExternalLink } from 'lucide-react';
import { CHAPTERS, GLOSSARY, chapterArticles, chapterOf, guideArticle, guideNeighbours, pick, searchGuide } from '@/studio/guide';
import { GuideArticleBody, stepAnchor, type LinkRenderer, type ShotRenderer } from '@/studio/guide/GuideView';
import type { Locale } from './content';
import { SiteLink } from './links';
import { PageHero } from './Pages';
import { StepShot } from './StepShot';

const tx = (locale: Locale, en: string, zh: string) => (locale === 'zh' ? zh : en);
const linkFor = (locale: Locale): LinkRenderer => (slug, label, key) => <SiteLink key={key} path={`/docs/${slug}`} locale={locale}>{label}</SiteLink>;

function DocsSidebar({ locale, current }: { locale: Locale; current?: string }) {
  return <nav className="site-docs-nav" aria-label={tx(locale, 'Guide chapters', '指南章节')}>
    <SiteLink path="/docs" locale={locale} className="site-docs-home"><BookOpen size={15}/>{tx(locale, 'All guides', '全部指南')}</SiteLink>
    {CHAPTERS.map(ch => <div key={ch.id} className="site-docs-group"><div className="site-docs-group-title">{pick(ch.title, locale)}</div><ul>{chapterArticles(ch.id).map(a => <li key={a.slug}><SiteLink path={`/docs/${a.slug}`} locale={locale} className={a.slug === current ? 'is-current' : ''}>{pick(a.title, locale)}</SiteLink></li>)}</ul></div>)}
  </nav>;
}

export function DocsIndex({ locale }: { locale: Locale }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => searchGuide(q, locale), [q, locale]);
  return <>
    <PageHero eyebrow={tx(locale, 'Guide', '使用指南')} title={tx(locale, 'Everything you need, step by step.', '你需要的一切，一步步带你上手。')} description={tx(locale, 'Detailed guides for Flow Studio on Windows: install, Google profiles, creating images and videos, characters, queue, library and AI agents. The same guide lives inside the app.', 'Windows 版 Flow Studio 详细使用指南：安装部署、Google 配置文件、图片与视频生成、角色、队列、素材库以及 AI Agent 接入。应用内置相同内容。')} locale={locale}>
      <label className="site-docs-search"><Search size={18}/><span className="guide-sr">{tx(locale, 'Search the guide', '搜索使用指南')}</span><input value={q} onChange={e => setQ(e.target.value)} placeholder={tx(locale, 'Search: proxy, credit, character, 403…', '搜索：代理、积分、角色、403…')}/></label>
    </PageHero>
    <section className="site-section"><div className="site-container">
      {q.trim() ? <div className="site-docs-results"><p className="site-docs-count">{results.length ? tx(locale, `${results.length} guides found`, `找到 ${results.length} 篇指南`) : tx(locale, 'No guide matches. Try a shorter word.', '未找到匹配的指南，请尝试更简短的关键词。')}</p>{results.map(a => <SiteLink key={a.slug} path={`/docs/${a.slug}`} locale={locale} className="site-docs-card"><span className="site-docs-card-chapter">{pick(chapterOf(a.chapter)!.title, locale)}</span><strong>{pick(a.title, locale)}</strong><span>{pick(a.summary, locale)}</span></SiteLink>)}</div> :
      <div className="site-docs-chapters">{CHAPTERS.map(ch => <article key={ch.id} className="site-docs-chapter"><div className="site-docs-chapter-n">{String(ch.order).padStart(2, '0')}</div><h2>{pick(ch.title, locale)}</h2><p>{pick(ch.summary, locale)}</p><ul>{chapterArticles(ch.id).map(a => <li key={a.slug}><SiteLink path={`/docs/${a.slug}`} locale={locale}>{pick(a.title, locale)}<ArrowRight size={14}/></SiteLink></li>)}</ul></article>)}</div>}
      <section className="site-docs-glossary" aria-labelledby="glossary"><h2 id="glossary">{tx(locale, 'Glossary', '术语表')}</h2><dl>{GLOSSARY.map(g => <div key={g.id}><dt>{pick(g.term, locale)}</dt><dd>{pick(g.definition, locale)}</dd></div>)}</dl></section>
    </div></section>
  </>;
}

const shotFor = (locale: Locale): ShotRenderer => (id) => <StepShot id={id} locale={locale}/>;

function DocsToc({ slug, locale, inline = false }: { slug: string; locale: Locale; inline?: boolean }) {
  const a = guideArticle(slug)!;
  const items: { href: string; n?: number; label: string }[] = [
    ...(a.before.length ? [{ href: '#guide-before', label: tx(locale, 'Before you start', '开始前准备') }] : []),
    ...a.steps.map((s, i) => ({ href: '#' + stepAnchor(i + 1), n: i + 1, label: pick(s.title, locale) })),
    { href: '#guide-success', label: tx(locale, 'When it worked', '成功后的表现') },
    ...(a.troubleshoot.length ? [{ href: '#guide-trouble', label: tx(locale, 'If something goes wrong', '遇到问题时') }] : []),
  ];
  const list = <ol>{items.map(x => <li key={x.href}><a href={x.href}>{x.n ? <span>{x.n}</span> : null}{x.label}</a></li>)}</ol>;
  if (inline) return <details className="site-docs-toc-inline"><summary>{tx(locale, 'On this page', '本页目录')} · {tx(locale, `${a.steps.length} steps`, `${a.steps.length} 个步骤`)}</summary><nav aria-label={tx(locale, 'On this page', '本页目录')}>{list}</nav></details>;
  return <nav className="site-docs-toc" aria-label={tx(locale, 'On this page', '本页目录')}>
    <div className="site-docs-toc-title">{tx(locale, 'On this page', '本页目录')}</div>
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
      <div className="site-breadcrumb"><SiteLink path="/docs" locale={locale}>{tx(locale, 'Guide', '使用指南')}</SiteLink><span>/</span><span>{ch ? pick(ch.title, locale) : ''}</span></div>
      <h1>{pick(a.title, locale)}</h1>
      <div className="site-docs-meta">
        {a.advanced && <span className="site-docs-badge">{tx(locale, 'Technical reference', '技术参考')}</span>}
        <span>{tx(locale, `${a.steps.length} steps`, `${a.steps.length} 个步骤`)}{pictures ? tx(locale, ` · ${pictures} screenshots`, ` · ${pictures} 张截图`) : ''}</span>
        <span>{tx(locale, 'Updated', '更新于')} <time dateTime={a.updated}>{a.updated}</time></span>
        {a.appScreen && <SiteLink path="/studio" locale={locale}><ExternalLink size={13}/>{tx(locale, 'Try the web sample', '体验网页示例')}</SiteLink>}
      </div>
      <DocsToc slug={slug} locale={locale} inline/>
      <GuideArticleBody article={a} locale={locale} link={link} shot={shotFor(locale)}/>
      <nav className="site-docs-pager" aria-label={tx(locale, 'Previous and next guide', '上一篇与下一篇指南')}>
        {prev ? <SiteLink path={`/docs/${prev.slug}`} locale={locale}><ArrowLeft size={15}/><span><small>{tx(locale, 'Previous', '上一篇')}</small>{pick(prev.title, locale)}</span></SiteLink> : <span/>}
        {next ? <SiteLink path={`/docs/${next.slug}`} locale={locale} className="is-next"><span><small>{tx(locale, 'Next', '下一篇')}</small>{pick(next.title, locale)}</span><ArrowRight size={15}/></SiteLink> : <span/>}
      </nav>
    </article>
    <DocsToc slug={slug} locale={locale}/>
  </div></section>;
}
