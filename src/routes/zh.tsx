import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@/site/Home';
import { SiteShell } from '@/site/Shell';
import { pageHead } from '@/site/seo';
export const Route = createFileRoute('/zh')({staticData:{sitemap:true},head:()=>pageHead('home','zh'),component:ChineseHome});
function ChineseHome(){return <SiteShell locale="zh"><Home locale="zh"/></SiteShell>}
