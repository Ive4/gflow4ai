import { useStudioText } from "../../ui/Locale";
import { Clapperboard, Film, FolderOpen, ImageIcon, Layers, MonitorUp, MoreHorizontal, Play, Scissors, Star, SquareArrowOutUpRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { JobOutput, JobView } from "../../api";
import { outputActions, type OutputActionId } from "../../domain/composer";
import { cx, Menu } from "../../ui/primitives";

export const ACTION_ICON: Record<OutputActionId, ReactNode> = {
  extend: <Film className="size-3.5" aria-hidden />,
  edit: <Scissors className="size-3.5" aria-hidden />,
  upscale: <MonitorUp className="size-3.5" aria-hidden />,
  useStart: <Clapperboard className="size-3.5" aria-hidden />,
  useIngredient: <Layers className="size-3.5" aria-hidden />,
  download: <FolderOpen className="size-3.5" aria-hidden />,
  openInFlow: <SquareArrowOutUpRight className="size-3.5" aria-hidden />,
};

export const fmtDuration = (ms: number | null | undefined) => {
  if (!ms) return null;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The picture of an output: image, sample still, or the real video (plays on hover). */
export function Media({ output: o, className, fit = "cover", onMissing }: { output: JobOutput; className?: string | undefined; fit?: "cover" | "contain"; onMissing?: (() => void) | undefined }) {
  const t = useStudioText();
  const ref = useRef<HTMLVideoElement>(null);
  const cls = cx("size-full", fit === "cover" ? "object-cover" : "object-contain", className);
  if (o.kind === "image" || o.poster) return <img src={o.poster ?? o.url} alt="" loading="lazy" decoding="async" className={cls} onError={onMissing} />;
  return (
    <video
      ref={ref}
      src={o.url}
      muted
      playsInline
      loop
      preload="metadata"
      className={cls}
      onError={onMissing}
      onMouseEnter={() => void ref.current?.play().catch(() => {})}
      onMouseLeave={() => ref.current?.pause()}
    />
  );
}

/** A tile's picture, or "Tệp không còn trên máy" when the file is gone (the lightbox offers "Tải lại từ Flow"). */
export function SafeMedia({ output, className }: { output: JobOutput; className?: string | undefined }) {
  const t = useStudioText();
  const [missingUrl, setMissingUrl] = useState<string | null>(null);
  if (missingUrl === output.url)
    return (
      <span className="flex size-full min-h-32 flex-col items-center justify-center gap-1 px-3 text-center text-[12px] text-ink-2">
        {output.kind === "video" ? <Film className="size-5" aria-hidden /> : <ImageIcon className="size-5" aria-hidden />}
        {t("Tệp không còn trên máy", "File no longer on your computer")}
      </span>
    );
  return <Media output={output} className={className} onMissing={() => setMissingUrl(output.url)} />;
}

/** One finished output in a Studio turn: picture, duration, favourite, and the follow-up buttons under it. */
export function OutputTile({
  job,
  output,
  onOpen,
  onAction,
  busy,
  onFavorite,
  aspectClass,
}: {
  job: JobView;
  output: JobOutput;
  onOpen: () => void;
  onAction: (id: OutputActionId) => void;
  busy: string | null;
  onFavorite: (v: boolean) => void;
  aspectClass: string;
}) {
  const t = useStudioText();
  const [missingUrl, setMissingUrl] = useState<string | null>(null);
  const missing = missingUrl === output.url;
  const actions = outputActions(output);
  const main = actions.filter((a) => a.id !== "download" && a.id !== "openInFlow").slice(0, 3);
  const rest = actions.filter((a) => !main.includes(a));
  const dur = fmtDuration(output.durationMs);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className={cx("group relative w-full overflow-hidden rounded-tile bg-canvas-deep", aspectClass)}>
        <button type="button" className="block size-full" onClick={onOpen} aria-label={t(`Xem lớn kết quả ${output.index + 1}: ${job.spec.prompt.slice(0, 60)}`, `View result ${output.index + 1}: ${job.spec.prompt.slice(0, 60)}`)}>
          {missing ? (
            <span className="flex size-full flex-col items-center justify-center gap-1 text-[12px] text-ink-2">
              {output.kind === "video" ? <Film className="size-5" aria-hidden /> : <ImageIcon className="size-5" aria-hidden />}
              {t("Tệp không còn trên máy", "File no longer on your computer")}
            </span>
          ) : (
            <Media output={output} className="transition-transform duration-300 group-hover:scale-[1.015]" onMissing={() => setMissingUrl(output.url)} />
          )}
          {output.kind === "video" && !missing && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
              <span className="flex size-12 items-center justify-center rounded-full bg-ink/45 text-on-ink backdrop-blur-sm transition-transform group-hover:scale-105">
                <Play className="ml-0.5 size-5 fill-current" />
              </span>
            </span>
          )}
        </button>
        {dur && <span className="tabular pointer-events-none absolute bottom-2 right-2 rounded-full bg-ink/60 px-2 py-0.5 text-[11px] font-semibold text-on-ink">{dur}</span>}
        {output.logo?.state === "pending" && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-ink/60 px-2 py-0.5 text-[11px] font-semibold text-on-ink" role="status">
            {t("Đang xoá logo…", "Removing logo…")}
          </span>
        )}
        {output.variant && output.variant !== "original" && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-ink/60 px-2 py-0.5 text-[11px] font-semibold text-on-ink">
            {output.variant === "extended" ? t("Đã kéo dài", "Extended") : output.variant === "edited" ? t("Đã sửa", "Edited") : output.variant}
          </span>
        )}
        <button
          type="button"
          aria-pressed={!!output.favorite}
          aria-label={output.favorite ? t("Bỏ yêu thích", "Remove from favorites") : t("Yêu thích", "Favorites")}
          title={output.favorite ? t("Bỏ yêu thích", "Remove from favorites") : t("Yêu thích", "Favorites")}
          onClick={() => onFavorite(!output.favorite)}
          className={cx(
            "absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-surface/85 shadow-sm transition-opacity focus-visible:opacity-100",
            output.favorite ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
        >
          <Star className={cx("size-4", output.favorite ? "fill-warn text-warn" : "text-ink-2")} aria-hidden />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {main.map((a) => (
          <button
            key={a.id}
            type="button"
            disabled={busy === `${a.id}:${output.id}`}
            onClick={() => onAction(a.id)}
            className="glass-card inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-ink transition-colors hover:bg-surface disabled:opacity-50"
          >
            {ACTION_ICON[a.id]}
            {t(a.label)}
          </button>
        ))}
        {rest.length > 0 && (
          <Menu
            label={t("Thao tác khác", "More actions")}
            items={rest.map((a) => ({ label: t(a.label), icon: ACTION_ICON[a.id], onSelect: () => onAction(a.id) }))}
            trigger={(p) => (
              <button type="button" {...p} aria-label={t("Thao tác khác", "More actions")} title={t("Thao tác khác", "More actions")} className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
                <MoreHorizontal className="size-4" aria-hidden />
              </button>
            )}
          />
        )}
      </div>
    </div>
  );
}

/** CSS aspect class for a job's outputs. */
export const aspectClass = (aspect: string) =>
  aspect === "9:16" ? "aspect-[9/16]" : aspect === "3:4" ? "aspect-[3/4]" : aspect === "1:1" ? "aspect-square" : aspect === "4:3" ? "aspect-[4/3]" : "aspect-video";
