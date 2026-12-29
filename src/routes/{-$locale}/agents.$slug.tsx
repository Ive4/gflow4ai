import { createFileRoute, notFound } from '@tanstack/react-router';
import { agents, t } from '@/site/content';
import { AgentDetail } from '@/site/Pages';
import { contentHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/agents/$slug')({staticData:{sitemap:true},beforeLoad:({params})=>{if(!agents.some(item=>item.slug===params.slug))throw notFound()},head:({params})=>{const item=agents.find(item=>item.slug===params.slug);const locale=localeOf(params.locale);return item?contentHead('/agents/'+item.slug,(locale==="vi"?"Kết nối "+item.name+" với GFlow4AI":item.name+" × GFlow4AI"),t(item.description,locale),locale):{meta:[{title:'Page unavailable | GFlow4AI'},{name:'robots',content:'noindex'}]}},component:Page});
function Page(){const {locale,slug}=Route.useParams();return <AgentDetail slug={slug} locale={localeOf(locale)}/>}
