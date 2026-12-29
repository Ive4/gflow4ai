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
  j.origin === "api" ? `Từ API${j.ownerLabel ? ` · ${j.ownerLabel}` : ""}` : j.origin === "mcp" ? `Từ MCP${j.ownerLabel ? ` · ${j.ownerLabel}` : ""}` : j.origin === "sync" ? "Đồng bộ nhân vật" : j.origin === "batch" ? "Nhiều câu lệnh" : "Từ Studio";

/** Hàng chờ (S04): every job with its live stage, why it waits, and what can be done about it. */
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

  const retry = (j: JobView) => (j.uncertain || j.paidRetry ? setConfirm(j) : void run(`r-${j.id}`, () => api.retryJob(j.id), j.resumable ? t("Sẽ chỉ tải lại kết quả, không tạo mới", "Only downloads results again; nothing new is generated") : t("Đã đưa lại vào hàng chờ", "Added back to the Queue")));

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-8 pb-12 pt-10 max-[1100px]:px-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("Hàng chờ", "Queue")}</h1>
          <p className="tabular mt-1 text-sm text-ink-2">
            {counts.running} {t("đang chạy ·", "running ·")} {counts.queued} {t("đang chờ · hôm nay đã dùng", "waiting · used today")} {t(`${counts.today.toLocaleString("vi-VN")} credit`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {finished.length > 0 && (
            <Button variant="ghost" icon={<Trash2 className="size-4" aria-hidden />} loading={busy === "clear"} onClick={() => setClearing(true)}>
              {t("Dọn việc đã xong", "Clear finished jobs")}
            </Button>
          )}
          <Button
            variant={snap.queue.paused ? "primary" : "secondary"}
            icon={snap.queue.paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
            loading={busy === "pause"}
            onClick={() => void run("pause", () => api.setQueuePaused(!snap.queue.paused))}
          >
            {snap.queue.paused ? t("Chạy tiếp hàng chờ", "Resume Queue") : t("Tạm dừng hàng chờ", "Pause Queue")}
          </Button>
        </div>
      </header>

      {snap.queue.paused && (
        <p className="glass-card rounded-tile px-4 py-3 text-[13px] text-warn-ink" role="status">
          {t("Hàng chờ đang tạm dừng: việc đang chạy làm nốt, việc mới chờ tới khi anh bấm Chạy tiếp.", "The Queue is paused: running jobs will finish. New jobs wait until you select Resume.")}
        </p>
      )}

      <div className="grid items-start gap-6 [grid-template-columns:minmax(0,1fr)_320px] max-[1180px]:[grid-template-columns:minmax(0,1fr)]">
        <section className="glass-card flex min-w-0 flex-col gap-3 rounded-panel p-4" aria-label={t("Danh sách việc", "Jobs")}>
          <Segmented<Filter>
            label={t("Lọc việc", "Filter jobs")}
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("Tất cả", "All"), count: jobs.length },
              { value: "running", label: t("Đang chạy", "Running"), count: counts.running },
              { value: "queued", label: t("Chờ", "Waiting"), count: counts.queued },
              { value: "problem", label: t("Lỗi / huỷ", "Failed / cancelled"), count: counts.problem },
              { value: "done", label: t("Xong", "Done"), count: counts.done },
            ]}
          />
          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <span className="spark-fill flex size-14 items-center justify-center rounded-full text-on-ink" aria-hidden>
                <Clapperboard className="size-6" />
              </span>
              <p className="text-base font-semibold text-ink">{jobs.length ? t("Không có việc nào ở mục này", "No jobs in this view") : t("Hàng chờ trống", "Your Queue is empty")}</p>
              <p className="max-w-[420px] text-[13px] text-ink-2">{t("Việc gửi từ Studio, API hay đồng bộ nhân vật xếp ở đây; hồ sơ rảnh nhận việc kế tiếp.", "Jobs from Studio, the API, and character sync appear here. Available profiles pick up the next job.")}</p>
              {!jobs.length && (
                <Button variant="primary" icon={<Sparkles className="size-4" aria-hidden />} onClick={() => nav.go("studio")}>
                  {t("Tạo ở Studio", "Create in Studio")}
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

        <aside className="glass-card flex flex-col gap-2 rounded-panel p-4 min-[1181px]:sticky min-[1181px]:top-6" aria-label={t("Tải từng hồ sơ", "Profile workload")}>
          <h2 className="px-1 text-base font-semibold tracking-tight text-ink">{t("Hồ sơ", "Profile")}</h2>
          {snap.profiles.length === 0 && <p className="px-1 text-[13px] text-ink-2">{t("Chưa có hồ sơ.", "No profiles yet.")}</p>}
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
                      {active ? `${active.stage ? t(STAGE_LABEL[active.stage]) : t("Đang chạy", "Running")}${active.startedAt ? ` · ${formatElapsed(now - active.startedAt)}` : ""}` : t(hold ?? (ready.ok ? t("Rảnh", "Available") : ready.label))}
                    </span>
                  </span>
                  <span className="tabular text-[12px] text-ink-2" title={t("Số dư Flow báo gần nhất (còn hạn 6 giờ)", "Latest balance reported by Flow (valid for 6 hours)")}>
                    {credits != null ? t(`${credits.toLocaleString("vi-VN")} credit`) : t("? credit", "? credits")}
                  </span>
                  {hold && !active && !(p.chrome.state === "running" && p.chrome.mode === "plain") && (
                    // Own line under the name so a held profile's name and reason stay readable in the narrow panel.
                    <span className="basis-full pl-12">
                      <Button size="sm" variant="secondary" loading={busy === `rel-${p.id}`} onClick={() => void run(`rel-${p.id}`, () => api.releaseHold(p.id), t(`${p.name} nhận việc lại`, `${p.name} resumed`))}>
                        {t("Cho chạy tiếp", "Resume")}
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
        title={t("Dọn việc đã xong?", "Clear finished jobs?")}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setClearing(false)} data-autofocus>
              {t("Thôi", "Cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setClearing(false);
                void run("clear", () => api.removeJobs(finished), t(`Đã bỏ ${finished.length} việc khỏi danh sách (tệp vẫn còn)`, `Removed ${finished.length} jobs from the list (files kept)`));
              }}
            >
              {t(`Dọn ${finished.length} việc`, `Clear ${finished.length} jobs`)}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">
          {t(
            "Các việc đã xong, lỗi và đã huỷ sẽ rời Hàng chờ, và kết quả của chúng không còn hiện trong Thư viện và Studio. Tệp ảnh/video vẫn nằm trong thư mục kết quả trên máy; app không xoá gì trong Flow.",
            "Finished, failed and cancelled jobs leave the Queue, and their results no longer show in the Library or Studio. The image/video files stay in the results folder on this PC; nothing is deleted in Flow.",
          )}
        </p>
      </Dialog>

      <Dialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={t("Tạo lại việc này?", "Generate this job again?")}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} data-autofocus>
              {t("Thôi", "Cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const j = confirm;
                setConfirm(null);
                if (j) void run(`r-${j.id}`, () => api.retryJob(j.id, { force: true }), t("Đã đưa lại vào hàng chờ", "Added back to the Queue"));
              }}
            >
              {t("Tạo lại", "Generate again")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{confirm?.paidRetry
            ? `${t("Flow đã tạo xong việc này và mọi kết quả đã lưu trong Thư viện. Tạo lại là một lần tạo mới, có thể tốn thêm", "Flow already finished this job and every result is saved in the Library. Generating again is a new generation and may cost another")} ${confirm.estimate} ${t("credit.", "credits.")}`
            : <>{t("Lần trước app đã bấm tạo nhưng không nhận được trả lời của Flow. Có thể tốn thêm", "The previous request was sent, but Flow didn't respond. Generating again may cost another")} {confirm?.estimate ?? 0} {t("credit nếu Flow đã tạo rồi — anh mở Flow xem trước khi tạo lại.", "credits if Flow already generated it — check Flow before generating again.")}</>}</p>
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
    if (j.status === "running") return { cls: "bg-live-soft text-brand-ink", icon: <Loader2 className="size-3.5 animate-spin" aria-hidden />, label: `${j.stage ? t(STAGE_LABEL[j.stage]) : t("Đang chạy", "Running")}${j.note ? ` · ${t(j.note)}` : ""}`, time: j.startedAt ? formatElapsed(now - j.startedAt) : null };
    if (j.status === "queued") return { cls: "bg-idle-soft text-ink-2", icon: <Clock className="size-3.5" aria-hidden />, label: (j.note ?? waiting) != null ? t((j.note ?? waiting) as string) : (j.pinned && profile ? t(`Chờ hồ sơ ${profile.name}${hold ? ` (${hold})` : ""}`, `Waiting for profile ${profile.name}${hold ? ` (${hold})` : ""}`) : t("Chờ hồ sơ rảnh", "Waiting for an available profile")), time: null };
    if (j.status === "done") return { cls: "bg-ok-soft text-ok-ink", icon: <CheckCircle2 className="size-3.5" aria-hidden />, label: j.note != null ? t(j.note) : (sync ? t("Đã dựng nhân vật", "Character created") : t(`Xong · ${j.outputs.length} kết quả`, `Done · ${j.outputs.length} results`)), time: null };
    if (j.uncertain) return { cls: "bg-warn-soft text-warn-ink", icon: <AlertTriangle className="size-3.5" aria-hidden />, label: t("Không chắc đã gửi — không tự gửi lại", "Submission uncertain — won't resend automatically"), time: null };
    if (j.status === "cancelled") return { cls: "bg-ink/5 text-ink-2", icon: <Ban className="size-3.5" aria-hidden />, label: j.error != null ? t(j.error) : t("Đã huỷ", "Cancelled"), time: null };
    return { cls: "bg-bad-soft text-bad-ink", icon: <AlertTriangle className="size-3.5" aria-hidden />, label: j.error != null ? t(j.error) : t("Lỗi", "Error"), time: null };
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
              <span>{t("Nhóm", "Group")} {j.pool.length} {t("hồ sơ", "profiles")}</span>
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
          <span className="tabular inline-flex items-center gap-1 text-[12px] text-ink-3" title={j.charged != null ? t("Credit Flow đã trừ", "Credits charged by Flow") : t("Credit ước tính", "Estimated credits")}>
            <Coins className="size-3.5" aria-hidden />
            {credit != null ? credit : `~${j.estimate}`} credit
          </span>
          <span className="flex-1" />
          {canRetryJob(j.status) && (
            <Button size="sm" variant="secondary" icon={j.resumable ? <Download className="size-3.5" aria-hidden /> : <RotateCcw className="size-3.5" aria-hidden />} loading={busy === `r-${j.id}`} onClick={onRetry}>
              {j.resumable ? t("Tải lại kết quả", "Download results again") : j.uncertain || j.paidRetry ? t("Tạo lại…", "Generate again…") : t("Thử lại", "Retry")}
            </Button>
          )}
          {canCancelJob(j.status) && (
            <Button size="sm" variant="ghost" icon={<X className="size-3.5" aria-hidden />} loading={busy === `c-${j.id}`} onClick={onCancel}>
              {t("Huỷ", "Cancel")}
            </Button>
          )}
          {canRemoveJob(j.status) && (
            <Menu
              label={t("Thao tác khác", "More actions")}
              items={[{ label: t("Bỏ khỏi danh sách", "Remove from list"), icon: <Trash2 className="size-3.5" />, danger: true, hint: t("Tệp trong thư viện vẫn còn", "Files stay in the Library"), onSelect: onRemove }]}
              trigger={(p) => (
                <button type="button" {...p} aria-label={t("Thao tác khác", "More actions")} title={t("Thao tác khác", "More actions")} className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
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
