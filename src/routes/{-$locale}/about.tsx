import { createFileRoute } from '@tanstack/react-router';
import { ProductPage } from '@/site/Pages';
import { pageHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/about')({staticData:{sitemap:true},head:({params})=>pageHead('about',localeOf(params.locale)),component:Page});
function Page(){const {locale}=Route.useParams();return <ProductPage page="about" locale={localeOf(locale)}/>}
