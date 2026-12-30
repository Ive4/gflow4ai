import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { type Locale } from './content';
export const destinations = {
 '/features':'/{-$locale}/features', '/how-it-works':'/{-$locale}/how-it-works', '/agents':'/{-$locale}/agents', '/use-cases':'/{-$locale}/use-cases', '/download':'/{-$locale}/download', '/changelog':'/{-$locale}/changelog', '/open-source':'/{-$locale}/open-source', '/about':'/{-$locale}/about', '/legal/privacy':'/{-$locale}/legal/privacy', '/legal/disclaimer':'/{-$locale}/legal/disclaimer', '/docs':'/{-$locale}/docs',
} as const;
export function SiteLink({path,locale='en',children,className,onClick}:{path:string;locale?:Locale;children:ReactNode;className?:string;onClick?:()=>void}) {
 const props={className,onClick};
 if(path==='/') return locale==='zh'?<Link to="/zh" {...props}>{children}</Link>:<Link to="/" {...props}>{children}</Link>;
 if(path==='/studio') return <Link to="/studio" {...props}>{children}</Link>;
 if(path.startsWith('/agents/')) return <Link to="/{-$locale}/agents/$slug" params={{locale:locale==='zh'?'zh':undefined,slug:path.slice('/agents/'.length)}} {...props}>{children}</Link>;
 if(path.startsWith('/docs/')) return <Link to="/{-$locale}/docs/$slug" params={{locale:locale==='zh'?'zh':undefined,slug:path.slice('/docs/'.length)}} {...props}>{children}</Link>;
 if(path.startsWith('/use-cases/')) return <Link to="/{-$locale}/use-cases/$slug" params={{locale:locale==='zh'?'zh':undefined,slug:path.slice('/use-cases/'.length)}} {...props}>{children}</Link>;
 const entry=Object.entries(destinations).find(([key])=>key===path);
 if(!entry) return <span className={className}>{children}</span>;
 return <Link to={entry[1]} params={{locale:locale==='zh'?'zh':undefined}} {...props}>{children}</Link>;
}
