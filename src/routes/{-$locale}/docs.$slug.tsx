import { createFileRoute, notFound } from '@tanstack/react-router';
import { guideArticle } from '@/studio/guide';
import { DocArticlePage } from '@/site/Docs';
import { localeOf } from '@/site/seo';
import { docArticleHead } from '@/site/docsSeo';
export const Route = createFileRoute('/{-$locale}/docs/$slug')({
  staticData: { sitemap: true },
  beforeLoad: ({ params }) => { if (!guideArticle(params.slug)) throw notFound(); },
  head: ({ params }) => {
    const a = guideArticle(params.slug);
    const locale = localeOf(params.locale);
    return a ? docArticleHead(a, locale) : { meta: [{ title: 'Page unavailable | GFlow4AI' }, { name: 'robots', content: 'noindex' }] };
  },
  component: Page,
});
function Page() { const { locale, slug } = Route.useParams(); return <DocArticlePage slug={slug} locale={localeOf(locale)} />; }
