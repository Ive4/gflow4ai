import { useStudioText } from "../ui/Locale";
import { useState } from "react";
import { Check, Clock3, Coins, EyeOff, Fingerprint, Minimize2, Eye, Globe2, LogIn, MoreHorizontal, MousePointerClick, Pencil, Play, Power, RefreshCw, ShieldCheck, Trash2, PanelsTopLeft } from "lucide-react";
import type { Profile } from "../api";
import { useAction, useApi, useNow } from "../context";
import { formatLatency, relativeTime } from "../domain/format";
import { canDelete, canStart, canStop, chromeChip, isControllable, needsSignIn, sessionChip } from "../domain/profile";
import { hostPort } from "../domain/proxy";
import { clockMismatch, countryDrift, describeIdentity } from "../domain/network";
import { Avatar } from "../ui/Avatar";
import { LiveFrame } from "../ui/LiveFrame";
import { Button, cx, IconButton, Menu, Pill } from "../ui/primitives";
import { useSignIn } from "./useSignIn";
import { IdentityDialog } from "./IdentityDialog";

export function ProfileCard({ profile: p, onView, onEdit, onDelete, highlighted }: { profile: Profile; onView: () => void; onEdit: () => void; onDelete: () => void; highlighted?: boolean }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const { mode: signInWith, signIn, finish } = useSignIn(p, run);
  const now = useNow(15000);
  const session = sessionChip(p.session.state);
  const chrome = chromeChip(p.chrome.state, p.chrome.mode);
  const running = p.chrome.state === "running";
  const plain = running && p.chrome.mode === "plain";
  const controllable = isControllable(p);
  const activeTab = p.chrome.tabs.find((t) => t.active);
  const check = p.proxy?.lastCheck;
  const mismatch = plain ? clockMismatch(p.network.applied, now) : null;
  const drift = running ? countryDrift(p.network.applied, check ?? null) : null;
  const signInHint =
    signInWith === "plain"
      ? t("Mở Chrome thường, không gắn điều khiển của app, để anh tự đăng nhập Google", "Opens Plain Chrome with no app control attached, so you sign in to Google yourself")
      : t("Mở trang đăng nhập Google trong Chrome của hồ sơ", "Opens the Google sign-in page in this profile's Chrome");

  const start = () => run("start", () => api.startChrome(p.id));
  const [identityOpen, setIdentityOpen] = useState(false);

  return (
    <article
      id={`profile-${p.id}`}
      aria-label={p.name}
      className={cx("glass-card flex flex-col gap-4 rounded-panel p-5 transition-shadow duration-300", highlighted && "shadow-[0_0_0_2px_var(--color-brand),var(--shadow-float)]")}
    >
      <header className="flex items-start gap-3.5">
        <Avatar index={p.avatar} size={56} tone={running ? "live" : p.chrome.state === "error" ? "bad" : null} pulse={running} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold tracking-tight text-ink" title={p.name}>
            {p.name}
          </h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Pill tone={session.tone}>{t(session.label)}</Pill>
            {running && p.chrome.parked && (
              <Pill tone="idle" icon={<EyeOff className="size-3" aria-hidden />}>
                {t("Chạy ẩn trong app", "Hidden inside the app")}
              </Pill>
            )}
            {p.flow.credits != null && (
              <Pill tone="brand" icon={<Coins className="size-3" aria-hidden />}>
                <span className="tabular">{t(`${p.flow.credits.toLocaleString("vi-VN")} credit`)}</span>
              </Pill>
            )}
            {p.chrome.resting && !running ? (
              <Pill tone="idle" icon={<EyeOff className="size-3" aria-hidden />}>
                {t("Chrome nghỉ, Flow đang làm video", "Chrome resting, Flow is making the video")}
              </Pill>
            ) : (
              (!running || plain) && (
                <Pill tone={plain ? "brand" : chrome.tone} pulse={p.chrome.state === "starting"}>
                  {t(chrome.label)}
                </Pill>
              )
            )}
          </div>
          <p className="mt-1.5 truncate text-[12px] text-ink-3">{p.note ? p.note : running && p.chrome.startedAt ? t(`Mở từ ${relativeTime(p.chrome.startedAt, now)}`, `Open since ${t(relativeTime(p.chrome.startedAt, now))}`) : t(`Mở lần cuối: ${relativeTime(p.lastOpenedAt, now)}`, `Last opened: ${t(relativeTime(p.lastOpenedAt, now))}`)}</p>
        </div>
        <Menu
          label={t(`Thao tác cho ${p.name}`, `Actions for ${p.name}`)}
          trigger={(triggerProps) => (
            <IconButton label={t("Thêm thao tác", "More actions")} size="sm" variant="quiet" {...triggerProps}>
              <MoreHorizontal className="size-4" />
            </IconButton>
          )}
          items={[
            { label: t("Sửa hồ sơ", "Edit profile"), icon: <Pencil className="size-4" />, onSelect: onEdit },
            { label: t("Kiểm proxy", "Check proxy"), icon: <ShieldCheck className="size-4" />, onSelect: () => void run("proxy", () => api.checkProxy({ profileId: p.id })), disabled: !p.proxy },
            {
              label: t("Kiểm danh tính", "Check identity"),
              icon: <Fingerprint className="size-4" />,
              onSelect: () => setIdentityOpen(true),
              disabled: !controllable,
              hint: controllable ? t("IP, nước, giờ, ngôn ngữ và WebRTC mà trang web thấy", "The IP, country, time, language and WebRTC that websites see") : plain ? t("Đăng nhập xong bấm Xong, mở để làm việc rồi kiểm", "Finish signing in, click Done, open to work, then check") : t("Mở Chrome trước", "Open Chrome first"),
            },
            {
              label: t("Kiểm phiên Google", "Check Google session"),
              icon: <RefreshCw className="size-4" />,
              onSelect: () => void run("session", () => api.refreshSession(p.id)),
              disabled: plain || p.chrome.state === "starting" || p.chrome.state === "stopping",
              hint: plain ? t("Đăng nhập xong rồi bấm Xong — app đọc phiên khi Chrome thường đóng", "Finish signing in, then click Done — the app reads the session once Plain Chrome closes") : undefined,
            },
            { label: signInWith === "plain" ? t("Đăng nhập Google (Chrome thường)", "Sign in to Google (Plain Chrome)") : t("Mở trang đăng nhập Google", "Open the Google sign-in page"), icon: <LogIn className="size-4" />, onSelect: () => void signIn(), disabled: !(canStart(p.chrome.state) || running) },
            { label: t("Xoá hồ sơ", "Delete profile"), icon: <Trash2 className="size-4" />, onSelect: onDelete, danger: true, disabled: !canDelete(p.chrome.state), hint: canDelete(p.chrome.state) ? undefined : t("Đóng Chrome trước khi xoá", "Close Chrome before deleting") },
          ]}
        />
      </header>

      <LiveFrame
        profile={p}
        onOpen={controllable ? onView : undefined}
        action={
          // The footer already offers "Đưa Chrome lên" for a plain Chrome.
          plain ? false : p.chrome.state === "error" ? (
            <Button size="sm" variant="secondary" onClick={onEdit} icon={<Pencil className="size-3.5" />}>
              {p.proxy?.lastCheck?.ok === false || /proxy/i.test(p.chrome.error ?? "") ? t("Sửa proxy", "Fix proxy") : t("Sửa hồ sơ", "Edit profile")}
            </Button>
          ) : canStart(p.chrome.state) ? (
            <Button size="sm" variant="secondary" loading={busy === "start"} onClick={() => void start()} icon={<Play className="size-3.5" />}>
              {t("Mở Chrome", "Open Chrome")}
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-tile bg-canvas-deep/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <Globe2 className="size-3.5" aria-hidden />
            Proxy
          </div>
          {p.proxy ? (
            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-ink" title={`${p.proxy.scheme}://${hostPort(p.proxy)}`}>
              <span className={cx("size-1.5 shrink-0 rounded-full", check ? (check.ok ? "bg-ok" : "bg-bad") : "bg-idle")} aria-hidden />
              <span className="truncate">{check ? (check.ok ? `${check.countryCode} · ${formatLatency(check.latencyMs)}` : t("Lỗi kết nối", "Connection error")) : t(`${p.proxy.scheme} · chưa kiểm`, `${p.proxy.scheme} · not checked`)}</span>
              {busy === "proxy" && <RefreshCw className="size-3 animate-spin text-ink-3" aria-hidden />}
            </div>
          ) : (
            <div className="mt-0.5 text-[13px] font-medium text-warn-ink">{t("Không proxy · IP máy", "No proxy · this PC's IP")}</div>
          )}
        </div>
        <div className="rounded-tile bg-canvas-deep/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <PanelsTopLeft className="size-3.5" aria-hidden />
            {controllable ? `${p.chrome.tabs.length} tab` : "Tab"}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-medium text-ink" title={activeTab?.title}>
            {activeTab ? activeTab.title : plain ? <span className="text-ink-3" title={t("App không gắn điều khiển nên không thấy tab của Chrome thường", "The app is not attached to Plain Chrome, so it can't see its tabs")}>{t("Không xem được", "Not visible")}</span> : <span className="text-ink-3">—</span>}
          </div>
        </div>
      </div>

      {running && p.network.applied && (
        <div className="-mt-1.5 flex flex-col gap-1 px-1 text-[12px]">
          <p className="flex items-center gap-1.5 truncate text-ink-2" title={t("Giờ và ngôn ngữ trang web thấy trong Chrome này", "The time and language websites see in this Chrome")}>
            <Clock3 className="size-3.5 shrink-0 text-ink-3" aria-hidden />
            <span className="truncate">{t(describeIdentity(p.network.applied, now))}</span>
          </p>
          {mismatch && (
            <p className="leading-snug text-warn-ink">
              {t("Giờ máy", "This PC's time")} {mismatch.machine} {t("khác giờ theo IP", "differs from the IP's time")} {mismatch.wanted}{t(". Chrome thường không đổi được giờ; khi mở để làm việc, giờ sẽ khớp IP.", ". Plain Chrome can't change its clock; once opened for work, the time will match the IP.")}
            </p>
          )}
          {drift && (
            <p className="leading-snug text-warn-ink">
              {t("IP proxy vừa đổi nước:", "The proxy IP just changed country:")} {drift.from} → {drift.toName ? `${drift.toName} (${drift.to})` : drift.to}{t(". Google có thể thấy tài khoản “nhảy nước” — cân nhắc đăng nhập lại hoặc đổi proxy cố định.", ". Google may see the account “jump countries” — consider signing in again or switching to a static proxy.")}
            </p>
          )}
        </div>
      )}

      <footer className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {plain ? (
            <>
              <Button size="sm" variant="brand" icon={<Check className="size-4" />} loading={busy === "finish"} onClick={() => void finish()} title={t("Đóng Chrome thường (lưu đăng nhập) và kiểm phiên; Chrome tắt cho nhẹ máy, app tự mở lại khi có việc", "Close Plain Chrome (keeps your sign-in) and check the session; Chrome stays closed and reopens when there is work")}>
                {t("Xong", "Done")}
              </Button>
              <Button size="sm" variant="secondary" icon={<MousePointerClick className="size-4" />} loading={busy === "focus"} onClick={() => void run("focus", () => api.focusChrome(p.id))} title={t("Đưa cửa sổ Chrome thường lên trước để anh đăng nhập", "Bring the Plain Chrome window to the front so you can sign in")}>
                {t("Đưa Chrome lên", "Bring Chrome forward")}
              </Button>
            </>
          ) : running ? (
            <>
              <Button size="sm" variant="secondary" icon={<Eye className="size-4" />} onClick={onView}>
                {t("Xem màn hình", "View screen")}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<MousePointerClick className="size-4" />}
                loading={busy === "focus"}
                onClick={() => void run("focus", () => api.focusChrome(p.id))}
                title={p.chrome.parked ? t("Đưa cửa sổ Chrome ra màn hình để anh thao tác; xong bấm Cất vào app", "Move the Chrome window onto your screen to use it directly; click Back into app when done") : t("Đưa cửa sổ Chrome thật lên trước để anh thao tác", "Bring the real Chrome window to the front so you can use it")}
              >
                {p.chrome.parked ? t("Lấy Chrome ra", "Take Chrome out") : t("Điều khiển", "Control")}
              </Button>
              {!p.chrome.parked && (
                <IconButton label={t("Cất Chrome vào app (vẫn xem được ở đây)", "Put Chrome back into the app (you can still watch it here)")} size="sm" variant="secondary" disabled={busy === "park"} onClick={() => void run("park", () => api.parkChrome(p.id))}>
                  <Minimize2 className="size-4" />
                </IconButton>
              )}
              {p.session.state === "signed_out" && (
                <Button size="sm" variant="brand" icon={<LogIn className="size-4" />} loading={busy === "signin"} onClick={() => void signIn()} title={signInWith === "plain" ? t("Đóng Chrome này rồi mở Chrome thường để anh tự đăng nhập", "Close this Chrome and open Plain Chrome so you can sign in yourself") : signInHint}>
                  {t("Đăng nhập", "Sign in")}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button size="sm" variant="primary" icon={<Play className="size-3.5" />} loading={busy === "start" || (p.chrome.state === "starting" && p.chrome.mode !== "plain")} disabled={!canStart(p.chrome.state)} onClick={() => void start()}>
                {p.chrome.state === "error" ? t("Thử mở lại", "Try opening again") : t("Mở Chrome", "Open Chrome")}
              </Button>
              {needsSignIn(p) && (canStart(p.chrome.state) || p.chrome.mode === "plain") && (
                <Button size="sm" variant="secondary" icon={<LogIn className="size-4" />} loading={busy === "signin" || (p.chrome.state === "starting" && p.chrome.mode === "plain")} disabled={!canStart(p.chrome.state)} onClick={() => void signIn()} title={signInHint}>
                  {t("Đăng nhập Google", "Sign in to Google")}
                </Button>
              )}
            </>
          )}
        </div>
        {running && (
          <IconButton className="shrink-0" label={plain ? t("Đóng Chrome thường", "Close Plain Chrome") : t("Đóng Chrome", "Close Chrome")} size="sm" variant="quiet" disabled={!canStop(p.chrome.state) || busy === "stop"} onClick={() => void run("stop", () => api.stopChrome(p.id))}>
            <Power className="size-4" />
          </IconButton>
        )}
      </footer>
      <IdentityDialog profile={p} open={identityOpen} onClose={() => setIdentityOpen(false)} />
    </article>
  );
}
