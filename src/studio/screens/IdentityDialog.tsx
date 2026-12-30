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
  ok: { icon: CheckCircle2, className: "text-ok-ink", label: "一致", en: "Match" },
  warn: { icon: AlertTriangle, className: "text-warn-ink", label: "需查看", en: "Review" },
  fail: { icon: XCircle, className: "text-bad-ink", label: "不一致", en: "Mismatch" },
  info: { icon: Info, className: "text-ink-3", label: "信息", en: "Info" },
};

const OVERALL: Record<IdentityReport["overall"], { tone: string; title: string; en: string }> = {
  ok: { tone: "bg-ok-soft text-ok-ink", title: "身份信息与配置文件一致", en: "Identity matches the profile" },
  warn: { tone: "bg-warn-soft text-warn-ink", title: "基本一致 — 有项目需查看", en: "Nearly matches — some items need a look" },
  fail: { tone: "bg-bad-soft text-bad-ink", title: "存在不一致项", en: "Some items don't match" },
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
      title={t("检查身份信息", "Check identity")}
      description={t(`网站从“${p.name}”的 Chrome 看到的信息，与该配置文件的代理、时间和语言配置对比。`, `What websites see from “${p.name}”'s Chrome, compared with the profile's proxy, time and language.`)}
      width={600}
      footer={
        <>
          <Button variant="ghost" icon={<ExternalLink className="size-4" />} loading={opening} disabled={loading} onClick={() => void openDetails()} title={t("在此配置文件的 Chrome 中打开详细检测页面（可在浏览器页面查看）", "Open the detailed check page in this profile's Chrome (watch it in Browsers)")}>
            {t("详细检测页", "Detailed check page")}
          </Button>
          <Button variant="secondary" icon={<RefreshCw className="size-4" />} loading={loading} onClick={() => void check()}>
            {t("重新检查", "Check again")}
          </Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            {t("完成", "Done")}
          </Button>
        </>
      }
    >
      {loading && !report ? (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <RefreshCw className="size-4 animate-spin text-ink-3" aria-hidden />
            {t("正在检查代理并在此配置文件的 Chrome 中打开后台标签页…（约 5–10 秒）", "Checking the proxy and opening a background tab in this profile's Chrome… (about 5–10 seconds)")}
          </p>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-tile bg-canvas-deep/70" />
          ))}
        </div>
      ) : error && !report ? (
        <div className="flex items-start gap-3 rounded-tile bg-bad-soft px-4 py-3 text-sm text-bad-ink" role="alert">
          <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="leading-relaxed">{t(error)}</p>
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
                    {r.expected && r.status !== "ok" && <p className="mt-0.5 text-[12px] text-ink-3">{t("配置文件期望：", "The profile needs:")} {t(r.expected)}</p>}
                    <p className={cx("mt-0.5 text-[12px] leading-snug", r.status === "fail" ? "text-bad-ink" : r.status === "warn" ? "text-warn-ink" : "text-ink-3")}>{t(r.note)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          {error && <p className="text-[12px] text-bad-ink">{t(error)}</p>}
          <p className="text-[12px] leading-snug text-ink-3">
            {t("检查时间：", "Checked ")} {t(relativeTime(report.at, now))}{t("。检测在后台标签页运行后立即关闭，不影响 Flow 标签页。IP 末尾已隐藏。此检查仅核对应用配置，并非反检测工具。", ". The check runs in a background tab that closes right away and never touches the Flow tab. The last part of the IP is hidden. This checks the app's settings; it is not an anti-detection tool.")}
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
