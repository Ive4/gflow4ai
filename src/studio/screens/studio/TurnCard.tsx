import { useStudioText, type StudioText } from "../../ui/Locale";
import { AlertTriangle, Ban, CheckCircle2, Clock, Coins, Loader2, MoreHorizontal, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { CharacterView, JobView, Profile } from "../../api";
import { useAction, useApi } from "../../context";
import { promptSegments } from "../../domain/character";
import { specChips, turnStatus, type Turn, type TurnTone } from "../../domain/composer";
import { canCancelJob, canRemoveJob, canRetryJob, STAGE_LABEL } from "../../domain/flow";

const credits = (n: number) => n.toLocaleString("vi-VN");
import { clockTime } from "../../domain/format";
import { Avatar } from "../../ui/Avatar";
import { Button, cx, Dialog, Menu } from "../../ui/primitives";
import { aspectClass, OutputTile } from "./OutputTile";
import type { useOutputActions } from "./useOutputActions";

const TONE_PILL: Record<TurnTone, string> = {
  ok: "bg-ok-soft text-ok-ink",
  live: "bg-live-soft text-brand-ink",
  idle: "bg-idle-soft text-ink-2",
  warn: "bg-warn-soft text-warn-ink",
  bad: "bg-bad-soft text-bad-ink",
};

export function dayLabel(ts: number, now: number, t?: StudioText): string {
  const d = new Date(ts);
  const today = new Date(now);
  const yesterday = new Date(now - 86_400_000);
  const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const day = same(d, today) ? "Hôm nay" : same(d, yesterday) ? "Hôm qua" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  return `${t ? t(day) : day} · ${clockTime(ts)}`;
}

/** A prompt with its @characters shown as chips. */
export function PromptText({ prompt, characters, className }: { prompt: string; characters: readonly CharacterView[]; className?: string }) {
  const t = useStudioText();
  const segs = promptSegments(prompt, characters);
  return (
    <p className={cx("whitespace-pre-wrap break-words", className)}>
      {segs.map((s, i) =>
        s.kind === "text" ? (
          <span key={i}>{s.text}</span>
        ) : (
          <span key={i} className="mx-0.5 inline-flex items-center gap-1 rounded-full bg-spark-2/12 py-0.5 pl-0.5 pr-2 align-[1px] text-[0.92em] font-medium">
            {characters.find((c) => c.id === s.id) && <img src={characters.find((c) => c.id === s.id)!.portrait.url} alt="" className="size-5 rounded-full object-cover" />}@{s.name}
          </span>
        ),
      )}
    </p>
  );
}

export function TurnCard({
  turn,
  profiles,
  characters,
  now,
  waiting,
  outputs,
  onOpen,
}: {
  turn: Turn<JobView>;
  profiles: Map<string, Profile>;
  characters: readonly CharacterView[];
  now: number;
  waiting: Record<string, string> | undefined;
  outputs: ReturnType<typeof useOutputActions>;
  onOpen: (job: JobView, index: number) => void;
}) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const [confirm, setConfirm] = useState<JobView | null>(null);
  const jobs = turn.jobs;
  const first = jobs[0]!;
  const st = turnStatus(jobs, now);
  const profileIds = [...new Set(jobs.map((j) => j.profileId).filter((x): x is string => !!x))];
  const profile = profileIds.length === 1 ? profiles.get(profileIds[0]!) : undefined;
  const many = jobs.length > 1;
  const chips = specChips(first.spec);
  const mentioned = (first.spec.characters ?? []).map((id) => characters.find((c) => c.id === id)).filter((c): c is CharacterView => !!c);
  const charged = jobs.reduce((a, j) => a + (j.charged ?? 0), 0);
  const estimate = jobs.reduce((a, j) => a + j.estimate, 0);
  const cancellable = jobs.filter((j) => canCancelJob(j.status));
  const retryable = jobs.filter((j) => canRetryJob(j.status));
  const removable = jobs.filter((j) => canRemoveJob(j.status));
  const retry = (j: JobView) => (j.uncertain || j.paidRetry ? setConfirm(j) : void run(`r-${j.id}`, () => api.retryJob(j.id), j.resumable ? t("Sẽ chỉ tải lại kết quả, không tạo mới", "Only downloads results again; nothing new is generated") : t("Đã đưa lại vào hàng chờ", "Added back to the Queue")));

  return (
    <article className="glass-card flex gap-4 rounded-panel p-5 max-[1100px]:flex-col max-[1100px]:gap-3" aria-label={t(`Lượt ${dayLabel(turn.createdAt, now, t)}: ${first.spec.prompt.slice(0, 80)}`, `Turn ${dayLabel(turn.createdAt, now, t)}: ${first.spec.prompt.slice(0, 80)}`)}>
      <div className="flex w-[92px] shrink-0 flex-col items-center gap-1.5 pt-6 text-center max-[1100px]:w-auto max-[1100px]:flex-row max-[1100px]:pt-0">
        {profile ? (
          <>
            <Avatar index={profile.avatar} size={52} />
            <span className="line-clamp-2 text-[12px] font-medium leading-tight text-ink-2">{profile.name}</span>
          </>
        ) : (
          <>
            <span className="flex size-[52px] items-center justify-center rounded-full bg-ink/5 text-ink-3" aria-hidden>
              <Clock className="size-5" />
            </span>
            <span className="text-[12px] leading-tight text-ink-3">{profileIds.length > 1 ? t(`${profileIds.length} hồ sơ`, `${profileIds.length} profiles`) : t("Chờ hồ sơ", "Waiting for a profile")}</span>
          </>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-ink-3">
              {dayLabel(turn.createdAt, now, t)}
              {first.origin === "api" || first.origin === "mcp" ? ` · ${t(`Từ ${first.origin === "mcp" ? "MCP" : "API"}${first.ownerLabel ? ` · ${first.ownerLabel}` : ""}`)}` : ""}
              {many ? t(` · ${jobs.length} câu lệnh`, ` · ${jobs.length} prompts`) : ""}
            </p>
            {!many && <PromptText prompt={first.spec.prompt} characters={characters} className="mt-1 text-[15px] font-medium leading-snug text-ink" />}
          </div>
          <span className={cx("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium", TONE_PILL[st.tone])} role="status">
            {st.tone === "live" ? <span className="size-1.5 animate-pulse-dot rounded-full bg-live" aria-hidden /> : st.tone === "ok" ? <CheckCircle2 className="size-3.5" aria-hidden /> : st.tone === "bad" ? <AlertTriangle className="size-3.5" aria-hidden /> : null}
            {t(st.label)}
            {st.elapsed && <span className="tabular">· {st.elapsed}</span>}
          </span>
          {(cancellable.length > 0 || retryable.length > 0 || removable.length > 0) && (
            <Menu
              label={t("Thao tác với lượt", "Turn actions")}
              items={[
                ...(cancellable.length ? [{ label: cancellable.length > 1 ? t(`Huỷ ${cancellable.length} việc chưa xong`, `Cancel ${cancellable.length} unfinished jobs`) : t("Huỷ", "Cancel"), icon: <X className="size-3.5" />, onSelect: () => void run(`c-${turn.id}`, async () => { for (const j of cancellable) await api.cancelJob(j.id); }) }] : []),
                ...(retryable.length && !retryable.some((j) => j.uncertain || j.paidRetry) ? [{ label: retryable.length > 1 ? t(`Thử lại ${retryable.length} việc`, `Retry ${retryable.length} jobs`) : t("Thử lại", "Retry"), icon: <RotateCcw className="size-3.5" />, onSelect: () => void run(`r-${turn.id}`, async () => { for (const j of retryable) await api.retryJob(j.id); }, t("Đã đưa lại vào hàng chờ", "Added back to the Queue")) }] : []),
                ...(removable.length ? [{ label: t("Bỏ khỏi dòng thời gian", "Remove from timeline"), icon: <Trash2 className="size-3.5" />, danger: true, hint: t("Tệp trong thư viện vẫn còn", "Files stay in the Library"), onSelect: () => void run(`d-${turn.id}`, () => api.removeJobs(removable.map((j) => j.id))) }] : []),
              ]}
              trigger={(p) => (
                <button type="button" {...p} aria-label={t("Thao tác với lượt", "Turn actions")} title={t("Thao tác", "Actions")} className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
                  <MoreHorizontal className="size-4" aria-hidden />
                </button>
              )}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c, i) => (
            <span key={`${t(c)}-${i}`} className={cx("inline-flex h-7 items-center rounded-full px-2.5 text-[12px] font-medium", i === 0 ? "bg-brand-soft text-brand-ink" : i === 1 ? "bg-spark-2/12 text-ink" : "bg-ink/5 text-ink-2")}>
              {t(c)}
            </span>
          ))}
          {mentioned.map((c) => (
            <span key={c.id} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-ink/5 py-0.5 pl-0.5 pr-2.5 text-[12px] font-medium text-ink">
              <img src={c.portrait.url} alt="" className="size-6 rounded-full object-cover" />@{c.name}
            </span>
          ))}
          <span className="tabular ml-auto inline-flex items-center gap-1 text-[12px] text-ink-3" title={charged ? t("Credit Flow đã trừ", "Credits charged by Flow") : t("Credit ước tính", "Estimated credits")}>
            <Coins className="size-3.5" aria-hidden />
            {charged ? credits(charged) : estimate ? `~${credits(estimate)}` : "0"}
          </span>
        </div>

        {jobs.map((j) => (
          <JobBody key={j.id} job={j} many={many} characters={characters} waiting={waiting?.[j.id]} outputs={outputs} onOpen={onOpen} onRetry={() => retry(j)} busy={busy} />
        ))}
      </div>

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
        <p className="text-sm leading-relaxed text-ink-2">
          {confirm?.paidRetry
            ? `${t("Flow đã tạo xong việc này và mọi kết quả đã lưu trong Thư viện. Tạo lại là một lần tạo mới, có thể tốn thêm", "Flow already finished this job and every result is saved in the Library. Generating again is a new generation and may cost another")} ${confirm.estimate} ${t("credit.", "credits.")}`
            : <>{t("Lần trước app đã bấm tạo nhưng không nhận được trả lời của Flow. Có thể tốn thêm", "The previous request was sent, but Flow didn't respond. Generating again may cost another")} {confirm?.estimate ?? 0} {t("credit nếu Flow đã tạo rồi — anh mở Flow xem trước khi tạo lại.", "credits if Flow already generated it — check Flow before generating again.")}</>}
        </p>
      </Dialog>
    </article>
  );
}

function JobBody({
  job: j,
  many,
  characters,
  waiting,
  outputs,
  onOpen,
  onRetry,
  busy,
}: {
  job: JobView;
  many: boolean;
  characters: readonly CharacterView[];
  waiting: string | undefined;
  outputs: ReturnType<typeof useOutputActions>;
  onOpen: (job: JobView, index: number) => void;
  onRetry: () => void;
  busy: string | null;
}) {
  const t = useStudioText();
  const api = useApi();
  const pending = j.status === "running" || j.status === "queued" ? Math.max(0, j.expected - j.outputs.length) : 0;
  const ac = aspectClass(j.spec.aspect);
  const narrow = j.spec.aspect === "9:16" || j.spec.aspect === "3:4";
  const cols = narrow ? "grid-cols-[repeat(auto-fill,minmax(150px,200px))]" : j.expected > 1 || j.outputs.length > 1 ? "grid-cols-2 max-[900px]:grid-cols-1" : "grid-cols-[minmax(0,560px)]";
  return (
    <div className={cx("flex flex-col gap-2", many && "rounded-tile border border-line bg-surface/50 p-3")}>
      {many && <PromptText prompt={j.spec.prompt} characters={characters} className="text-sm font-medium leading-snug text-ink" />}
      {(j.outputs.length > 0 || pending > 0) && (
        <div className={cx("grid gap-3", cols)}>
          {j.outputs.map((o) => (
            <OutputTile
              key={o.id}
              job={j}
              output={o}
              aspectClass={ac}
              busy={outputs.busy}
              onOpen={() => onOpen(j, o.index)}
              onAction={(id) => void outputs.act(id, j, o)}
              onFavorite={(v) => void api.setOutputFavorite(o.id, v).catch(() => {})}
            />
          ))}
          {Array.from({ length: pending }, (_, i) => (
            <div key={`p${i}`} className={cx("flex w-full flex-col items-center justify-center gap-2 rounded-tile text-center", ac, j.status === "running" ? "shimmer-bg" : "border border-dashed border-line-strong bg-surface/40")}>
              {j.status === "running" ? <Loader2 className="size-5 animate-spin text-brand" aria-hidden /> : <Clock className="size-5 text-ink-3" aria-hidden />}
              <span className="px-3 text-[12px] font-medium text-ink-2">{j.status === "running" ? (j.stage ? t(STAGE_LABEL[j.stage]) : t("Đang chạy", "Running")) : (waiting ?? t("Đang chờ hồ sơ rảnh", "Waiting for an available profile"))}</span>
              {j.status === "running" && j.note && <span className="max-w-[90%] truncate px-3 text-[11px] text-ink-3">{t(j.note)}</span>}
            </div>
          ))}
        </div>
      )}
      {(j.status === "failed" || j.status === "cancelled") && (
        <div className={cx("flex flex-wrap items-center gap-3 rounded-tile px-3.5 py-2.5", j.status === "failed" ? "bg-bad-soft" : "bg-ink/5")}>
          {j.status === "failed" ? <AlertTriangle className="size-4 shrink-0 text-bad" aria-hidden /> : <Ban className="size-4 shrink-0 text-ink-3" aria-hidden />}
          <p className={cx("min-w-0 flex-1 text-[13px] leading-snug", j.status === "failed" ? "text-bad-ink" : "text-ink-2")}>{t(j.error ?? (j.status === "cancelled" ? t("Đã huỷ", "Cancelled") : t("Lỗi không rõ", "Unknown error")))}</p>
          {canRetryJob(j.status) && (
            <Button size="sm" variant="secondary" icon={<RotateCcw className="size-3.5" aria-hidden />} loading={busy === `r-${j.id}`} onClick={onRetry}>
              {j.resumable ? t("Tải lại kết quả", "Download results again") : j.uncertain || j.paidRetry ? t("Tạo lại…", "Generate again…") : t("Thử lại", "Retry")}
            </Button>
          )}
        </div>
      )}
      {j.status === "done" && j.note && <p className="text-[12px] text-ink-3">{t(j.note)}</p>}
      {j.status === "done" && j.outputs.length === 0 && j.spec.mode !== "character_sync" && <p className="text-[12px] text-ink-3">{t("Kết quả đã được xoá khỏi máy.", "Results have been deleted from your computer.")}</p>}
    </div>
  );
}
