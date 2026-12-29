import { useStudioText } from "../ui/Locale";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Info, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import type { IdentityReport, IdentityStatus, Profile } from "../api";
import { errorMessage, useApi, useNow } from "../context";
import { relativeTime } from "../domain/format";
import { Button, cx, Dialog } from "../ui/primitives";

/** Detailed public check pages, opened in the profile's own Chrome on request. */
const DETAIL_URL = "https://browserleaks.com/ip";

const STATUS: Record<IdentityStatus, { icon: typeof CheckCircle2; className: string; label: string; en: string }> = {
  ok: { icon: CheckCircle2, className: "text-ok-ink", label: "Khớp", en: "Match" },
  warn: { icon: AlertTriangle, className: "text-warn-ink", label: "Cần xem", en: "Review" },
  fail: { icon: XCircle, className: "text-bad-ink", label: "Không khớp", en: "Mismatch" },
  info: { icon: Info, className: "text-ink-3", label: "Thông tin", en: "Info" },
};

const OVERALL: Record<IdentityReport["overall"], { tone: string; title: string; en: string }> = {
  ok: { tone: "bg-ok-soft text-ok-ink", title: "Danh tính khớp hồ sơ", en: "Identity matches the profile" },
  warn: { tone: "bg-warn-soft text-warn-ink", title: "Gần khớp — có mục cần xem", en: "Nearly matches — some items need a look" },
  fail: { tone: "bg-bad-soft text-bad-ink", title: "Có mục không khớp", en: "Some items don't match" },
};

export function IdentityDialog({ profile: p, open, onClose }: { profile: Profile; open: boolean; onClose: () => void }) {
  const t = useStudioText();
  const api = useApi();
  const now = useNow(15000);
  const [report, setReport] = useState<IdentityReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState(false);
  const seq = useRef(0);

  const check = useCallback(async () => {
    const n = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const r = await api.checkIdentity(p.id);
      if (n === seq.current) setReport(r);
    } catch (e) {
      if (n === seq.current) setError(errorMessage(e));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [api, p.id]);

  useEffect(() => {
    if (!open) return;
    setReport(null);
    void check();
    return () => {
      seq.current++;
    };
  }, [open, check]);

  const openDetails = async () => {
    setOpening(true);
    try {
      await api.openUrl(p.id, DETAIL_URL, { newTab: true });
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setOpening(false);
    }
  };

  const overall = report ? OVERALL[report.overall] : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("Kiểm danh tính", "Check identity")}
      description={t(`Những gì trang web thấy từ Chrome của “${p.name}”, so với proxy, giờ và ngôn ngữ của hồ sơ.`, `What websites see from “${p.name}”'s Chrome, compared with the profile's proxy, time and language.`)}
      width={600}
      footer={
        <>
          <Button variant="ghost" icon={<ExternalLink className="size-4" />} loading={opening} disabled={loading} onClick={() => void openDetails()} title={t("Mở trang kiểm chi tiết trong Chrome của hồ sơ (xem trong Màn hình)", "Open the detailed check page in this profile's Chrome (watch it in Browsers)")}>
            {t("Trang kiểm chi tiết", "Detailed check page")}
          </Button>
          <Button variant="secondary" icon={<RefreshCw className="size-4" />} loading={loading} onClick={() => void check()}>
            {t("Kiểm lại", "Check again")}
          </Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            {t("Xong", "Done")}
          </Button>
        </>
      }
    >
      {loading && !report ? (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <RefreshCw className="size-4 animate-spin text-ink-3" aria-hidden />
            {t("Đang kiểm proxy và mở một tab nền trong Chrome của hồ sơ… (khoảng 5–10 giây)", "Checking the proxy and opening a background tab in this profile's Chrome… (about 5–10 seconds)")}
          </p>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-tile bg-canvas-deep/70" />
          ))}
        </div>
      ) : error && !report ? (
        <div className="flex items-start gap-3 rounded-tile bg-bad-soft px-4 py-3 text-sm text-bad-ink" role="alert">
          <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="leading-relaxed">{error}</p>
        </div>
      ) : report && overall ? (
        <div className="flex flex-col gap-3" aria-busy={loading}>
          <div className={cx("flex items-start gap-3 rounded-tile px-4 py-3", overall.tone)}>
            <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{t(overall.title, overall.en)}</p>
              <p className="text-[13px] leading-snug opacity-90">{t(report.summary)}</p>
            </div>
          </div>
          <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-tile border border-line bg-surface/70">
            {report.rows.map((r) => {
              const st = STATUS[r.status];
              const Icon = st.icon;
              return (
                <li key={r.key} className="flex items-start gap-3 px-4 py-3">
                  <Icon className={cx("mt-0.5 size-4 shrink-0", st.className)} aria-label={t(st.label, st.en)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <span className="text-[13px] font-medium text-ink-2">{t(r.label)}</span>
                      <span className="tabular text-sm font-semibold text-ink">{t(r.value)}</span>
                    </div>
                    {r.expected && r.status !== "ok" && <p className="mt-0.5 text-[12px] text-ink-3">{t("Hồ sơ cần:", "The profile needs:")} {t(r.expected)}</p>}
                    <p className={cx("mt-0.5 text-[12px] leading-snug", r.status === "fail" ? "text-bad-ink" : r.status === "warn" ? "text-warn-ink" : "text-ink-3")}>{t(r.note)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          {error && <p className="text-[12px] text-bad-ink">{t(error)}</p>}
          <p className="text-[12px] leading-snug text-ink-3">
            {t("Kiểm", "Checked")} {t(relativeTime(report.at, now))}{t(". Bài kiểm chạy trong một tab nền rồi đóng ngay, không đụng tab Flow. IP được che bớt số cuối. Đây là kiểm cấu hình của app, không phải công cụ chống phát hiện.", ". The check runs in a background tab that closes right away and never touches the Flow tab. The last part of the IP is hidden. This checks the app's settings; it is not an anti-detection tool.")}
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
