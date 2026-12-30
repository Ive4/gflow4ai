import { ORIGIN, pages, type Locale, type PageKey, t, c, localPath } from './content';
import {pictureAssets} from './pictures';
const searchTitles: Record<PageKey,ReturnType<typeof c>>={home:c('Creative studio for AI Agents','面向 AI Agent 的创意工作室'),features:c('Video, profiles, characters & queue features','视频、配置文件、角色与队列功能'),'how-it-works':c('How the Windows studio works','Windows 工作室运作方式'),agents:c('Local AI agent connections: MCP & REST','本地 AI Agent 连接：MCP 与 REST'),'use-cases':c('Creative video & image workflows','创意视频与图片工作流'),download:c('Download Flow Studio for Windows','下载 Windows 版 Flow Studio'),changelog:c('Flow Studio desktop release notes','Flow Studio 桌面版更新日志'),'open-source':c('Source release status & credits','源码开放说明与致谢'),about:c('Made by Andrew Babo','Made by Andrew Babo'),privacy:c('Privacy & local data','隐私与本地数据'),disclaimer:c('Google Flow usage disclaimer','Google Flow 使用免责声明')};
export function pageHead(key: PageKey, locale: Locale) { const p=pages[key];const head=contentHead(p.path,t(searchTitles[key],locale),t(p.description,locale),locale);return {...head,links:[...head.links,...(key==='home'?[{rel:'preload',as:'image',href:pictureAssets.garden.src,imageSrcSet:pictureAssets.garden.srcSet,imageSizes:'100vw',fetchPriority:'high' as const}]:[])]}; }
export interface HeadExtras {
  /** Breadcrumb between the home page and this page, e.g. the guide index. */
  crumbs?: { name: string; path: string }[];
  /** Extra schema.org nodes (article, how-to…). */
  graph?: object[];
  /** Absolute image URL shown by this page (og:image and twitter:image). */
  image?: string;
  ogType?: 'website' | 'article';
}
export function contentHead(path: string, title: string, description: string, locale: Locale, x: HeadExtras = {}) {
 const fullTitle='GFlow4AI — '+title;const url=ORIGIN+localPath(path,locale);
 const webPage={'@type':'WebPage','@id':url,name:fullTitle,description,url,inLanguage:locale,isPartOf:{'@id':ORIGIN+'/#website'}};
 const graph:object[]=[webPage,{'@type':'WebSite','@id':ORIGIN+'/#website',name:'GFlow4AI',url:ORIGIN,publisher:{'@id':ORIGIN+'/#creator'}},{'@type':'Person','@id':ORIGIN+'/#creator',name:'Andrew Babo'},...(x.graph??[])];
 if(path==='/'||path==='/download')graph.push({'@type':'SoftwareApplication',name:'GFlow4AI — Flow Studio',operatingSystem:'Windows',applicationCategory:'MultimediaApplication',description:'Local-first Windows desktop workflow studio for Google Flow.',url:ORIGIN,downloadUrl:ORIGIN+'/download',creator:{'@id':ORIGIN+'/#creator'}});
 const trail=[{name:'GFlow4AI',item:ORIGIN+localPath('/',locale)},...(x.crumbs??[]).map(c=>({name:c.name,item:ORIGIN+localPath(c.path,locale)})),{name:title,item:url}];
 if(path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:trail.map((t,i)=>({'@type':'ListItem',position:i+1,...t}))});
 const image=x.image?[{property:'og:image',content:x.image},{name:'twitter:image',content:x.image}]:[];
 return {meta:[{title:fullTitle},{name:'description',content:description},{property:'og:title',content:fullTitle},{property:'og:description',content:description},{property:'og:type',content:x.ogType??'website'},{property:'og:url',content:url},{property:'og:locale',content:locale==='zh'?'zh_CN':'en_US'},{name:'twitter:card',content:'summary_large_image'},...image],links:[{rel:'canonical',href:url},{rel:'alternate',hrefLang:'en',href:ORIGIN+path},{rel:'alternate',hrefLang:'zh',href:ORIGIN+localPath(path,'zh')},{rel:'alternate',hrefLang:'x-default',href:ORIGIN+path}],scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@graph':graph})}]};
}
export function localeOf(value?: string): Locale {return value==='zh'?'zh':'en'}
