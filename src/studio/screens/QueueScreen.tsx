import { useStudioText } from "../ui/Locale";
import { AlertTriangle, Ban, CheckCircle2, ChevronRight, Clapperboard, Clock, Coins, Download, ImageIcon, Loader2, MoreHorizontal, Pause, Play, RotateCcw, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { JobView, Profile, Snapshot } from "../api";
import { useAction, useApi, useNow } from "../context";
import { formatElapsed, readyForJobs, specChips } from "../domain/composer";
import { canCancelJob, canRemoveJob, canRetryJob, isActiveJob, kindOf, localDayStart, STAGE_LABEL, usableCredits } from "../domain/flow";
import { relativeTime } from "../domain/format";
import { useNav } from "../nav";
import { Avatar } from "../ui/Avatar";
import { Button, cx, Dialog, Menu, Segmented } from "../ui/primitives";

type Filter = "all" | "running" | "queued" | "problem" | "done";

const originLabel = (j: JobView) =>
  j.origin === "api" ? `来自 API${j.ownerLabel ? ` · ${j.ownerLabel}` : ""}` : j.origin === "mcp" ? `来自 MCP${j.ownerLabel ? ` · ${j.ownerLabel}` : ""}` : j.origin === "sync" ? "同步角色" : j.origin === "batch" ? "多条提示词" : "来自工作室";

/** 队列 (S04): every job with its live stage, why it waits, and what can be done about it. */
export function QueueScreen({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const nav = useNav();
  const { busy, run } = useAction();
  const now = useNow(1000);
  const [filter, setFilter] = useState<Filter>("all");
  const [confirm, setConfirm] = useState<JobView | null>(null);
  const [clearing, setClearing] = useState(false);
  const profiles = useMemo(() => new Map(snap.profiles.map((p) => [p.id, p])), [snap.profiles]);
  const jobs = snap.jobs;

  const counts = useMemo(() => {
    const c = { running: 0, queued: 0, done: 0, problem: 0, today: 0 };
    const start = localDayStart(now);
    for (const j of jobs) {
      if (j.status === "running") c.running++;
      else if (j.status === "queued") c.queued++;
      else if (j.status === "done") c.done++;
      else c.problem++;
      if (j.submittedAt && j.submittedAt >= start) c.today += j.charged ?? 0;
    }
    return c;
  }, [jobs, now]);
  const rank = (j: JobView) => (j.status === "running" ? 0 : j.status === "queued" ? 1 : j.status === "failed" ? 2 : 3);
  const shown = jobs
    .filter((j) => (filter === "all" ? true : filter === "problem" ? j.status === "failed" || j.status === "cancelled" : j.status === filter))
    .sort((a, b) => rank(a) - rank(b) || (rank(a) <= 1 ? a.createdAt - b.createdAt : (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt)));
  const finished = jobs.filter((j) => !isActiveJob(j.status)).map((j) => j.id);
  const holds = snap.queue.holds;

  const retry = (j: JobView) => (j.uncertain || j.paidRetry ? setConfirm(j) : void run(`r-${j.id}`, () => api.retryJob(j.id), j.resumable ? t("仅重新下载成品，不会重新生成", "Only downloads results again; nothing new is generated") : t("已重新加入队列", "Added back to the Queue")));

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-8 pb-12 pt-10 max-[1100px]:px-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("队列", "Queue")}</h1>
          <p className="tabular mt-1 text-sm text-ink-2">
            {t(`${counts.running} 个运行中 · ${counts.queued} 个等待中 · 今日已用 ${counts.today.toLocaleString("en-US")} 积分`, `${counts.running} running · ${counts.queued} waiting · used today ${counts.today.toLocaleString("en-US")} ${counts.today === 1 ? "credit" : "credits"}`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {finished.length > 0 && (
            <Button variant="ghost" icon={<Trash2 className="size-4" aria-hidden />} loading={busy === "clear"} onClick={() => setClearing(true)}>
              {t("清理已完成任务", "Clear finished jobs")}
            </Button>
          )}
          <Button
            variant={snap.queue.paused ? "primary" : "secondary"}
            icon={snap.queue.paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
            loading={busy === "pause"}
            onClick={() => void run("pause", () => api.setQueuePaused(!snap.queue.paused))}
          >
            {snap.queue.paused ? t("继续队列", "Resume Queue") : t("暂停队列", "Pause Queue")}
          </Button>
        </div>
      </header>

      {snap.queue.paused && (
        <p className="glass-card rounded-tile px-4 py-3 text-[13px] text-warn-ink" role="status">
          {t("队列已暂停：正在运行的任务会继续完成，新任务会等待直到你点击“继续队列”。", "The Queue is paused: running jobs will finish. New jobs wait until you select Resume.")}
        </p>
      )}

      <div className="grid items-start gap-6 [grid-template-columns:minmax(0,1fr)_320px] max-[1180px]:[grid-template-columns:minmax(0,1fr)]">
        <section className="glass-card flex min-w-0 flex-col gap-3 rounded-panel p-4" aria-label={t("任务列表", "Jobs")}>
          <Segmented<Filter>
            label={t("筛选任务", "Filter jobs")}
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("全部", "All"), count: jobs.length },
              { value: "running", label: t("运行中", "Running"), count: counts.running },
              { value: "queued", label: t("等待中", "Waiting"), count: counts.queued },
              { value: "problem", label: t("失败 / 已取消", "Failed / cancelled"), count: counts.problem },
              { value: "done", label: t("已完成", "Done"), count: counts.done },
            ]}
          />
          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="spark-fill flex size-14 items-center justify-center rounded-full text-on-ink" aria-hidden>
                <Clapperboard className="size-6" />
              </span>
              <p className="text-base font-semibold text-ink">{jobs.length ? t("此分类下暂无任务", "No jobs in this view") : t("队列为空", "Your Queue is empty")}</p>
              <p className="max-w-[420px] text-[13px] text-ink-2">{t("来自工作室、API 或角色同步的任务会排在这里，空闲的配置文件会自动接取下一个任务。", "Jobs from Studio, the API, and character sync appear here. Available profiles pick up the next job.")}</p>
              {!jobs.length && (
                <Button variant="primary" icon={<Sparkles className="size-4" aria-hidden />} onClick={() => nav.go("studio")}>
                  {t("前往工作室生成", "Create in Studio")}
                </Button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {shown.map((j) => (
                <li key={j.id}>
                  <JobRow job={j} profile={j.profileId ? profiles.get(j.profileId) : undefined} now={now} waiting={snap.queue.waiting?.[j.id]} hold={j.profileId ? holds[j.profileId] : undefined} busy={busy} onCancel={() => void run(`c-${j.id}`, () => api.cancelJob(j.id))} onRetry={() => retry(j)} onRemove={() => void run(`d-${j.id}`, () => api.removeJobs([j.id]))} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="glass-card flex flex-col gap-2 rounded-panel p-4 min-[1181px]:sticky min-[1181px]:top-6" aria-label={t("各配置文件负载", "Profile workload")}>
          <h2 className="px-1 text-base font-semibold tracking-tight text-ink">{t("配置文件", "Profile")}</h2>
          {snap.profiles.length === 0 && <p className="px-1 text-[13px] text-ink-2">{t("暂无配置文件。", "No profiles yet.")}</p>}
          <ul className="flex flex-col gap-1">
            {snap.profiles.map((p) => {
              const activeId = snap.queue.active[p.id];
              const active = activeId ? jobs.find((j) => j.id === activeId) : undefined;
              const hold = holds[p.id];
              const ready = readyForJobs(p);
              const credits = usableCredits(p.flow, now);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-tile px-2 py-2 hover:bg-surface/70">
                  <Avatar index={p.avatar} size={36} tone={active ? "live" : hold ? "warn" : null} pulse={!!active} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                    <span className={cx("text-[12px]", hold && !active ? "line-clamp-2" : "block truncate", (hold || !ready.ok) && !active ? "text-warn-ink" : active ? "text-brand-ink" : "text-ink-3")} title={hold && !active ? t(hold) : undefined}>
                      {active ? `${active.stage ? t(STAGE_LABEL[active.stage]) : t("运行中", "Running")}${active.startedAt ? ` · ${formatElapsed(now - active.startedAt)}` : ""}` : hold ? t(hold) : ready.ok ? t("空闲", "Available") : t(ready.label)}
                    </span>
                  </span>
                  <span className="tabular text-[12px] text-ink-2" title={t("Flow 最近上报的余额（6 小时内有效）", "Latest balance reported by Flow (valid for 6 hours)")}>
                    {credits != null ? t(`${credits.toLocaleString("en-US")} 积分`, `${credits.toLocaleString("en-US")} ${credits === 1 ? "credit" : "credits"}`) : t("? 积分", "? credits")}
                  </span>
                  {hold && !active && !(p.chrome.state === "running" && p.chrome.mode === "plain") && (
                    // Own line under the name so a held profile's name and reason stay readable in the narrow panel.
                    <span className="basis-full pl-12">
                      <Button size="sm" variant="secondary" loading={busy === `rel-${p.id}`} onClick={() => void run(`rel-${p.id}`, () => api.releaseHold(p.id), t(`${p.name} 已恢复接取任务`, `${p.name} resumed`))}>
                        {t("恢复运行", "Resume")}
                      </Button>
                    </span>
                  )}
                  {!hold && !active && <ChevronRight className="size-4 text-ink-3" aria-hidden />}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      <Dialog
        open={clearing}
        onClose={() => setClearing(false)}
        title={t("清理已完成任务？", "Clear finished jobs?")}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setClearing(false)} data-autofocus>
              {t("取消", "Cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setClearing(false);
                void run("clear", () => api.removeJobs(finished), t(`已从列表移除 ${finished.length} 个任务（文件已保留）`, `Removed ${finished.length} jobs from the list (files kept)`));
              }}
            >
              {t(`清理 ${finished.length} 个任务`, `Clear ${finished.length} jobs`)}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">
          {t(
            "已完成、失败和已取消的任务将从队列中移除，其成品也将不再显示在素材库与工作室中。图片/视频文件仍保留在本机的输出文件夹中；应用不会删除 Flow 中的任何内容。",
            "Finished, failed and cancelled jobs leave the Queue, and their results no longer show in the Library or Studio. The image/video files stay in the results folder on this PC; nothing is deleted in Flow.",
          )}
        </p>
      </Dialog>

      <Dialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={t("重新生成此任务？", "Generate this job again?")}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} data-autofocus>
              {t("取消", "Cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const j = confirm;
                setConfirm(null);
                if (j) void run(`r-${j.id}`, () => api.retryJob(j.id, { force: true }), t("已重新加入队列", "Added back to the Queue"));
              }}
            >
              {t("重新生成", "Generate again")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{confirm?.paidRetry
            ? t(`Flow 已完成此任务，所有成品均已保存在素材库中。重新生成是一次新的生成任务，可能额外消耗 ${confirm.estimate} 积分。`, `Flow already finished this job and every result is saved in the Library. Generating again is a new generation and may cost another ${confirm.estimate} credits.`)
            : t(`上次已提交生成请求，但未收到 Flow 的回复。如果 Flow 已经生成，重新生成可能额外消耗 ${confirm?.estimate ?? 0} 积分 — 请先在 Flow 中查看后再决定。`, `The previous request was sent, but Flow didn't respond. Generating again may cost another ${confirm?.estimate ?? 0} credits if Flow already generated it — check Flow before generating again.`)}</p>
      </Dialog>
    </div>
  );
}

function JobRow({
  job: j,
  profile,
  now,
  waiting,
  hold,
  busy,
  onCancel,
  onRetry,
  onRemove,
}: {
  job: JobView;
  profile: Profile | undefined;
  now: number;
  waiting: string | undefined;
  hold: string | undefined;
  busy: string | null;
  onCancel: () => void;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const t = useStudioText();
  const first = j.outputs[0];
  const sync = j.spec.mode === "character_sync";
  const credit = j.charged ?? j.price;
  const status = (() => {
    if (j.status === "running") return { cls: "bg-live-soft text-brand-ink", icon: <Loader2 className="size-3.5 animate-spin" aria-hidden />, label: `${j.stage ? t(STAGE_LABEL[j.stage]) : t("运行中", "Running")}${j.note ? ` · ${t(j.note)}` : ""}`, time: j.startedAt ? formatElapsed(now - j.startedAt) : null };
    if (j.status === "queued") return { cls: "bg-idle-soft text-ink-2", icon: <Clock className="size-3.5" aria-hidden />, label: (j.note ?? waiting) != null ? t((j.note ?? waiting) as string) : (j.pinned && profile ? t(`等待配置文件 ${profile.name}${hold ? `（${t(hold)}）` : ""}`, `Waiting for profile ${profile.name}${hold ? ` (${t(hold)})` : ""}`) : t("等待空闲配置文件", "Waiting for an available profile")), time: null };
    if (j.status === "done") return { cls: "bg-ok-soft text-ok-ink", icon: <CheckCircle2 className="size-3.5" aria-hidden />, label: j.note != null ? t(j.note) : (sync ? t("角色已创建", "Character created") : t(`完成 · ${j.outputs.length} 个成品`, `Done · ${j.outputs.length} results`)), time: null };
    if (j.uncertain) return { cls: "bg-warn-soft text-warn-ink", icon: <AlertTriangle className="size-3.5" aria-hidden />, label: t("无法确认是否已提交 — 不会自动重发", "Submission uncertain — won't resend automatically"), time: null };
    if (j.status === "cancelled") return { cls: "bg-ink/5 text-ink-2", icon: <Ban className="size-3.5" aria-hidden />, label: j.error != null ? t(j.error) : t("已取消", "Cancelled"), time: null };
    return { cls: "bg-bad-soft text-bad-ink", icon: <AlertTriangle className="size-3.5" aria-hidden />, label: j.error != null ? t(j.error) : t("错误", "Error"), time: null };
  })();
  return (
    <div className="flex items-center gap-4 py-3 max-[860px]:flex-col max-[860px]:items-stretch">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative h-[68px] w-[104px] shrink-0 overflow-hidden rounded-[12px] bg-canvas-deep">
          {first ? (
            <img src={first.poster ?? (first.kind === "image" ? first.url : undefined)} alt="" className="size-full object-cover" loading="lazy" />
          ) : (
            <span className={cx("flex size-full items-center justify-center", j.status === "running" && "shimmer-bg")} aria-hidden>
              {sync ? <UserRound className="size-5 text-ink-3" /> : kindOf(j.spec.mode) === "image" ? <ImageIcon className="size-5 text-ink-3" /> : <Clapperboard className="size-5 text-ink-3" />}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink" title={j.spec.prompt}>
            {j.spec.prompt}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {!sync &&
              specChips(j.spec)
                .slice(0, 4)
                .map((c, i) => (
                  <span key={`${t(c)}-${i}`} className={cx("inline-flex h-6 items-center rounded-full px-2 text-[11px] font-medium", i === 0 ? "bg-brand-soft text-brand-ink" : i === 1 ? "bg-spark-2/12 text-ink" : "bg-ink/5 text-ink-2")}>
                    {t(c)}
                  </span>
                ))}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-2">
            {profile ? (
              <span className="inline-flex items-center gap-1.5">
                <Avatar index={profile.avatar} size={18} />
                {profile.name}
              </span>
            ) : (
              <span>{t(`配置文件组（${j.pool.length} 个）`, `Group ${j.pool.length} profiles`)}</span>
            )}
            <span className="rounded-full border border-line px-2 py-0.5 text-[11px]">{t(originLabel(j))}</span>
            <span className="text-ink-3">{t(relativeTime(j.finishedAt ?? j.createdAt, now))}</span>
          </div>
        </div>
      </div>
      <div className="flex w-[360px] shrink-0 flex-col items-start gap-2 max-[860px]:w-auto">
        <span className={cx("inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium", status.cls)} role="status">
          {status.icon}
          <span className="truncate">{t(status.label)}</span>
          {status.time && <span className="tabular shrink-0">· {status.time}</span>}
        </span>
        <div className="flex w-full items-center gap-2">
          <span className="tabular inline-flex items-center gap-1 text-[12px] text-ink-3" title={j.charged != null ? t("Flow 实际扣除积分", "Credits charged by Flow") : t("预估积分", "Estimated credits")}>
            <Coins className="size-3.5" aria-hidden />
            {credit != null ? credit : `~${j.estimate}`} {t("积分", "credits")}
          </span>
          <span className="flex-1" />
          {canRetryJob(j.status) && (
            <Button size="sm" variant="secondary" icon={j.resumable ? <Download className="size-3.5" aria-hidden /> : <RotateCcw className="size-3.5" aria-hidden />} loading={busy === `r-${j.id}`} onClick={onRetry}>
              {j.resumable ? t("重新下载成品", "Download results again") : j.uncertain || j.paidRetry ? t("重新生成…", "Generate again…") : t("重试", "Retry")}
            </Button>
          )}
          {canCancelJob(j.status) && (
            <Button size="sm" variant="ghost" icon={<X className="size-3.5" aria-hidden />} loading={busy === `c-${j.id}`} onClick={onCancel}>
              {t("取消", "Cancel")}
            </Button>
          )}
          {canRemoveJob(j.status) && (
            <Menu
              label={t("更多操作", "More actions")}
              items={[{ label: t("从列表移除", "Remove from list"), icon: <Trash2 className="size-3.5" />, danger: true, hint: t("素材库中的文件会被保留", "Files stay in the Library"), onSelect: onRemove }]}
              trigger={(p) => (
                <button type="button" {...p} aria-label={t("更多操作", "More actions")} title={t("更多操作", "More actions")} className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
                  <MoreHorizontal className="size-4" aria-hidden />
                </button>
              )}
            />
          )}
        </div>
      </div>
    </div>
  );
}
