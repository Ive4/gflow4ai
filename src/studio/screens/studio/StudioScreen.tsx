import { ArrowDown, Search, Sparkles, Users } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { JobView, Snapshot } from "../../api";
import { useAction, useApi, useNow } from "../../context";
import { textMatches } from "../../domain/character";
import { creditSummary, groupTurns, SUGGESTIONS, visibleTurns } from "../../domain/composer";
import { useNav } from "../../nav";
import { LogoMark } from "../../ui/Logo";
import { Button, cx } from "../../ui/primitives";
import { Lightbox, type LightboxItem } from "../library/Lightbox";
import { Composer } from "./Composer";
import { composer } from "./composerStore";
import { TurnCard } from "./TurnCard";
import { useOutputActions } from "./useOutputActions";
import { useStudioText } from '../../ui/Locale';

export function StudioScreen({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const nav = useNav();
  const now = useNow(1000);
  const outputs = useOutputActions();
  const api = useApi();
  const { busy, run } = useAction();
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState(1);
  const [open, setOpen] = useState<{ jobId: string; index: number } | null>(null);
  const [newBelow, setNewBelow] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const anchor = useRef<number | null>(null);

  const profiles = useMemo(() => new Map(snap.profiles.map((p) => [p.id, p])), [snap.profiles]);
  const turns = useMemo(() => {
    const all = groupTurns(snap.jobs);
    return query.trim() ? all.filter((t) => t.jobs.some((j) => textMatches(j.spec.prompt, query))) : all;
  }, [snap.jobs, query]);
  const { shown, more } = visibleTurns(turns, pages);
  const credits = creditSummary(snap.profiles, now);
  const running = snap.jobs.filter((j) => j.status === "running").length;
  // Changes when results arrive (a job finishing, or outputs of a running job), not when older history loads.
  const fresh = useMemo(() => {
    let last = 0;
    let live = 0;
    for (const j of snap.jobs) {
      if (j.outputs.length && (j.finishedAt ?? 0) > last) last = j.finishedAt ?? 0;
      if (j.status === "running") live += j.outputs.length;
    }
    return `${last}:${live}`;
  }, [snap.jobs]);
  const lastId = shown.at(-1)?.id;

  const toBottom = useCallback((smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    pinned.current = true;
    setNewBelow(false);
  }, []);

  // Opening Studio lands on the newest turn.
  useLayoutEffect(() => toBottom(), [toBottom]);

  // New turn or new results: follow them when the user is at the bottom, else offer a jump.
  useLayoutEffect(() => {
    if (anchor.current !== null) return;
    if (pinned.current) toBottom();
    else setNewBelow(true);
  }, [lastId, fresh, toBottom]);

  // Older turns loaded above: keep what the user was looking at in place.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && anchor.current !== null) {
      el.scrollTop = el.scrollHeight - anchor.current;
      anchor.current = null;
    }
  }, [pages]);

  // Older history beyond the jobs the app keeps in memory comes from this machine, 200 jobs at a time.
  const older = !more && !query.trim() && snap.jobsMore;
  const loadOlder = useCallback(() => {
    if (busy === "older") return;
    void run("older", () => api.loadOlderJobs());
  }, [api, busy, run]);

  useEffect(() => {
    const el = top.current;
    const root = scroller.current;
    if (!el || !root || (!more && !older)) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (more) {
          anchor.current = root.scrollHeight - root.scrollTop;
          setPages((p) => p + 1);
        } else loadOlder();
      },
      { root, rootMargin: "200px 0px 0px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [more, older, pages, loadOlder]);

  const items: LightboxItem[] = useMemo(() => {
    const list: LightboxItem[] = [];
    for (const turn of shown) for (const j of turn.jobs) for (const o of j.outputs) list.push({ job: j, output: o });
    return list;
  }, [shown]);
  const openIndex = open ? items.findIndex((x) => x.job.id === open.jobId && x.output.index === open.index) : -1;

  const subtitle = [
    t(`${snap.profiles.length} 个配置文件`, `${snap.profiles.length} profiles`),
    t(`${credits.total.toLocaleString("en-US")} 积分`, `${credits.total.toLocaleString("en-US")} ${credits.total === 1 ? "credit" : "credits"}`),
    ...(credits.unknown ? [t(`${credits.unknown} 个配置文件余额未知`, `${credits.unknown} profiles unknown`)] : []),
    t(`${running} 个运行中任务`, `${running} active jobs`),
  ].join(" · ");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-end justify-between gap-4 px-8 pb-4 pt-10 max-[1100px]:px-5">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("工作室", "Studio")}</h1>
          <p className="tabular mt-1 text-sm text-ink-2" title={t("已登录配置文件的有效余额总计（6 小时内读取）", "Total current balance (read within 6 hours) across signed-in profiles")}>
            {subtitle}
          </p>
        </div>
        <label className="glass-card flex h-11 w-[min(420px,100%)] items-center gap-2.5 rounded-full px-4">
          <Search className="size-4 text-ink-3" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("在工作室中搜索…", "Search studio…")} aria-label={t("在工作室中搜索提示词", "Search studio prompts")} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" />
        </label>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          className="scroll-area h-full px-8 pb-6 max-[1100px]:px-5"
          onScroll={(e) => {
            const el = e.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            if (pinned.current) setNewBelow(false);
          }}
        >
          <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-4">
            {more > 0 ? (
              <div ref={top} className="flex justify-center py-2">
                <Button size="sm" variant="ghost" onClick={() => setPages((p) => p + 1)}>
                  {t(`查看更早的 ${Math.min(30, more)} 个轮次`, `View ${Math.min(30, more)} older turns`)}
                </Button>
              </div>
            ) : (
              older && (
                <div ref={top} className="flex justify-center py-2">
                  <Button size="sm" variant="ghost" loading={busy === "older"} onClick={loadOlder}>
                    {t("从本机加载更多历史轮次", "Load more older turns from your computer")}
                  </Button>
                </div>
              )
            )}
            {turns.length === 0 ? (
              query ? (
                <p className="glass-card rounded-panel px-6 py-10 text-center text-sm text-ink-2">{t(`未找到包含“${query}”的轮次。`, `No turns contain “${query}”.`)}</p>
              ) : (
                <Empty hasProfiles={snap.profiles.some((p) => p.session.state === "signed_in")} onProfiles={() => nav.go("profiles")} />
              )
            ) : (
              shown.map((turn) => (
                <TurnCard key={turn.id} turn={turn} profiles={profiles} characters={snap.characters} now={now} waiting={snap.queue.waiting} outputs={outputs} onOpen={(j: JobView, index: number) => setOpen({ jobId: j.id, index })} />
              ))
            )}
          </div>
        </div>
        {newBelow && (
          <button type="button" onClick={() => toBottom(true)} className="glass-strong absolute bottom-4 left-1/2 inline-flex h-9 -translate-x-1/2 animate-rise items-center gap-2 rounded-full px-4 text-[13px] font-medium text-ink">
            <ArrowDown className="size-4" aria-hidden /> {t("有新成品", "New results available")}
          </button>
        )}
      </div>

      <div className="px-8 pb-5 pt-1 max-[1100px]:px-5">
        <div className="mx-auto w-full max-w-[1180px]">
          <Composer snap={snap} onSent={() => requestAnimationFrame(() => toBottom(true))} />
        </div>
      </div>

      <Lightbox items={items} index={openIndex} onIndex={(i) => setOpen(items[i] ? { jobId: items[i]!.job.id, index: items[i]!.output.index } : null)} onClose={() => setOpen(null)} />
    </div>
  );
}

