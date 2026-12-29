import { useStudioText } from "./Locale";
import { AlertTriangle, KeyRound, MonitorOff, MousePointerClick, Radio } from "lucide-react";
import type { ReactNode } from "react";
import type { Profile } from "../api";
import { useAction, useApi, useFrame, useNow } from "../context";
import { Button, cx } from "./primitives";

/**
 * 16:9 live screenshot of a profile's active tab. Captured at a low rate by the host
 * (screencast frames, not video); the viewer requests a faster rate.
 * A plain Chrome (signing in by hand) has no control connection, so it shows a notice instead of a picture.
 */
export function LiveFrame({ profile, onOpen, action, className, rounded = "rounded-[14px]", showBadge = true }: { profile: Profile; onOpen?: (() => void) | undefined; action?: ReactNode | undefined; className?: string | undefined; rounded?: string | undefined; showBadge?: boolean | undefined }) {
  const t = useStudioText();
  const st = profile.chrome.state;
  const plain = profile.chrome.mode === "plain" && (st === "running" || st === "starting" || st === "stopping");
  const frame = useFrame(st === "running" && !plain ? profile.id : null);
  const now = useNow(1000);
  const age = frame ? Math.max(0, Math.round((now - frame.at) / 1000)) : null;

  if (plain && st !== "starting") return <PlainNotice profile={profile} className={className} rounded={rounded} action={action} />;

  if (st === "running" && frame) {
    const Wrapper = onOpen ? "button" : "div";
    return (
      <Wrapper
        {...(onOpen ? { type: "button" as const, onClick: onOpen, "aria-label": t(`Xem màn hình ${profile.name}`, `View ${profile.name}'s screen`) } : {})}
        className={cx("group relative block aspect-video w-full overflow-hidden bg-ink/90 text-left ring-1 ring-line", rounded, onOpen && "cursor-zoom-in", className)}
      >
        <img src={frame.src} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.015]" draggable={false} />
        {showBadge && (
          <span className="absolute left-2.5 top-2.5 inline-flex h-6 items-center gap-1.5 rounded-full bg-ink/55 px-2 text-[11px] font-medium text-on-ink backdrop-blur-md">
            <span className="size-1.5 animate-pulse-dot rounded-full bg-live" aria-hidden />
            {t("Trực tiếp", "Live")}{age != null && age > 3 ? ` · ${age}s` : ""}
          </span>
        )}
        {onOpen && <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />}
      </Wrapper>
    );
  }

  if (st === "starting" || (st === "running" && !frame)) {
    return (
      <div className={cx("shimmer-bg relative flex aspect-video w-full items-center justify-center", rounded, className)} role="status">
        <span className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3 py-1.5 text-xs font-medium text-ink-2 shadow-sm">
          <Radio className="size-3.5 text-brand" aria-hidden />
          {st === "starting" ? (plain ? t("Đang mở Chrome thường để đăng nhập…", "Opening Plain Chrome to sign in…") : t("Đang mở Chrome riêng…", "Opening this profile's Chrome…")) : t("Đang lấy hình…", "Getting the picture…")}
        </span>
      </div>
    );
  }

  if (st === "error") {
    return (
      <div className={cx("relative flex aspect-video w-full flex-col items-center justify-center gap-2 bg-bad-soft px-6 text-center", rounded, className)}>
        <AlertTriangle className="size-5 text-bad-ink" aria-hidden />
        <p className="max-w-[280px] text-[13px] leading-snug text-bad-ink">{profile.chrome.error ? t(profile.chrome.error) : t("Chrome dừng bất thường", "Chrome stopped unexpectedly")}</p>
        {action}
      </div>
    );
  }

  return (
    <div className={cx("relative flex aspect-video w-full flex-col items-center justify-center gap-2.5 overflow-hidden bg-canvas-deep/70 px-6 text-center ring-1 ring-line", rounded, className)}>
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(var(--color-line-strong)_1px,transparent_1px)] [background-size:14px_14px]" aria-hidden />
      <MonitorOff className="relative size-5 text-ink-3" aria-hidden />
      <p className="relative text-[13px] text-ink-2">{st === "stopping" ? t("Đang đóng Chrome…", "Closing Chrome…") : t("Chrome đang tắt", "Chrome is closed")}</p>
      {action && <div className="relative">{action}</div>}
    </div>
  );
}

function PlainNotice({ profile, className, rounded, action }: { profile: Profile; className?: string | undefined; rounded: string; action?: ReactNode | undefined }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const closing = profile.chrome.state === "stopping";
  return (
    <div className={cx("@container relative flex aspect-video w-full flex-col items-center justify-center gap-2 overflow-hidden bg-brand-soft/60 px-5 text-center ring-1 ring-line", rounded, className)} role="status">
      <span className="flex size-9 items-center justify-center rounded-full bg-surface shadow-sm" aria-hidden>
        <KeyRound className="size-4 text-brand-ink" />
      </span>
      <p className="text-[13px] font-semibold text-ink">{closing ? t("Đang đóng Chrome thường…", "Closing Plain Chrome…") : t("Chrome thường đang mở để đăng nhập", "Plain Chrome is open for sign-in")}</p>
      <p className="hidden max-w-[320px] text-[12px] leading-snug text-ink-2 @min-[300px]:block">{t("App không gắn điều khiển vào cửa sổ này nên không có hình xem trực tiếp. Anh gõ thẳng trong cửa sổ Chrome.", "The app doesn't attach control to this window, so there's no live picture. Type directly in the Chrome window.")}</p>
      {!closing &&
        (action ?? (
          <Button size="sm" variant="secondary" icon={<MousePointerClick className="size-3.5" />} loading={busy === "focus"} onClick={() => void run("focus", () => api.focusChrome(profile.id))}>
            {t("Đưa Chrome lên", "Bring Chrome forward")}
          </Button>
        ))}
    </div>
  );
}
