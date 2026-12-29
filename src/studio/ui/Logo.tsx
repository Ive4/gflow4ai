import logo from './gflow-logo.png';
/** Shared original GF logo, bundled identically in web and Windows renderers. */
export function LogoMark({size=32}:{size?:number}){return <img src={logo} width={size} height={size} alt="" aria-hidden className="shrink-0 object-contain"/>}
