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
      ? t("打开普通 Chrome（不附加应用控制），供你亲自登录 Google", "Opens Plain Chrome with no app control attached, so you sign in to Google yourself")
      : t("在此配置文件的 Chrome 中打开 Google 登录页面", "Opens the Google sign-in page in this profile's Chrome");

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
                {t("在应用内后台运行", "Hidden inside the app")}
              </Pill>
            )}
            {p.flow.credits != null && (
              <Pill tone="brand" icon={<Coins className="size-3" aria-hidden />}>
                <span className="tabular">{t(`${p.flow.credits.toLocaleString("en-US")} 积分`, `${p.flow.credits.toLocaleString("en-US")} ${p.flow.credits === 1 ? "credit" : "credits"}`)}</span>
              </Pill>
            )}
            {p.chrome.resting && !running ? (
              <Pill tone="idle" icon={<EyeOff className="size-3" aria-hidden />}>
                {t("Chrome 休眠中，Flow 正在生成视频", "Chrome resting, Flow is making the video")}
              </Pill>
            ) : (
              (!running || plain) && (
                <Pill tone={plain ? "brand" : chrome.tone} pulse={p.chrome.state === "starting"}>
                  {t(chrome.label)}
                </Pill>
              )
            )}
          </div>
          <p className="mt-1.5 truncate text-[12px] text-ink-3">{p.note ? p.note : running && p.chrome.startedAt ? t(`已打开：${relativeTime(p.chrome.startedAt, now)}`, `Open since ${t(relativeTime(p.chrome.startedAt, now))}`) : t(`上次打开：${relativeTime(p.lastOpenedAt, now)}`, `Last opened: ${t(relativeTime(p.lastOpenedAt, now))}`)}</p>
        </div>
        <Menu
          label={t(`${p.name} 的操作`, `Actions for ${p.name}`)}
          trigger={(triggerProps) => (
            <IconButton label={t("更多操作", "More actions")} size="sm" variant="quiet" {...triggerProps}>
              <MoreHorizontal className="size-4" />
            </IconButton>
          )}
          items={[
            { label: t("编辑配置文件", "Edit profile"), icon: <Pencil className="size-4" />, onSelect: onEdit },
            { label: t("检查代理", "Check proxy"), icon: <ShieldCheck className="size-4" />, onSelect: () => void run("proxy", () => api.checkProxy({ profileId: p.id })), disabled: !p.proxy },
            {
              label: t("检查身份信息", "Check identity"),
              icon: <Fingerprint className="size-4" />,
              onSelect: () => setIdentityOpen(true),
              disabled: !controllable,
              hint: controllable ? t("网站可见的 IP、国家/地区、时间、语言和 WebRTC", "The IP, country, time, language and WebRTC that websites see") : plain ? t("登录完成后点击“完成”，以工作模式打开后再检查", "Finish signing in, click Done, open to work, then check") : t("请先打开 Chrome", "Open Chrome first"),
            },
            {
              label: t("检查 Google 会话", "Check Google session"),
              icon: <RefreshCw className="size-4" />,
              onSelect: () => void run("session", () => api.refreshSession(p.id)),
              disabled: plain || p.chrome.state === "starting" || p.chrome.state === "stopping",
              hint: plain ? t("登录完成后点击“完成” — 普通 Chrome 关闭后应用会自动读取会话", "Finish signing in, then click Done — the app reads the session once Plain Chrome closes") : undefined,
            },
            { label: signInWith === "plain" ? t("登录 Google（普通 Chrome）", "Sign in to Google (Plain Chrome)") : t("打开 Google 登录页", "Open the Google sign-in page"), icon: <LogIn className="size-4" />, onSelect: () => void signIn(), disabled: !(canStart(p.chrome.state) || running) },
            { label: t("删除配置文件", "Delete profile"), icon: <Trash2 className="size-4" />, onSelect: onDelete, danger: true, disabled: !canDelete(p.chrome.state), hint: canDelete(p.chrome.state) ? undefined : t("删除前请先关闭 Chrome", "Close Chrome before deleting") },
          ]}
        />
      </header>

      <LiveFrame
        profile={p}
        onOpen={controllable ? onView : undefined}
        action={
          // The footer already offers "置前 Chrome 窗口" for a plain Chrome.
          plain ? false : p.chrome.state === "error" ? (
            <Button size="sm" variant="secondary" onClick={onEdit} icon={<Pencil className="size-3.5" />}>
              {p.proxy?.lastCheck?.ok === false || /proxy/i.test(p.chrome.error ?? "") ? t("修改代理", "Fix proxy") : t("编辑配置文件", "Edit profile")}
            </Button>
          ) : canStart(p.chrome.state) ? (
            <Button size="sm" variant="secondary" loading={busy === "start"} onClick={() => void start()} icon={<Play className="size-3.5" />}>
              {t("打开 Chrome", "Open Chrome")}
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-tile bg-canvas-deep/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <Globe2 className="size-3.5" aria-hidden />
            {t("代理", "Proxy")}
          </div>
          {p.proxy ? (
            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-ink" title={`${p.proxy.scheme}://${hostPort(p.proxy)}`}>
              <span className={cx("size-1.5 shrink-0 rounded-full", check ? (check.ok ? "bg-ok" : "bg-bad") : "bg-idle")} aria-hidden />
              <span className="truncate">{check ? (check.ok ? `${check.countryCode} · ${formatLatency(check.latencyMs)}` : t("连接失败", "Connection error")) : t(`${p.proxy.scheme} · 未检查`, `${p.proxy.scheme} · not checked`)}</span>
              {busy === "proxy" && <RefreshCw className="size-3 animate-spin text-ink-3" aria-hidden />}
            </div>
          ) : (
            <div className="mt-0.5 text-[13px] font-medium text-warn-ink">{t("无代理 · 本机 IP", "No proxy · this PC's IP")}</div>
          )}
        </div>
        <div className="rounded-tile bg-canvas-deep/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <PanelsTopLeft className="size-3.5" aria-hidden />
            {controllable ? t(`${p.chrome.tabs.length} 个标签页`, `${p.chrome.tabs.length} ${p.chrome.tabs.length === 1 ? "tab" : "tabs"}`) : t("标签页", "Tab")}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-medium text-ink" title={activeTab?.title}>
            {activeTab ? activeTab.title : plain ? <span className="text-ink-3" title={t("应用未附加控制，因此无法查看普通 Chrome 的标签页", "The app is not attached to Plain Chrome, so it can't see its tabs")}>{t("不可见", "Not visible")}</span> : <span className="text-ink-3">—</span>}
          </div>
        </div>
      </div>

      {running && p.network.applied && (
        <div className="-mt-1.5 flex flex-col gap-1 px-1 text-[12px]">
          <p className="flex items-center gap-1.5 truncate text-ink-2" title={t("网站在此 Chrome 中看到的时间和语言", "The time and language websites see in this Chrome")}>
            <Clock3 className="size-3.5 shrink-0 text-ink-3" aria-hidden />
            <span className="truncate">{t(describeIdentity(p.network.applied, now))}</span>
          </p>
          {mismatch && (
            <p className="leading-snug text-warn-ink">
              {t(`本机时间 ${mismatch.machine} 与代理 IP 时间 ${mismatch.wanted} 不一致。普通 Chrome 无法修改时钟；以工作模式打开后时间将自动匹配 IP。`, `This PC's time ${mismatch.machine} differs from the IP's time ${mismatch.wanted}. Plain Chrome can't change its clock; once opened for work, the time will match the IP.`)}
            </p>
          )}
          {drift && (
            <p className="leading-snug text-warn-ink">
              {t("代理 IP 刚切换国家/地区：", "The proxy IP just changed country:")} {drift.from} → {drift.toName ? `${drift.toName} (${drift.to})` : drift.to}{t("。Google 可能检测到账号“跨区跳转” — 建议重新登录或改用静态代理。", ". Google may see the account “jump countries” — consider signing in again or switching to a static proxy.")}
            </p>
          )}
        </div>
      )}

      <footer className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {plain ? (
            <>
              <Button size="sm" variant="brand" icon={<Check className="size-4" />} loading={busy === "finish"} onClick={() => void finish()} title={t("关闭普通 Chrome（保留登录状态）并检查会话；Chrome 将保持关闭以节省资源，有任务时自动重新打开", "Close Plain Chrome (keeps your sign-in) and check the session; Chrome stays closed and reopens when there is work")}>
                {t("完成", "Done")}
              </Button>
              <Button size="sm" variant="secondary" icon={<MousePointerClick className="size-4" />} loading={busy === "focus"} onClick={() => void run("focus", () => api.focusChrome(p.id))} title={t("将普通 Chrome 窗口置前以便登录", "Bring the Plain Chrome window to the front so you can sign in")}>
                {t("置前 Chrome 窗口", "Bring Chrome forward")}
              </Button>
            </>
          ) : running ? (
            <>
              <Button size="sm" variant="secondary" icon={<Eye className="size-4" />} onClick={onView}>
                {t("查看画面", "View screen")}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<MousePointerClick className="size-4" />}
                loading={busy === "focus"}
                onClick={() => void run("focus", () => api.focusChrome(p.id))}
                title={p.chrome.parked ? t("将 Chrome 窗口移到桌面上以便直接操作；完成后点击“收回应用”", "Move the Chrome window onto your screen to use it directly; click Back into app when done") : t("将真实 Chrome 窗口置前以便操作", "Bring the real Chrome window to the front so you can use it")}
              >
                {p.chrome.parked ? t("弹出 Chrome", "Take Chrome out") : t("控制", "Control")}
              </Button>
              {!p.chrome.parked && (
                <IconButton label={t("将 Chrome 收回应用（仍可在此查看实时画面）", "Put Chrome back into the app (you can still watch it here)")} size="sm" variant="secondary" disabled={busy === "park"} onClick={() => void run("park", () => api.parkChrome(p.id))}>
                  <Minimize2 className="size-4" />
                </IconButton>
              )}
              {p.session.state === "signed_out" && (
                <Button size="sm" variant="brand" icon={<LogIn className="size-4" />} loading={busy === "signin"} onClick={() => void signIn()} title={signInWith === "plain" ? t("关闭当前 Chrome 并打开普通 Chrome 以便你亲自登录", "Close this Chrome and open Plain Chrome so you can sign in yourself") : signInHint}>
                  {t("登录", "Sign in")}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button size="sm" variant="primary" icon={<Play className="size-3.5" />} loading={busy === "start" || (p.chrome.state === "starting" && p.chrome.mode !== "plain")} disabled={!canStart(p.chrome.state)} onClick={() => void start()}>
                {p.chrome.state === "error" ? t("重试打开", "Try opening again") : t("打开 Chrome", "Open Chrome")}
              </Button>
              {needsSignIn(p) && (canStart(p.chrome.state) || p.chrome.mode === "plain") && (
                <Button size="sm" variant="secondary" icon={<LogIn className="size-4" />} loading={busy === "signin" || (p.chrome.state === "starting" && p.chrome.mode === "plain")} disabled={!canStart(p.chrome.state)} onClick={() => void signIn()} title={signInHint}>
                  {t("登录 Google", "Sign in to Google")}
                </Button>
              )}
            </>
          )}
        </div>
        {running && (
          <IconButton className="shrink-0" label={plain ? t("关闭普通 Chrome", "Close Plain Chrome") : t("关闭 Chrome", "Close Chrome")} size="sm" variant="quiet" disabled={!canStop(p.chrome.state) || busy === "stop"} onClick={() => void run("stop", () => api.stopChrome(p.id))}>
            <Power className="size-4" />
          </IconButton>
        )}
      </footer>
      <IdentityDialog profile={p} open={identityOpen} onClose={() => setIdentityOpen(false)} />
    </article>
  );
}
