import { ORIGIN, pages, type Locale, type PageKey, t, c, localPath } from './content';
import {pictureAssets} from './pictures';
const searchTitles: Record<PageKey,ReturnType<typeof c>>={home:c('Creative studio for AI Agents','Studio sáng tạo cho AI Agents'),features:c('Video, profiles, characters & queue features','Tính năng video, hồ sơ, nhân vật và hàng chờ'),'how-it-works':c('How the Windows studio works','Cách hoạt động của studio Windows'),agents:c('Local AI agent connections: MCP & REST','Kết nối AI agents nội bộ: MCP và REST'),'use-cases':c('Creative video & image workflows','Ứng dụng tạo video và hình ảnh'),download:c('Download Flow Studio for Windows','Tải Flow Studio cho Windows'),changelog:c('Flow Studio desktop release notes','Ghi chú cập nhật app Flow Studio'),'open-source':c('Source release status & credits','Trạng thái mã nguồn và ghi công'),about:c('Made by Andrew Babo','Made by Andrew Babo'),privacy:c('Privacy & local data','Quyền riêng tư và dữ liệu trên máy'),disclaimer:c('Google Flow usage disclaimer','Lưu ý sử dụng Google Flow')};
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
 return {meta:[{title:fullTitle},{name:'description',content:description},{property:'og:title',content:fullTitle},{property:'og:description',content:description},{property:'og:type',content:x.ogType??'website'},{property:'og:url',content:url},{property:'og:locale',content:locale==='vi'?'vi_VN':'en_US'},{name:'twitter:card',content:'summary_large_image'},...image],links:[{rel:'canonical',href:url},{rel:'alternate',hrefLang:'en',href:ORIGIN+path},{rel:'alternate',hrefLang:'vi',href:ORIGIN+localPath(path,'vi')},{rel:'alternate',hrefLang:'x-default',href:ORIGIN+path}],scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@graph':graph})}]};
}
export function localeOf(value?: string): Locale {return value==='vi'?'vi':'en'}
