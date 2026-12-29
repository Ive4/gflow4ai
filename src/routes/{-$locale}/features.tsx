import { createFileRoute } from '@tanstack/react-router';
import { ProductPage } from '@/site/Pages';
import { pageHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/features')({staticData:{sitemap:true},head:({params})=>pageHead('features',localeOf(params.locale)),component:Page});
function Page(){const {locale}=Route.useParams();return <ProductPage page="features" locale={localeOf(locale)}/>}
