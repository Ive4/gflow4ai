import { createFileRoute } from '@tanstack/react-router';
import { ProductPage } from '@/site/Pages';
import { pageHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/how-it-works')({staticData:{sitemap:true},head:({params})=>pageHead('how-it-works',localeOf(params.locale)),component:Page});
function Page(){const {locale}=Route.useParams();return <ProductPage page="how-it-works" locale={localeOf(locale)}/>}
