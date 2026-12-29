import { createFileRoute } from '@tanstack/react-router';
import { getRouterInstance } from '@tanstack/react-start';
import { sitemapStaticPaths, sitemapXML, sitemapPathForLocation, isSitemapRouteIncluded, type SitemapEntry } from '@/lib/sitemap';
import { agents, useCases, ORIGIN } from '@/site/content';
import { destinations } from '@/site/links';
import { guideArticles } from '@/studio/guide';
export const Route=createFileRoute('/sitemap.xml')({staticData:{sitemap:false},server:{handlers:{GET:async()=>{
 const router=await getRouterInstance();const entries:SitemapEntry[]=sitemapStaticPaths(router).map(path=>({path}));
 for(const locale of [undefined,'vi']){
  for(const to of Object.values(destinations)){
   const loc=router.buildLocation({to,params:{locale},search:()=>({}),hash:''});
   const match=router.matchRoutes(loc.pathname).at(-1);
   if(match){const path=sitemapPathForLocation(router,loc,match.routeId);if(path)entries.push({path})}
  }
  const agentId='/{-$locale}/agents/$slug';
  if(isSitemapRouteIncluded(router.routesById[agentId]))for(const agent of agents){const loc=router.buildLocation({to:'/{-$locale}/agents/$slug',params:{locale,slug:agent.slug},search:()=>({}),hash:''});const path=sitemapPathForLocation(router,loc,agentId);if(path)entries.push({path})}
  const docId='/{-$locale}/docs/$slug';
  if(isSitemapRouteIncluded(router.routesById[docId]))for(const a of guideArticles()){const loc=router.buildLocation({to:'/{-$locale}/docs/$slug',params:{locale,slug:a.slug},search:()=>({}),hash:''});const path=sitemapPathForLocation(router,loc,docId);if(path)entries.push({path})}
  const caseId='/{-$locale}/use-cases/$slug';
  if(isSitemapRouteIncluded(router.routesById[caseId]))for(const item of useCases){const loc=router.buildLocation({to:'/{-$locale}/use-cases/$slug',params:{locale,slug:item.slug},search:()=>({}),hash:''});const path=sitemapPathForLocation(router,loc,caseId);if(path)entries.push({path})}
 }
 return new Response(sitemapXML(ORIGIN,entries),{headers:{'Content-Type':'application/xml','Cache-Control':'public, max-age=3600'}})
}}}});
