import { createFileRoute } from '@tanstack/react-router';
import { ProductPage } from '@/site/Pages';
import { pageHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/use-cases/')({staticData:{sitemap:true},head:({params})=>pageHead('use-cases',localeOf(params.locale)),component:Page});
function Page(){const {locale}=Route.useParams();return <ProductPage page="use-cases" locale={localeOf(locale)}/>}
