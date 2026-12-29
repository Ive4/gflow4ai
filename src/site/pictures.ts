import garden480 from '@/assets/optimized/garden-480.webp.asset.json';
import garden960 from '@/assets/optimized/garden-960.webp.asset.json';
import garden1600 from '@/assets/optimized/garden-1600.webp.asset.json';
import architecture480 from '@/assets/optimized/architecture-480.webp.asset.json';
import architecture960 from '@/assets/optimized/architecture-960.webp.asset.json';
import architecture1600 from '@/assets/optimized/architecture-1600.webp.asset.json';
import portrait480 from '@/assets/optimized/portrait-480.webp.asset.json';
import portrait960 from '@/assets/optimized/portrait-960.webp.asset.json';
import portrait1600 from '@/assets/optimized/portrait-1600.webp.asset.json';
import object480 from '@/assets/optimized/object-480.webp.asset.json';
import object960 from '@/assets/optimized/object-960.webp.asset.json';
import object1600 from '@/assets/optimized/object-1600.webp.asset.json';
export const pictureAssets={
 garden:{src:garden1600.url,srcSet:`${garden480.url} 480w, ${garden960.url} 960w, ${garden1600.url} 1600w`},
 architecture:{src:architecture1600.url,srcSet:`${architecture480.url} 480w, ${architecture960.url} 960w, ${architecture1600.url} 1024w`},
 portrait:{src:portrait1600.url,srcSet:`${portrait480.url} 480w, ${portrait960.url} 960w, ${portrait1600.url} 1024w`},
 object:{src:object1600.url,srcSet:`${object480.url} 480w, ${object960.url} 960w, ${object1600.url} 1024w`},
};
export const images:Record<string,string>=Object.fromEntries(Object.entries(pictureAssets).map(([key,a])=>[key,a.src]));
export function pictureSet(key:string){return pictureAssets[key as keyof typeof pictureAssets]?.srcSet}
