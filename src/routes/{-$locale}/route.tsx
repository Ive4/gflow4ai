import { createFileRoute, notFound, Outlet } from '@tanstack/react-router';
import { SiteShell } from '@/site/Shell';
import { localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}')({staticData:{sitemap:false},beforeLoad:({params})=>{if(params.locale!==undefined&&params.locale!=='zh')throw notFound()},component:Layout});
function Layout(){const {locale}=Route.useParams();return <SiteShell locale={localeOf(locale)}><Outlet/></SiteShell>}
