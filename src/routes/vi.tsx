import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@/site/Home';
import { SiteShell } from '@/site/Shell';
import { pageHead } from '@/site/seo';
export const Route = createFileRoute('/vi')({staticData:{sitemap:true},head:()=>pageHead('home','vi'),component:VietnameseHome});
function VietnameseHome(){return <SiteShell locale="vi"><Home locale="vi"/></SiteShell>}
