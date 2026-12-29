import { useStudioText } from "../../ui/Locale";
import { ChevronLeft, ChevronRight, Coins, Download, Eraser, ExternalLink, Film, FolderOpen, Loader2, MonitorUp, Star, Trash2, X } from "lucide-react";
import { LOGO_STATE_LABEL } from "../../domain/logo";
import { useEffect, useState } from "react";
import type { JobOutput, JobView } from "../../api";
import { errorMessage, toast, useApi, useSnapshot } from "../../context";
import { outputActions, specChips } from "../../domain/composer";
import { findUpscale, isActiveJob, STAGE_LABEL } from "../../domain/flow";
import { Avatar } from "../../ui/Avatar";
import { Button, cx, Dialog, IconButton, Overlay } from "../../ui/primitives";
import { ACTION_ICON, fmtDuration } from "../studio/OutputTile";
import { dayLabel, PromptText } from "../studio/TurnCard";
import { useOutputActions } from "../studio/useOutputActions";

export interface LightboxItem {
  job: JobView;
  output: JobOutput;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;

/** Big view of one output with its details and every follow-up (S06b). ←/→ move, Esc closes (AC-UI-02). */
export function Lightbox({ items, index, onIndex, onClose }: { items: readonly LightboxItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const t = useStudioText();
  const api = useApi();
  const snap = useSnapshot();
  const outputs = useOutputActions();
  const [missing, setMissing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const item = index >= 0 ? items[index] : undefined;
  const id = item?.output.id;
  useEffect(() => setMissing(null), [id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "VIDEO")) return;
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      if (e.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, index, items.length, onIndex]);

  if (!item || !snap) return null;
  const { job, output: o } = item;
  const profile = job.profileId ? snap.profiles.find((p) => p.id === job.profileId) : undefined;
  // Keyed by URL: a file fetched again from Flow gets a new URL and is shown again.
  const isMissing = missing === o.url;
  const actions = outputActions(o).filter((a) => !(a.id === "upscale" && findUpscale(snap.jobs, job.id, o.index)));
  const up = findUpscale(snap.jobs, job.id, o.index);
  const upDoneAt = up?.status === "done" ? items.findIndex((x) => x.job.id === up.id) : -1;
  const parent = job.parentOutputId ? items.findIndex((x) => x.output.id === job.parentOutputId) : -1;
  const dur = fmtDuration(o.durationMs);

  const run = async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key);
    try {
      await fn();
      if (ok) toast({ tone: "ok", title: t(ok) });
    } catch (e) {
      toast({ tone: "bad", title: t("Chưa làm được", "Couldn't complete this action"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Overlay open onClose={onClose} label={t(`Xem lớn: ${job.spec.prompt.slice(0, 80)}`, `View result: ${job.spec.prompt.slice(0, 80)}`)} className="w-full max-w-[1240px]">
      <div className="glass-strong grid h-[min(88vh,860px)] w-full overflow-hidden rounded-panel [grid-template-columns:minmax(0,1fr)_360px] max-[1000px]:[grid-template-columns:minmax(0,1fr)] max-[1000px]:[grid-template-rows:minmax(0,1fr)_auto]">
        <div className="relative flex min-h-0 items-center justify-center bg-ink">
          {isMissing ? (
            <div className="flex max-w-[360px] flex-col items-center gap-3 px-6 text-center text-on-ink">
              <Film className="size-8 opacity-70" aria-hidden />
              <p className="text-base font-semibold">{t("Tệp không còn trên máy", "File no longer on your computer")}</p>
              <p className="text-[13px] opacity-75">{o.inFlow ? t("Flow vẫn giữ bản này trong dự án của hồ sơ — tải lại không tạo mới, không tốn credit.", "Flow keeps this copy in the profile's project. Downloading again generates nothing new and costs no credits.") : t("App không còn biết mục này nằm ở đâu trong Flow.", "This item's location in Flow is no longer available.")}</p>
              {o.inFlow && (
                <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} loading={busy === "redl"} onClick={() => void run("redl", () => api.redownloadOutput(o.id), t("Đã xếp hàng tải lại từ Flow", "Queued for download from Flow"))}>
                  {t("Tải lại từ Flow", "Download again from Flow")}
                </Button>
              )}
            </div>
          ) : o.kind === "video" && !o.poster ? (
            <video key={o.url} src={o.url} controls autoPlay className="max-h-full max-w-full" onError={() => setMissing(o.url)} />
          ) : (
            <img key={o.url} src={o.poster ?? o.url} alt={job.spec.prompt} className="max-h-full max-w-full object-contain" onError={() => setMissing(o.url)} />
          )}
          {index > 0 && (
            <IconButton label={t("Kết quả trước (←)", "Previous result (←)")} variant="secondary" className="absolute left-4 top-1/2 -translate-y-1/2" onClick={() => onIndex(index - 1)}>
              <ChevronLeft className="size-5" />
            </IconButton>
          )}
          {index < items.length - 1 && (
            <IconButton label={t("Kết quả sau (→)", "Next result (→)")} variant="secondary" className="absolute right-4 top-1/2 -translate-y-1/2" onClick={() => onIndex(index + 1)}>
              <ChevronRight className="size-5" />
            </IconButton>
          )}
          {o.poster && o.kind === "video" && <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-3 py-1 text-[12px] text-on-ink">{t("Bản xem trước: ảnh tĩnh thay cho video mẫu", "Preview: a still image replaces the sample video")}</p>}
        </div>

        <aside className="scroll-area flex min-h-0 flex-col gap-4 p-5 max-[1000px]:max-h-[42vh]" aria-label={t("Chi tiết", "Details")}>
          <div className="flex items-start gap-2">
            <p className="tabular flex-1 text-[12px] text-ink-3">
              {dayLabel(job.finishedAt ?? job.createdAt, Date.now(), t)} · {index + 1}/{items.length}
            </p>
            <IconButton label={o.favorite ? t("Bỏ yêu thích", "Remove from favorites") : t("Yêu thích", "Favorites")} size="sm" variant="quiet" aria-pressed={!!o.favorite} onClick={() => void run("fav", () => api.setOutputFavorite(o.id, !o.favorite))}>
              <Star className={cx("size-4", o.favorite && "fill-warn text-warn")} />
            </IconButton>
            <IconButton label={t("Đóng (Esc)", "Close (Esc)")} size="sm" variant="quiet" onClick={onClose} data-autofocus>
              <X className="size-4" />
            </IconButton>
          </div>
          <PromptText prompt={job.spec.prompt} characters={snap.characters} className="text-[15px] font-medium leading-snug text-ink" />
          <div className="flex flex-wrap gap-1.5">
            {specChips(job.spec).map((c, i) => (
              <span key={`${t(c)}-${i}`} className="inline-flex h-7 items-center rounded-full bg-ink/5 px-2.5 text-[12px] font-medium text-ink-2">
                {t(c)}
              </span>
            ))}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-ink-3">{t("Hồ sơ", "Profile")}</dt>
            <dd className="flex min-w-0 items-center gap-2 text-ink">
              {profile ? (
                <>
                  <Avatar index={profile.avatar} size={20} />
                  <span className="truncate">{profile.name}</span>
                </>
              ) : (
                "—"
              )}
            </dd>
            <dt className="text-ink-3">{t("Tệp", "File")}</dt>
            <dd className="truncate font-mono text-[12px] text-ink-2" title={o.name}>
              {o.name}
            </dd>
            <dt className="text-ink-3">{t("Kích thước", "Dimensions")}</dt>
            <dd className="tabular text-ink-2">
              {[o.width && o.height ? `${o.width}×${o.height}` : null, dur, mb(o.bytes)].filter(Boolean).join(" · ")}
            </dd>
            {o.logo && (
              <>
                <dt className="text-ink-3">Logo</dt>
                <dd className="flex min-w-0 items-center gap-1.5 text-ink-2" title={o.logo.note ? t(o.logo.note) : undefined}>
                  {o.logo.state === "pending" && <Loader2 className="size-3.5 animate-spin text-brand" aria-hidden />}
                  <span className="truncate">{o.logo.note ? t(o.logo.note) : t(LOGO_STATE_LABEL[o.logo.state].vi, LOGO_STATE_LABEL[o.logo.state].en)}</span>
                </dd>
              </>
            )}
            <dt className="text-ink-3">Credit</dt>
            <dd className="tabular flex items-center gap-1 text-ink-2">
              <Coins className="size-3.5" aria-hidden />
              {job.charged ?? 0}
            </dd>
          </dl>
          {parent >= 0 && (
            <button type="button" onClick={() => onIndex(parent)} className="w-fit text-left text-[13px] font-medium text-brand hover:text-brand-ink">
              {t("← Xem video gốc", "← View original video")}
            </button>
          )}

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {up && isActiveJob(up.status) && (
              <span className="inline-flex items-center gap-2 rounded-full bg-ink/5 px-3 py-2 text-[13px] text-ink-2" role="status">
                <Loader2 className="size-4 animate-spin text-brand" aria-hidden />
                {t("Bản", "Output")} {up.spec.upscaleTo ?? "1080p"}: {up.status === "running" && up.stage ? t(STAGE_LABEL[up.stage]) : t("đang chờ hồ sơ", "waiting for a profile")}
              </span>
            )}
            {up?.status === "done" && upDoneAt >= 0 && (
              <Button variant="primary" icon={<MonitorUp className="size-4" aria-hidden />} onClick={() => onIndex(upDoneAt)}>
                {t("Xem bản", "View output")} {up.spec.upscaleTo ?? "1080p"}
              </Button>
            )}
            {up?.status === "failed" && (
              <Button variant="secondary" icon={<MonitorUp className="size-4" aria-hidden />} loading={busy === "up"} onClick={() => void run("up", () => api.upscaleOutput(job.id, o.index), t("Đã thử lại bản nâng chất lượng", "Upscale retried"))}>
                {t("Thử lại bản", "Retry output")} {up.spec.upscaleTo ?? "1080p"}
              </Button>
            )}
            {actions.map((a) => (
              <Button
                key={a.id}
                variant={a.id === "extend" || a.id === "edit" ? "primary" : "secondary"}
                className="justify-start"
                icon={ACTION_ICON[a.id]}
                loading={outputs.busy === `${a.id}:${o.id}`}
                onClick={() => {
                  void outputs.act(a.id, job, o).then(() => {
                    if (a.id === "extend" || a.id === "edit" || a.id === "useStart" || a.id === "useIngredient" || a.id === "openInFlow") onClose();
                  });
                }}
              >
                {t(a.label)}
              </Button>
            ))}
            {api.cleanOutputLogo && snap.env.logoEngine && !o.logo?.hasOriginal && o.logo?.state !== "pending" && (
              <Button variant="secondary" className="justify-start" icon={<Eraser className="size-4" aria-hidden />} loading={busy === "logo"} onClick={() => void run("logo", async () => { if (api.cleanOutputLogo) await api.cleanOutputLogo(o.id); }, t("Đang xoá logo — bản gốc được giữ lại", "Removing the logo — the original is kept"))}>
                {t("Xoá logo Gemini", "Remove Gemini logo")}
              </Button>
            )}
            {o.logo?.hasOriginal && api.revealOriginal && (
              <Button variant="ghost" className="justify-start" icon={<FolderOpen className="size-4" aria-hidden />} onClick={() => void run("orig", () => api.revealOriginal!(o.id))}>
                {t("Xem bản gốc có logo", "Show the original with logo")}
              </Button>
            )}
            {api.openOutput && (
              <Button variant="ghost" className="justify-start" icon={<ExternalLink className="size-4" aria-hidden />} onClick={() => void run("open", () => api.openOutput!(o.id))}>
                {t("Mở bằng ứng dụng khác", "Open with another app")}
              </Button>
            )}
            <Button variant="ghost" className="justify-start text-bad-ink hover:bg-bad-soft" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setDeleting(true)}>
              {t("Xoá khỏi máy", "Delete from computer")}
            </Button>
          </div>
        </aside>
      </div>

      <Dialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={t("Xoá kết quả này khỏi máy?", "Delete this result from your computer?")}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(false)} data-autofocus>
              {t("Giữ lại", "Keep")}
            </Button>
            <Button
              variant="danger"
              loading={busy === "del"}
              onClick={() =>
                void run("del", async () => {
                  await api.deleteOutputs([o.id]);
                  setDeleting(false);
                  if (items.length <= 1) onClose();
                  else onIndex(Math.min(index, items.length - 2));
                }, t("Đã xoá khỏi máy", "Deleted from your computer"))
              }
            >
              {t("Xoá khỏi máy", "Delete from computer")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{t("Tệp trên máy bị xoá và kết quả rời khỏi thư viện. Flow vẫn giữ bản của nó trong dự án của hồ sơ; app không xoá gì trong Flow.", "The local file is deleted and removed from your Library. Flow keeps its copy in the profile's project; nothing is deleted in Flow.")}</p>
      </Dialog>
    </Overlay>
  );
}
