import { useStudioText } from "../../ui/Locale";
import { CheckSquare, Film, FolderOpen, ImageIcon, Play, Search, Sparkles, Square, Star, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Snapshot } from "../../api";
import { useAction, useApi } from "../../context";
import { textMatches } from "../../domain/character";
import { useNav } from "../../nav";
import { Button, cx, Dialog, Segmented } from "../../ui/primitives";
import { fmtDuration, SafeMedia } from "../studio/OutputTile";
import { Lightbox, type LightboxItem } from "./Lightbox";

type Filter = "all" | "video" | "image" | "favorite";

/** Every result saved on this machine, newest first (S06, AC-LIB-01). */
export function libraryItems(snap: Pick<Snapshot, "jobs">): LightboxItem[] {
  const out: LightboxItem[] = [];
  for (const j of snap.jobs) if (j.status === "done") for (const o of j.outputs) out.push({ job: j, output: o });
  return out.sort((a, b) => (b.job.finishedAt ?? b.job.createdAt) - (a.job.finishedAt ?? a.job.createdAt) || a.output.index - b.output.index);
}

export function filterLibrary(items: readonly LightboxItem[], filter: Filter, query: string): LightboxItem[] {
  return items.filter((x) => (filter === "all" ? true : filter === "favorite" ? !!x.output.favorite : x.output.kind === filter) && textMatches(x.job.spec.prompt, query));
}

const ratio = (x: LightboxItem) => {
  const { width, height } = x.output;
  if (width && height) return `${width} / ${height}`;
  const [w, h] = x.job.spec.aspect.split(":").map(Number);
  return `${w ?? 16} / ${h ?? 9}`;
};

