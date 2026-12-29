import { createFileRoute } from '@tanstack/react-router';
import { ProductPage } from '@/site/Pages';
import { pageHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/legal/privacy')({staticData:{sitemap:true},head:({params})=>pageHead('privacy',localeOf(params.locale)),component:Page});
function Page(){const {locale}=Route.useParams();return <ProductPage page="privacy" locale={localeOf(locale)}/>}
