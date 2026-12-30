import { createFileRoute } from '@tanstack/react-router';
import { DocsIndex } from '@/site/Docs';
import { contentHead, localeOf } from '@/site/seo';
export const Route = createFileRoute('/{-$locale}/docs/')({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const locale = localeOf(params.locale);
    return locale === 'zh'
      ? contentHead('/docs', 'Flow Studio 使用指南', '详细分步指南：安装 Windows 应用、配置 Google 配置文件与代理、生成图片和视频、管理角色、队列、素材库及连接 AI Agent。', locale)
      : contentHead('/docs', 'Flow Studio user guide', 'Detailed step-by-step guides: install the Windows app, Google profiles and proxies, create images and videos, characters, queue, library and AI agents.', locale);
  },
  component: Page,
});
function Page() { const { locale } = Route.useParams(); return <DocsIndex locale={localeOf(locale)} />; }