export function LibraryScreen({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const nav = useNav();
  const { busy, run } = useAction();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);

  const all = useMemo(() => libraryItems(snap), [snap]);
  const items = useMemo(() => filterLibrary(all, filter, query), [all, filter, query]);
  const counts = useMemo(() => ({ all: all.length, video: all.filter((x) => x.output.kind === "video").length, image: all.filter((x) => x.output.kind === "image").length, favorite: all.filter((x) => x.output.favorite).length }), [all]);
  const openIndex = open ? items.findIndex((x) => x.output.id === open) : -1;
  // A bulk action only touches what is on screen: a new filter or search starts a fresh selection.
  useEffect(() => setPicked(new Set()), [filter, query]);
  const toggle = (id: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-8 pb-12 pt-10 max-[1100px]:px-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("素材库", "Library")}</h1>
          <p className="tabular mt-1 text-sm text-ink-2">
            {t(`${counts.video} 个视频 · ${counts.image} 张图片 · ${counts.favorite} 个收藏 — 保存于本机`, `${counts.video} videos · ${counts.image} images · ${counts.favorite} favorites — saved on this computer`)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {api.openLibrary && (
            <Button variant="secondary" icon={<FolderOpen className="size-4" aria-hidden />} onClick={() => void run("lib", () => api.openLibrary!())}>
              {t("打开文件夹", "Open folder")}
            </Button>
          )}
          {all.length > 0 && (
            <Button
              variant={selecting ? "primary" : "secondary"}
              icon={selecting ? <X className="size-4" aria-hidden /> : <CheckSquare className="size-4" aria-hidden />}
              onClick={() => {
                setSelecting((v) => !v);
                setPicked(new Set());
              }}
            >
              {selecting ? t("完成", "Done") : t("批量选择", "Select multiple")}
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Filter>
          label={t("筛选素材库", "Filter Library")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("全部", "All"), count: counts.all },
            { value: "video", label: t("视频", "Video"), icon: <Film className="size-3.5" aria-hidden />, count: counts.video },
            { value: "image", label: t("图片", "Image"), icon: <ImageIcon className="size-3.5" aria-hidden />, count: counts.image },
            { value: "favorite", label: t("收藏", "Favorites"), icon: <Star className="size-3.5" aria-hidden />, count: counts.favorite },
          ]}
        />
        <label className="glass-card flex h-10 w-[min(360px,100%)] items-center gap-2.5 rounded-full px-4">
          <Search className="size-4 text-ink-3" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("按提示词搜索…", "Search by prompt…")} aria-label={t("在素材库中搜索", "Search Library")} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" />
        </label>
      </div>

      {selecting && (
        <div className="glass-strong sticky top-3 z-20 flex flex-wrap items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5" role="toolbar" aria-label={t("已选择", "Selected")}>
          <span className="tabular text-sm font-medium text-ink">{t(`已选 ${picked.size} 项`, `Selected ${picked.size}`)}</span>
          <button type="button" className="text-[13px] font-medium text-brand hover:text-brand-ink" onClick={() => setPicked(new Set(items.map((x) => x.output.id)))}>
            {t(`全选 ${items.length} 项`, `Select all ${items.length}`)}
          </button>
          <span className="flex-1" />
          <Button size="sm" variant="danger" icon={<Trash2 className="size-3.5" aria-hidden />} disabled={!picked.size} onClick={() => setConfirm(true)}>
            {t("从本机删除", "Delete from computer")}
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="glass-card flex flex-col items-center gap-3 rounded-panel px-6 py-14 text-center">
          <span className="spark-fill flex size-14 items-center justify-center rounded-full text-on-ink" aria-hidden>
            {filter === "favorite" ? <Star className="size-6" /> : <ImageIcon className="size-6" />}
          </span>
          <p className="text-base font-semibold text-ink">{all.length ? (query ? t(`未找到包含“${query}”的成品`, `No results contain “${query}”`) : t("此分类下暂无内容", "Nothing here yet")) : snap.jobsMore ? t("最近的任务尚未产出成品", "Recent jobs have no results yet") : t("素材库为空", "Your Library is empty")}</p>
          <p className="max-w-[420px] text-[13px] text-ink-2">{all.length ? t("请尝试切换筛选条件或更换关键词。", "Try another filter or search term.") : snap.jobsMore ? t("请在下方加载更早的任务。", "Load older jobs below.") : t("在工作室中生成的成品会自动下载到本机并展示在这里。", "Results created in Studio are downloaded to your computer and appear here.")}</p>
          {!all.length && !snap.jobsMore && (
            <Button variant="primary" icon={<Sparkles className="size-4" aria-hidden />} onClick={() => nav.go("studio")}>
              {t("前往工作室生成", "Create in Studio")}
            </Button>
          )}
        </div>
      ) : (
        <ul className="gap-4 [column-width:260px]" aria-label={t("成品列表", "Results")}>
          {items.map((x) => {
            const o = x.output;
            const on = picked.has(o.id);
            const dur = fmtDuration(o.durationMs);
            return (
              <li key={o.id} className="mb-4 break-inside-avoid">
                <div className={cx("group relative overflow-hidden rounded-tile bg-canvas-deep shadow-soft transition-shadow", on && "ring-2 ring-ink ring-offset-2 ring-offset-canvas")} style={{ aspectRatio: ratio(x) }}>
                  <button
                    type="button"
                    className="block size-full"
                    aria-label={selecting ? `${on ? t("取消选择", "Deselect") : t("选择", "Select")}: ${x.job.spec.prompt.slice(0, 60)}` : t(`查看大图：${x.job.spec.prompt.slice(0, 60)}`, `View result: ${x.job.spec.prompt.slice(0, 60)}`)}
                    aria-pressed={selecting ? on : undefined}
                    onClick={() => (selecting ? toggle(o.id) : setOpen(o.id))}
                  >
                    <SafeMedia output={o} className="transition-transform duration-300 group-hover:scale-[1.02]" />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent px-3 pb-2.5 pt-8 text-left opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      <span className="line-clamp-2 text-[12px] font-medium leading-snug text-on-ink">{x.job.spec.prompt}</span>
                    </span>
                    {o.kind === "video" && (
                      <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/55 px-2 py-0.5 text-[11px] font-semibold text-on-ink">
                        <Play className="size-3 fill-current" aria-hidden />
                        {dur ?? t("视频", "Video")}
                      </span>
                    )}
                  </button>
                  {selecting ? (
                    <span className="pointer-events-none absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-surface/90 shadow-sm" aria-hidden>
                      {on ? <CheckSquare className="size-4 text-ink" /> : <Square className="size-4 text-ink-3" />}
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={!!o.favorite}
                      aria-label={o.favorite ? t("取消收藏", "Remove from favorites") : t("收藏", "Favorites")}
                      title={o.favorite ? t("取消收藏", "Remove from favorites") : t("收藏", "Favorites")}
                      onClick={() => void run(`fav-${o.id}`, () => api.setOutputFavorite(o.id, !o.favorite))}
                      className={cx("absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-surface/85 shadow-sm transition-opacity focus-visible:opacity-100", o.favorite ? "opacity-100" : "opacity-0 group-hover:opacity-100")}
                    >
                      <Star className={cx("size-4", o.favorite ? "fill-warn text-warn" : "text-ink-2")} aria-hidden />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {snap.jobsMore && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <Button variant="secondary" loading={busy === "older"} onClick={() => void run("older", () => api.loadOlderJobs())}>
            {t("从本机加载更多历史成品", "Load more older results from your computer")}
          </Button>
          <p className="text-[12px] text-ink-3">{t("素材库当前仅显示最近任务的成品；筛选与搜索仅作用于已加载的内容。", "Your Library shows results from recent jobs. Filters and search apply to loaded results.")}</p>
        </div>
      )}

      <Lightbox items={items} index={openIndex} onIndex={(i) => setOpen(items[i]?.output.id ?? null)} onClose={() => setOpen(null)} />

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t(`从本机删除 ${picked.size} 个成品？`, `Delete ${picked.size} results from your computer?`)}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)} data-autofocus>
              {t("保留", "Keep")}
            </Button>
            <Button
              variant="danger"
              loading={busy === "del"}
              onClick={() =>
                void run("del", async () => {
                  await api.deleteOutputs([...picked]);
                  setConfirm(false);
                  setPicked(new Set());
                  setSelecting(false);
                }, t(`已从本机删除 ${picked.size} 个成品`, `Deleted ${picked.size} results from your computer`))
              }
            >
              {t("从本机删除", "Delete from computer")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{t("本机文件将被删除并从素材库中移除。Flow 仍会在对应配置文件的项目中保留副本。", "Local files are deleted and removed from your Library. Flow keeps its copies in the profile's project.")}</p>
      </Dialog>
    </div>
  );
}
