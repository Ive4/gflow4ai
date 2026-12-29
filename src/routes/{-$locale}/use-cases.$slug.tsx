import { createFileRoute, notFound } from '@tanstack/react-router';
import { useCases, t } from '@/site/content';
import { CaseDetail } from '@/site/Pages';
import { contentHead, localeOf } from '@/site/seo';
export const Route=createFileRoute('/{-$locale}/use-cases/$slug')({staticData:{sitemap:true},beforeLoad:({params})=>{if(!useCases.some(item=>item.slug===params.slug))throw notFound()},head:({params})=>{const item=useCases.find(item=>item.slug===params.slug);const locale=localeOf(params.locale);return item?contentHead('/use-cases/'+item.slug,t(item.title,locale),t(item.text,locale),locale):{meta:[{title:'Page unavailable | GFlow4AI'},{name:'robots',content:'noindex'}]}},component:Page});
function Page(){const {locale,slug}=Route.useParams();return <CaseDetail slug={slug} locale={localeOf(locale)}/>}
