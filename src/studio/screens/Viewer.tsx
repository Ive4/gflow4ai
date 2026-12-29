import { useStudioText } from "../ui/Locale";
import { Check, ChevronLeft, ChevronRight, Clapperboard, ExternalLink, Globe2, LogIn, Minimize2, MousePointerClick, Plus, Power, RefreshCw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { FLOW_URL, type Profile } from "../api";
import { useAction, useApi, useNow, useSnapshot } from "../context";
import { displayUrl, formatLatency, relativeTime } from "../domain/format";
import { canStart, chromeChip, isControllable, needsSignIn, sessionChip } from "../domain/profile";
import { hostPort } from "../domain/proxy";
import { clockMismatch, describeIdentity } from "../domain/network";
import { Avatar } from "../ui/Avatar";
import { ControlFrame } from "../ui/ControlFrame";
import { LiveFrame } from "../ui/LiveFrame";
import { Button, cx, IconButton, Pill, TextInput } from "../ui/primitives";
import { useSignIn } from "./useSignIn";

/**
 * Large live view of one profile with its tab list. A controlled Chrome is used right in the picture (click, scroll,
 * type) while its window stays parked; "Lấy Chrome ra" brings the real window out for native menus and dialogs.
 */
export function Viewer({ profile: p, onClose, onPrev, onNext }: { profile: Profile; onClose: () => void; onPrev?: (() => void) | undefined; onNext?: (() => void) | undefined }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const now = useNow(5000);
  const [url, setUrl] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const session = sessionChip(p.session.state);
  const chrome = chromeChip(p.chrome.state, p.chrome.mode);
  const running = p.chrome.state === "running";
  const plain = running && p.chrome.mode === "plain";
  const controllable = isControllable(p);
  const { mode: signInWith, signIn, finish } = useSignIn(p, run);
  const mismatch = plain ? clockMismatch(p.network.applied, now) : null;
  const jobRunning = !!useSnapshot()?.queue.active[p.id];
  const inFrame = running && !plain && !!api.sendInput;

  useEffect(() => {
    api.setLiveFocus(p.id);
    return () => api.setLiveFocus(null);
  }, [api, p.id]);

  useLayoutEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => prev?.focus?.();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const typing = (e.target as HTMLElement).tagName === "INPUT";
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    } else if (!typing && e.key === "ArrowLeft" && onPrev) onPrev();
    else if (!typing && e.key === "ArrowRight" && onNext) onNext();
  };

  const openTyped = () => {
    const raw = url.trim();
    if (!raw) return;
    const target = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    void run("url", () => api.openUrl(p.id, target, { newTab: true })).then(() => setUrl(""));
  };

  return createPortal(
    <div className="studio-root fixed inset-0 z-[70] flex bg-transparent p-4" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 animate-fade bg-scrim backdrop-blur-[3px]" onClick={onClose} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" tabIndex={-1} aria-label={t(`Màn hình ${p.name}`, `${p.name} screen`)} className="glass-strong relative outline-none mx-auto flex w-full max-w-[1500px] animate-rise flex-col overflow-hidden rounded-panel">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-4">
          <Avatar index={p.avatar} size={44} tone={running ? "live" : null} pulse={running} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold tracking-tight text-ink">{p.name}</h2>
            <div className="mt-0.5 flex flex-wrap gap-1.5">
              <Pill tone={session.tone}>{t(session.label)}</Pill>
              <Pill tone={chrome.tone}>{t(chrome.label)}</Pill>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {plain ? (
              <>
                <Button size="sm" variant="brand" icon={<Check className="size-4" />} loading={busy === "finish"} onClick={() => void finish()} title={t("Đóng Chrome thường (lưu đăng nhập) và kiểm phiên; Chrome tắt cho nhẹ máy, app tự mở lại khi có việc", "Close Plain Chrome (keeps your sign-in) and check the session; Chrome stays closed and reopens when there is work")}>
                  {t("Xong", "Done")}
                </Button>
                <Button size="sm" variant="secondary" icon={<MousePointerClick className="size-4" />} loading={busy === "focus"} onClick={() => void run("focus", () => api.focusChrome(p.id))}>
                  {t("Đưa Chrome lên", "Bring Chrome forward")}
                </Button>
                <IconButton label={t("Đóng Chrome thường", "Close Plain Chrome")} size="sm" variant="secondary" onClick={() => void run("stop", () => api.stopChrome(p.id))}>
                  <Power className="size-4" />
                </IconButton>
              </>
            ) : running ? (
              <>
                <Button size="sm" variant={inFrame && p.chrome.parked ? "secondary" : "primary"} icon={<MousePointerClick className="size-4" />} loading={busy === "focus"} onClick={() => void run("focus", () => api.focusChrome(p.id))} title={p.chrome.parked ? t("Đưa cửa sổ Chrome thật ra màn hình — chỉ cần cho menu chuột phải hay hộp thoại riêng của Chrome", "Move the real Chrome window onto your screen — only needed for right-click menus or Chrome's own dialogs") : undefined}>
                  {p.chrome.parked ? t("Lấy Chrome ra", "Take Chrome out") : t("Điều khiển", "Control")}
                </Button>
                {!p.chrome.parked && (
                  <Button size="sm" variant="secondary" icon={<Minimize2 className="size-4" />} loading={busy === "park"} onClick={() => void run("park", () => api.parkChrome(p.id))} title={t("Đưa cửa sổ Chrome ra khỏi màn hình; app vẫn hiện hình trực tiếp", "Move the Chrome window off your screen; the app keeps showing it live")}>
                    {t("Cất vào app", "Back into app")}
                  </Button>
                )}
                <Button size="sm" variant="secondary" icon={<Clapperboard className="size-4" />} onClick={() => void run("flow", () => api.openUrl(p.id, FLOW_URL, { newTab: true }))}>
                  {t("Mở Flow", "Open Flow")}
                </Button>
                <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" />} loading={busy === "session"} onClick={() => void run("session", () => api.refreshSession(p.id))}>
                  {t("Kiểm phiên", "Check session")}
                </Button>
                <IconButton label={t("Đóng Chrome", "Close Chrome")} size="sm" variant="secondary" onClick={() => void run("stop", () => api.stopChrome(p.id))}>
                  <Power className="size-4" />
                </IconButton>
              </>
            ) : (
              <Button size="sm" variant="primary" loading={busy === "start" || p.chrome.state === "starting"} onClick={() => void run("start", () => api.startChrome(p.id))}>
                {t("Mở Chrome", "Open Chrome")}
              </Button>
            )}
            <span className="mx-1 h-6 w-px bg-line" aria-hidden />
            <IconButton label={t("Hồ sơ trước (←)", "Previous profile (←)")} size="sm" variant="quiet" disabled={!onPrev} onClick={onPrev}>
              <ChevronLeft className="size-4" />
            </IconButton>
            <IconButton label={t("Hồ sơ sau (→)", "Next profile (→)")} size="sm" variant="quiet" disabled={!onNext} onClick={onNext}>
              <ChevronRight className="size-4" />
            </IconButton>
            <IconButton label={t("Đóng (Esc)", "Close (Esc)")} size="sm" variant="quiet" onClick={onClose} data-autofocus>
              <X className="size-4" />
            </IconButton>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 gap-5 p-5">
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center">
            <div className="w-full max-w-[1120px]">
              {inFrame ? <ControlFrame profile={p} rounded="rounded-[18px]" /> : <LiveFrame profile={p} rounded="rounded-[18px]" />}
              <p className="mx-auto mt-3 max-w-[720px] text-center text-[12px] leading-snug text-ink-3">
                {plain
                  ? t("Chrome thường không gắn điều khiển nên app không chụp hình. Đăng nhập xong, bấm Xong.", "Plain Chrome has no app control attached, so the app can't show its picture. Sign in, then click Done.")
                  : inFrame && jobRunning
                    ? t("Hồ sơ đang chạy việc tạo nên khung chỉ để xem — đợi xong hoặc tạm dừng hàng đợi rồi hãy điều khiển.", "This profile is running a job, so the picture is view-only — wait until it finishes or pause the queue before taking control.")
                    : inFrame
                      ? t("Bấm, kéo, cuộn và gõ thẳng vào hình — Chrome vẫn nằm trong app. Bấm ra ngoài hình để thôi gõ. Menu chuột phải hay hộp thoại riêng của Chrome thì dùng Lấy Chrome ra.", "Click, drag, scroll and type straight into the picture — Chrome stays inside the app. Click outside the picture to stop typing. For right-click menus or Chrome's own dialogs, use Take Chrome out.")
                      : t("Hình chụp trực tiếp mỗi giây khi đang xem. Để gõ hoặc bấm, dùng Điều khiển — cửa sổ Chrome thật sẽ hiện lên trước.", "Live picture, refreshed every second while you watch. To type or click, use Control — the real Chrome window comes to the front.")}
              </p>
            </div>
          </div>

          <aside className="scroll-area flex w-[320px] shrink-0 flex-col gap-4">
            <section>
              <h3 className="mb-2 flex items-center justify-between text-[13px] font-medium text-ink-2">
                {t("Tab đang mở", "Open tabs")} {controllable && <span className="tabular text-ink-3">{p.chrome.tabs.length}</span>}
              </h3>
              {p.chrome.tabs.length === 0 ? (
                <p className="rounded-tile bg-canvas-deep/60 px-3.5 py-3 text-[13px] text-ink-3">{plain ? t("Chrome thường — app không xem được tab.", "Plain Chrome — the app can't see its tabs.") : t("Chrome đang tắt — chưa có tab.", "Chrome is closed — no tabs yet.")}</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {p.chrome.tabs.map((tab) => (
                    <li key={tab.id} className={cx("group flex items-center gap-2 rounded-tile pr-1.5 transition-colors", tab.active ? "bg-surface shadow-sm" : "hover:bg-surface/60")}>
                      <button type="button" onClick={() => void run("tab", () => api.activateTab(p.id, tab.id))} aria-current={tab.active || undefined} className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left">
                        <span className={cx("size-1.5 shrink-0 rounded-full", tab.active ? "bg-live" : "bg-idle")} aria-hidden />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-ink">{tab.title || t("Tab mới", "New tab")}</span>
                          <span className="block truncate text-[12px] text-ink-3">{displayUrl(tab.url)}</span>
                        </span>
                      </button>
                      <IconButton label={t(`Đóng tab ${tab.title}`, `Close tab ${tab.title}`)} size="xs" variant="quiet" className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => void run("close", () => api.closeTab(p.id, tab.id))}>
                        <X className="size-3.5" />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}
              {controllable && (
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    openTyped();
                  }}
                >
                  <TextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t("Mở địa chỉ trong tab mới", "Open an address in a new tab")} className="h-9 text-[13px]" spellCheck={false} />
                  <IconButton label={t("Mở tab mới", "Open new tab")} size="sm" variant="secondary" type="submit" disabled={!url.trim() || busy === "url"}>
                    <Plus className="size-4" />
                  </IconButton>
                </form>
              )}
            </section>

            <section className="rounded-tile bg-canvas-deep/60 p-3.5">
              <h3 className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                <Globe2 className="size-4 text-ink-2" aria-hidden /> Proxy
              </h3>
              {p.proxy ? (
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                  <dt className="text-ink-3">{t("Địa chỉ", "Address")}</dt>
                  <dd className="truncate font-mono text-ink">
                    {p.proxy.scheme}://{hostPort(p.proxy)}
                  </dd>
                  {p.proxy.lastCheck?.ok ? (
                    <>
                      <dt className="text-ink-3">IP ra</dt>
                      <dd className="font-mono text-ink">{p.proxy.lastCheck.ip}</dd>
                      <dt className="text-ink-3">{t("Vị trí", "Location")}</dt>
                      <dd className="text-ink">
                        {p.proxy.lastCheck.country} · {p.proxy.lastCheck.timezone}
                      </dd>
                      <dt className="text-ink-3">{t("Độ trễ", "Latency")}</dt>
                      <dd className="text-ink">{formatLatency(p.proxy.lastCheck.latencyMs)}</dd>
                      {running && p.network.applied && (
                        <>
                          <dt className="text-ink-3">Trong Chrome</dt>
                          <dd className="text-ink">
                            {t(describeIdentity(p.network.applied, now))}
                            {mismatch && <span className="mt-0.5 block text-[12px] leading-snug text-warn-ink">{t("Giờ máy", "This PC's time")} {mismatch.machine}{t(", giờ theo IP", ", IP time")} {mismatch.wanted} {t("— khớp khi mở để làm việc.", "— they will match once opened for work.")}</span>}
                          </dd>
                        </>
                      )}
                    </>
                  ) : p.proxy.lastCheck ? (
                    <>
                      <dt className="text-ink-3">{t("Lỗi", "Error")}</dt>
                      <dd className="text-bad-ink">{p.proxy.lastCheck.error}</dd>
                    </>
                  ) : null}
                  <dt className="text-ink-3">{t("Kiểm lúc", "Checked")}</dt>
                  <dd className="text-ink-2">{t(relativeTime(p.proxy.lastCheck?.checkedAt, now))}</dd>
                </dl>
              ) : (
                <p className="mt-1.5 text-[13px] text-warn-ink">{t("Không dùng proxy — Chrome ra Internet bằng IP của máy.", "No proxy — Chrome reaches the internet with this PC's IP.")}</p>
              )}
              {p.proxy && (
                <Button size="sm" variant="secondary" className="mt-3" loading={busy === "proxy"} onClick={() => void run("proxy", () => api.checkProxy({ profileId: p.id }))}>
                  {t("Kiểm lại", "Check again")}
                </Button>
              )}
            </section>

            <section className="rounded-tile bg-canvas-deep/60 p-3.5 text-[13px]">
              <h3 className="font-medium text-ink">{t("Phiên Google", "Google session")}</h3>
              <p className="mt-1 leading-snug text-ink-2">
                {p.session.state === "signed_in"
                  ? t("Có cookie phiên Google trong hồ sơ. Chưa khẳng định Flow dùng được cho tới khi tạo thử.", "Google session cookies are present in this profile. Flow isn't confirmed to work until you try a job.")
                  : p.session.state === "signed_out"
                    ? t("Chưa thấy phiên Google. Anh đăng nhập trong cửa sổ Chrome thật — app không giữ mật khẩu.", "No Google session yet. Sign in in the real Chrome window — the app never keeps your password.")
                    : t("Chưa đọc được phiên — bấm Kiểm phiên.", "Couldn't read the session — click Check session.")}
              </p>
              <p className="mt-1 text-[12px] text-ink-3">{t("Kiểm", "Checked")} {t(relativeTime(p.session.checkedAt, now))}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {!plain && needsSignIn(p) && (running || canStart(p.chrome.state)) && (
                  <Button size="sm" variant="brand" icon={<LogIn className="size-4" />} loading={busy === "signin"} onClick={() => void signIn()} title={signInWith === "plain" ? t("Mở Chrome thường, không gắn điều khiển, để anh tự đăng nhập", "Opens Plain Chrome with no app control attached, so you sign in yourself") : undefined}>
                    {signInWith === "plain" ? t("Đăng nhập (Chrome thường)", "Sign in (Plain Chrome)") : t("Mở trang đăng nhập", "Open sign-in page")}
                  </Button>
                )}
                {!running && p.chrome.state !== "starting" && p.chrome.state !== "stopping" && (
                  <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" />} loading={busy === "session"} onClick={() => void run("session", () => api.refreshSession(p.id))}>
                    {t("Kiểm phiên", "Check session")}
                  </Button>
                )}
              </div>
            </section>

            {controllable && (
              <a href={FLOW_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-1 text-[12px] text-ink-3 hover:text-brand-ink">
                <ExternalLink className="size-3.5" aria-hidden /> {t("Địa chỉ Flow:", "Flow address:")} {displayUrl(FLOW_URL)}
              </a>
            )}
          </aside>
        </div>
      </div>
    </div>,
    document.body,
  );
}
