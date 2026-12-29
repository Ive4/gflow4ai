import { useEffect, useRef, useState } from 'react';
import { ImageOff, Maximize2, X } from 'lucide-react';
import type { Locale } from './content';
import { STEP_SHOT_SIZES, guideShotImage } from './guideShots';

const tx = (locale: Locale, en: string, vi: string) => (locale === 'vi' ? vi : en);

/**
 * One step screenshot of a guide article: click (or Enter) opens it large in a dialog.
 * A missing or broken picture becomes a labelled box instead of a broken image.
 */
export function StepShot({ id, locale }: { id: string; locale: Locale }) {
  const img = guideShotImage(id, locale);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const credit = tx(locale, 'Real app screen · web sample data · private details blurred', 'Ảnh chụp app thật · dữ liệu mẫu · đã che thông tin riêng');

  if (!img || failed) {
    return <figure className="site-step-shot is-missing">
      <div className="site-step-shot-missing"><ImageOff size={18} aria-hidden/><span>{tx(locale, 'Picture unavailable', 'Chưa tải được ảnh')}</span></div>
      <figcaption>{img?.alt ?? id}</figcaption>
    </figure>;
  }

  const large = img.srcSet.split(', ').pop()?.split(' ')[0] ?? img.src;
  return <figure className="site-step-shot">
    <button type="button" className="site-step-shot-open" onClick={() => setOpen(true)} aria-label={`${img.alt} — ${tx(locale, 'enlarge', 'phóng to')}`}>
      <img src={img.src} srcSet={img.srcSet} sizes={STEP_SHOT_SIZES} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" onError={() => setFailed(true)}/>
      <span className="site-step-shot-zoom" aria-hidden><Maximize2 size={14}/></span>
    </button>
    <figcaption><span>{img.alt}</span><small>{credit}</small></figcaption>
    <dialog ref={dialog} className="site-shot-dialog" aria-label={img.alt} onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <button type="button" className="site-shot-dialog-close" onClick={() => setOpen(false)} aria-label={tx(locale, 'Close', 'Đóng')}><X size={18}/></button>
      {open ? <img src={large} alt={img.alt} width={img.width} height={img.height}/> : null}
      <p>{img.alt} · {credit}</p>
    </dialog>
  </figure>;
}
