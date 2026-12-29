import { chapterOf, parseBody, pick, type GuideArticle } from '@/studio/guide';
import type { Inline } from '@/studio/guide/parse';
import { ORIGIN, localPath, type Locale } from './content';
import { guideShotAbsolute } from './guideShots';
import { contentHead } from './seo';

const inlineText = (v: Inline[]) => v.map((x) => x.v).join('');

/** Markdown-light guide text as plain sentences (for descriptions and structured data). */
export function plainGuideText(src: string): string {
  return parseBody(src)
    .map((b) => (b.k === 'p' ? inlineText(b.v) : b.k === 'ul' ? b.v.map(inlineText).join('; ') : b.v))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First step picture of an article, used as its social preview. */
export function articleCover(a: GuideArticle, locale: Locale): string | undefined {
  const first = a.steps.find((s) => s.shot)?.shot;
  return first ? guideShotAbsolute(first, locale) : undefined;
}

/** Head of one guide article: page meta plus TechArticle and HowTo structured data. */
export function docArticleHead(a: GuideArticle, locale: Locale) {
  const path = '/docs/' + a.slug;
  const url = ORIGIN + localPath(path, locale);
  const title = pick(a.title, locale);
  const description = plainGuideText(pick(a.summary, locale));
  const image = articleCover(a, locale);
  const chapter = chapterOf(a.chapter);
  const article = {
    '@type': 'TechArticle',
    '@id': url + '#article',
    headline: title,
    description,
    inLanguage: locale,
    dateModified: a.updated,
    articleSection: chapter ? pick(chapter.title, locale) : undefined,
    proficiencyLevel: a.advanced ? 'Expert' : 'Beginner',
    author: { '@id': ORIGIN + '/#creator' },
    publisher: { '@id': ORIGIN + '/#creator' },
    mainEntityOfPage: { '@id': url },
    ...(image ? { image } : {}),
  };
  const howTo = {
    '@type': 'HowTo',
    '@id': url + '#howto',
    name: title,
    description,
    inLanguage: locale,
    step: a.steps.map((s, i) => {
      const img = s.shot ? guideShotAbsolute(s.shot, locale) : undefined;
      return {
        '@type': 'HowToStep',
        position: i + 1,
        name: pick(s.title, locale),
        text: plainGuideText(pick(s.body, locale)),
        url: `${url}#step-${i + 1}`,
        ...(img ? { image: img } : {}),
      };
    }),
  };
  return contentHead(path, title, description, locale, {
    crumbs: [{ name: locale === 'vi' ? 'Hướng dẫn' : 'Guide', path: '/docs' }],
    graph: [article, howTo],
    ...(image ? { image } : {}),
    ogType: 'article',
  });
}
