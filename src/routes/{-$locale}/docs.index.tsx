import { createFileRoute } from '@tanstack/react-router';
import { DocsIndex } from '@/site/Docs';
import { contentHead, localeOf } from '@/site/seo';
export const Route = createFileRoute('/{-$locale}/docs/')({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const locale = localeOf(params.locale);
    return locale === 'vi'
      ? contentHead('/docs', 'Hướng dẫn sử dụng Flow Studio', 'Hướng dẫn chi tiết từng bước: cài app Windows, hồ sơ Google và proxy, tạo ảnh và video, nhân vật, hàng chờ, thư viện và kết nối AI agent.', locale)
      : contentHead('/docs', 'Flow Studio user guide', 'Detailed step-by-step guides: install the Windows app, Google profiles and proxies, create images and videos, characters, queue, library and AI agents.', locale);
  },
  component: Page,
});
function Page() { const { locale } = Route.useParams(); return <DocsIndex locale={localeOf(locale)} />; }
