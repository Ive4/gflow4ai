import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@/site/Home';
import { SiteShell } from '@/site/Shell';
import { pageHead } from '@/site/seo';
export const Route = createFileRoute('/')({staticData:{sitemap:true},head:()=>pageHead('home','en'),component:Index});
function Index(){return <SiteShell><Home/></SiteShell>}
