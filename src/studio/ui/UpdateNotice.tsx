import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { StudioApi } from "../api";
import { shouldOfferUpdate, UPDATE_CHECK_INTERVAL_MS, type UpdateInfo } from "../domain/update";
import { useStudioLocale } from "./Locale";
import { Button, IconButton } from "./primitives";

const KEY = "gflow.update.dismissed";

/** Offers a newer version from the website; the user decides — nothing is downloaded or installed by itself. */
export function UpdateNotice({ api, current }: { api: StudioApi; current: string }) {
  const vi = useStudioLocale() === "vi";
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  useEffect(() => {
    if (!api.checkUpdate) return;
    try { setDismissed(localStorage.getItem(KEY)); } catch { /* ignore */ }
    let alive = true;
    const run = () => api.checkUpdate!().then((i) => alive && setInfo(i)).catch(() => {});
    const first = setTimeout(run, 5000);
    const every = setInterval(run, UPDATE_CHECK_INTERVAL_MS);
    return () => { alive = false; clearTimeout(first); clearInterval(every); };
  }, [api]);
  if (!info || !shouldOfferUpdate(current, info, dismissed)) return null;
  const later = () => { try { localStorage.setItem(KEY, info.version); } catch { /* ignore */ } setDismissed(info.version); };
  return (
    <div role="status" className="glass fixed bottom-4 right-4 z-40 flex max-w-sm items-start gap-3 rounded-2xl p-4">
      <Download className="mt-0.5 size-5 shrink-0 text-brand-ink" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{vi ? `Có bản mới ${info.version}` : `Version ${info.version} is available`}</p>
        <p className="mt-0.5 text-[12px] text-ink-2">{vi ? `Bạn đang dùng ${current}. Cài đè lên, hồ sơ và thư viện được giữ nguyên.` : `You have ${current}. Install over it; profiles and library are kept.`}</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="primary" onClick={() => window.open(info.page, "_blank")}>{vi ? "Tải bản mới" : "Get update"}</Button>
          <Button size="sm" variant="ghost" onClick={later}>{vi ? "Để sau" : "Later"}</Button>
        </div>
      </div>
      <IconButton label={vi ? "Đóng" : "Close"} onClick={later}><X className="size-4" /></IconButton>
    </div>
  );
}
