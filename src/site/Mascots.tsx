import clap from '@/assets/optimized/mascot-0.webp.asset.json';
import camera from '@/assets/optimized/mascot-1.webp.asset.json';
import star from '@/assets/optimized/mascot-2.webp.asset.json';
import moon from '@/assets/optimized/mascot-4.webp.asset.json';
export function Mascots({placement}:{placement:'workspace'|'footer'}){return <div className={`site-mascots site-mascots-${placement}`} aria-hidden="true">{(placement==='workspace'?[clap,camera]:[star,moon]).map((asset,i)=><img key={asset.url} src={asset.url} alt="" width={180} height={180} loading="lazy" decoding="async" className={`site-mascot site-mascot-${i}`}/>)}</div>}