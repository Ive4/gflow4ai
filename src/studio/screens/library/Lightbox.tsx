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

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toLocaleString("en-US", { maximumFractionDigits: 1 })} MB`;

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
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "VIDEO")) return;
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
      toast({ tone: "bad", title: t("操作失败", "Couldn't complete this action"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Overlay open onClose={onClose} label={t(`查看成品：${job.spec.prompt.slice(0, 80)}`, `View result: ${job.spec.prompt.slice(0, 80)}`)} className="w-full max-w-[1240px]">
      <div className="glass-strong grid h-[min(88vh,860px)] w-full overflow-hidden rounded-panel [grid-template-columns:minmax(0,1fr)_360px] max-[1000px]:[grid-template-columns:minmax(0,1fr)] max-[1000px]:[grid-template-rows:minmax(0,1fr)_auto]">
        <div className="relative flex min-h-0 items-center justify-center bg-ink">
          {isMissing ? (
            <div className="flex max-w-[360px] flex-col items-center gap-3 px-6 text-center text-on-ink">
              <Film className="size-8 opacity-70" aria-hidden />
              <p className="text-base font-semibold">{t("本机已无此文件", "File no longer on your computer")}</p>
              <p className="text-[13px] opacity-75">{o.inFlow ? t("Flow 仍在对应配置文件的项目中保留此副本 — 重新下载不会重新生成，也不消耗积分。", "Flow keeps this copy in the profile's project. Downloading again generates nothing new and costs no credits.") : t("已无法定位此文件在 Flow 中的位置。", "This item's location in Flow is no longer available.")}</p>
              {o.inFlow && (
                <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} loading={busy === "redl"} onClick={() => void run("redl", () => api.redownloadOutput(o.id), t("已加入从 Flow 重新下载队列", "Queued for download from Flow"))}>
                  {t("从 Flow 重新下载", "Download again from Flow")}
                </Button>
              )}
            </div>
          ) : o.kind === "video" && !o.poster ? (
            <video key={o.url} src={o.url} controls autoPlay className="max-h-full max-w-full" onError={() => setMissing(o.url)} />
          ) : (
            <img key={o.url} src={o.poster ?? o.url} alt={job.spec.prompt} className="max-h-full max-w-full object-contain" onError={() => setMissing(o.url)} />
          )}
          {index > 0 && (
            <IconButton label={t("上一个成品 (←)", "Previous result (←)")} variant="secondary" className="absolute left-4 top-1/2 -translate-y-1/2" onClick={() => onIndex(index - 1)}>
              <ChevronLeft className="size-5" />
            </IconButton>
          )}
          {index < items.length - 1 && (
            <IconButton label={t("下一个成品 (→)", "Next result (→)")} variant="secondary" className="absolute right-4 top-1/2 -translate-y-1/2" onClick={() => onIndex(index + 1)}>
              <ChevronRight className="size-5" />
            </IconButton>
          )}
          {o.poster && o.kind === "video" && <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-3 py-1 text-[12px] text-on-ink">{t("网页预览：使用静态图代替示例视频", "Preview: a still image replaces the sample video")}</p>}
        </div>

        <aside className="scroll-area flex min-h-0 flex-col gap-4 p-5 max-[1000px]:max-h-[42vh]" aria-label={t("详情", "Details")}>
          <div className="flex items-start gap-2">
            <p className="tabular flex-1 text-[12px] text-ink-3">
              {dayLabel(job.finishedAt ?? job.createdAt, Date.now(), t)} · {index + 1}/{items.length}
            </p>
            <IconButton label={o.favorite ? t("取消收藏", "Remove from favorites") : t("收藏", "Favorites")} size="sm" variant="quiet" aria-pressed={!!o.favorite} onClick={() => void run("fav", () => api.setOutputFavorite(o.id, !o.favorite))}>
              <Star className={cx("size-4", o.favorite && "fill-warn text-warn")} />
            </IconButton>
            <IconButton label={t("关闭 (Esc)", "Close (Esc)")} size="sm" variant="quiet" onClick={onClose} data-autofocus>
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
            <dt className="text-ink-3">{t("配置文件", "Profile")}</dt>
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
            <dt className="text-ink-3">{t("文件", "File")}</dt>
            <dd className="truncate font-mono text-[12px] text-ink-2" title={o.name}>
              {o.name}
            </dd>
            <dt className="text-ink-3">{t("尺寸", "Dimensions")}</dt>
            <dd className="tabular text-ink-2">
              {[o.width && o.height ? `${o.width}×${o.height}` : null, dur, mb(o.bytes)].filter(Boolean).join(" · ")}
            </dd>
            {o.logo && (
              <>
                <dt className="text-ink-3">{t("水印", "Logo")}</dt>
                <dd className="flex min-w-0 items-center gap-1.5 text-ink-2" title={o.logo.note ? t(o.logo.note) : undefined}>
                  {o.logo.state === "pending" && <Loader2 className="size-3.5 animate-spin text-brand" aria-hidden />}
                  <span className="truncate">{o.logo.note ? t(o.logo.note) : t(LOGO_STATE_LABEL[o.logo.state].zh, LOGO_STATE_LABEL[o.logo.state].en)}</span>
                </dd>
              </>
            )}
            <dt className="text-ink-3">{t("积分", "Credits")}</dt>
            <dd className="tabular flex items-center gap-1 text-ink-2">
              <Coins className="size-3.5" aria-hidden />
              {job.charged ?? 0}
            </dd>
          </dl>
          {parent >= 0 && (
            <button type="button" onClick={() => onIndex(parent)} className="w-fit text-left text-[13px] font-medium text-brand hover:text-brand-ink">
              {t("← 查看原视频", "← View original video")}
            </button>
          )}

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {up && isActiveJob(up.status) && (
              <span className="inline-flex items-center gap-2 rounded-full bg-ink/5 px-3 py-2 text-[13px] text-ink-2" role="status">
                <Loader2 className="size-4 animate-spin text-brand" aria-hidden />
                {t(`${up.spec.upscaleTo ?? "1080p"} 版本：`, `Output ${up.spec.upscaleTo ?? "1080p"}: `)}{up.status === "running" && up.stage ? t(STAGE_LABEL[up.stage]) : t("等待空闲配置文件", "waiting for a profile")}
              </span>
            )}
            {up?.status === "done" && upDoneAt >= 0 && (
              <Button variant="primary" icon={<MonitorUp className="size-4" aria-hidden />} onClick={() => onIndex(upDoneAt)}>
                {t(`查看 ${up.spec.upscaleTo ?? "1080p"} 版本`, `View ${up.spec.upscaleTo ?? "1080p"} output`)}
              </Button>
            )}
            {up?.status === "failed" && (
              <Button variant="secondary" icon={<MonitorUp className="size-4" aria-hidden />} loading={busy === "up"} onClick={() => void run("up", () => api.upscaleOutput(job.id, o.index), t("已重试高清放大", "Upscale retried"))}>
                {t(`重试 ${up.spec.upscaleTo ?? "1080p"} 版本`, `Retry ${up.spec.upscaleTo ?? "1080p"} output`)}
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
              <Button variant="secondary" className="justify-start" icon={<Eraser className="size-4" aria-hidden />} loading={busy === "logo"} onClick={() => void run("logo", async () => { if (api.cleanOutputLogo) await api.cleanOutputLogo(o.id); }, t("正在去除水印 — 原文件将被保留", "Removing the logo — the original is kept"))}>
                {t("去除 Gemini 水印", "Remove Gemini logo")}
              </Button>
            )}
            {o.logo?.hasOriginal && api.revealOriginal && (
              <Button variant="ghost" className="justify-start" icon={<FolderOpen className="size-4" aria-hidden />} onClick={() => void run("orig", () => api.revealOriginal!(o.id))}>
                {t("查看含水印原文件", "Show the original with logo")}
              </Button>
            )}
            {api.openOutput && (
              <Button variant="ghost" className="justify-start" icon={<ExternalLink className="size-4" aria-hidden />} onClick={() => void run("open", () => api.openOutput!(o.id))}>
                {t("用其他应用打开", "Open with another app")}
              </Button>
            )}
            <Button variant="ghost" className="justify-start text-bad-ink hover:bg-bad-soft" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setDeleting(true)}>
              {t("从本机删除", "Delete from computer")}
            </Button>
          </div>
        </aside>
      </div>

      <Dialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={t("从本机删除此成品？", "Delete this result from your computer?")}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(false)} data-autofocus>
              {t("保留", "Keep")}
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
                }, t("已从本机删除", "Deleted from your computer"))
              }
            >
              {t("从本机删除", "Delete from computer")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{t("本机文件将被删除并从素材库中移除。Flow 仍会在对应配置文件的项目中保留副本；应用不会删除 Flow 中的任何内容。", "The local file is deleted and removed from your Library. Flow keeps its copy in the profile's project; nothing is deleted in Flow.")}</p>
      </Dialog>
    </Overlay>
  );
}