function Empty({ hasProfiles, onProfiles }: { hasProfiles: boolean; onProfiles: () => void }) {
  const t = useStudioText();
  const englishSuggestions = [
    "A cinematic close-up of steaming morning coffee on a wooden table, warm sunrise light and a slow camera pan.",
    "A watercolor travel poster of an ancient rainy town street, with paper boats and warm golden lanterns.",
    "A warm, smiling noodle vendor serving a steaming bowl of soup, inviting you to enjoy.",
  ];
  return (
    <div className="flex flex-col items-center gap-5 px-6 pb-6 pt-[8vh] text-center">
      <LogoMark size={56} />
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">{t("今天想创作什么？", "What would you like to create today?")}</h2>
        <p className="mx-auto mt-1.5 max-w-[520px] text-sm text-ink-2">{t("在下方输入提示词。应用会在空闲配置文件的 Chrome 中打开 Flow，模拟用户点击生成并将成品自动下载到本机。", "Your next scene starts here. Create with your own Flow profiles and keep the results on your machine.")}</p>
      </div>
      {!hasProfiles && (
        <p className="glass-card flex items-center gap-3 rounded-full py-1.5 pl-4 pr-1.5 text-[13px] text-ink-2">
          {t("尚无已登录 Google 的配置文件。", "No profiles signed in to Google yet.")}
          <Button size="sm" variant="primary" icon={<Users className="size-3.5" aria-hidden />} onClick={onProfiles}>
            {t("打开配置文件", "Open profiles")}
          </Button>
        </p>
      )}
      <div className="grid w-full max-w-[900px] gap-3 md:grid-cols-3">
        {SUGGESTIONS.map((s, i) => {
          const promptText = t(s.text, englishSuggestions[i] ?? s.text);
          return (
            <button key={s.text} type="button" onClick={() => composer.fill(promptText, s.kind)} className={cx("glass-card group flex flex-col gap-2 rounded-panel p-4 text-left transition-[transform,box-shadow] hover:-translate-y-0.5")}>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink">
                <Sparkles className="size-3" aria-hidden /> {t("推荐", "Try this")} · {s.kind === "video" ? t("视频", "Video") : t("图片", "Image")}
              </span>
              <span className="text-[13px] leading-snug text-ink">{promptText}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
