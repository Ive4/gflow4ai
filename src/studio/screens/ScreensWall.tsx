import { useStudioText } from "../ui/Locale";
import { LayoutGrid, MonitorPlay, Play } from "lucide-react";
import { useState } from "react";
import type { Profile, Snapshot } from "../api";
import { toast, useAction, useApi } from "../context";
import { canStart, isControllable, profileSummary } from "../domain/profile";
import { Avatar } from "../ui/Avatar";
import { LiveFrame } from "../ui/LiveFrame";
import { Button, cx, Segmented } from "../ui/primitives";

type Size = "s" | "m" | "l";
const GRID: Record<Size, string> = {
  s: "grid-cols-[repeat(auto-fill,minmax(240px,1fr))]",
  m: "grid-cols-[repeat(auto-fill,minmax(360px,1fr))]",
  l: "grid-cols-[repeat(auto-fill,minmax(520px,1fr))]",
};

/** "浏览器" — every running Chrome side by side, like a control room. */
export function ScreensWall({ snap, onView }: { snap: Snapshot; onView: (p: Profile) => void }) {
  const t = useStudioText();
  const [size, setSize] = useState<Size>("m");
  const api = useApi();
  const { busy, run } = useAction();
  const tile = () =>
    run("tile", async () => {
      const n = await api.tileWindows!();
      toast(
        snap.env.mode === "demo"
          ? { tone: "info", title: t("网页预览版没有真实 Chrome 窗口", "The preview has no real Chrome windows"), body: t(`在桌面应用中，${n} 个窗口将自动平铺在屏幕上。`, `In the app, ${n} windows would be arranged in a grid on your screen.`) }
          : { tone: "ok", title: t(`已平铺 ${n} 个 Chrome 窗口`, `Arranged ${n} Chrome windows`), body: t("每个配置文件占一格 — 你可以直接在各窗口中操作。", "One tile per profile on your screen — you work directly in each window.") },
      );
    });
  const live = snap.profiles.filter((p) => p.chrome.state === "running" || p.chrome.state === "starting");
  // Chrome closed on purpose while Flow makes a video: no picture (it would be stale), only the state and "打开".
  const resting = snap.profiles.filter((p) => !live.includes(p) && p.chrome.resting);
  const off = snap.profiles.filter((p) => !live.includes(p) && !p.chrome.resting);
  const interval = snap.settings.thumbIntervalSec;

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 px-8 pb-12 pt-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("浏览器", "Browsers")}</h1>
          <p className="mt-1 text-sm text-ink-2">
            {t(`${live.length} 个 Chrome 运行中`, `${live.length} Chrome open`)}{resting.length ? t(` · ${resting.length} 个休眠中`, ` · ${resting.length} resting`) : ""} · {interval ? t(`每 ${interval} 秒刷新`, `updates every ${interval} s`) : t("画面刷新已关闭（设置）", "picture updates are off (Settings)")} {t("· 点击任意画面查看大图与标签页", "· click a screen to see it large with its tabs")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {api.tileWindows && live.length > 0 && (
            <Button variant="secondary" icon={<LayoutGrid className="size-4" />} loading={busy === "tile"} onClick={() => void tile()} title={t("将所有已打开的 Chrome 窗口在屏幕上平铺排列", "Arrange every open Chrome window in a grid on your screen")}>
              {t("平铺窗口", "Arrange windows")}
            </Button>
          )}
          <Segmented
          label={t("画面尺寸", "Tile size")}
          value={size}
          onChange={setSize}
          options={[
            { value: "s", label: t("小", "Small") },
            { value: "m", label: t("中", "Medium") },
            { value: "l", label: t("大", "Large") },
          ]}
          />
        </div>
      </header>

      {live.length === 0 ? (
        <div className="glass-card flex flex-col items-center rounded-panel px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-live-soft">
            <MonitorPlay className="size-6 text-brand" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">{t("暂无运行中的 Chrome", "No Chrome is open yet")}</h2>
          <p className="mt-2 max-w-md text-sm text-ink-2">{t("为几个配置文件打开 Chrome 后，它们的实时画面会并排显示在这里。", "Open Chrome for a few profiles and their screens appear here side by side.")}</p>
        </div>
      ) : (
        <div className={cx("grid gap-4", GRID[size])}>
          {live.map((p) => {
            const tab = p.chrome.tabs.find((t) => t.active);
            const st = profileSummary(p);
            return (
              <div key={p.id} className="glass-card group flex flex-col gap-2.5 rounded-[20px] p-2.5">
                <LiveFrame profile={p} onOpen={isControllable(p) ? () => onView(p) : undefined} rounded="rounded-[14px]" />
                <button type="button" onClick={() => onView(p)} className="flex items-center gap-2.5 rounded-[12px] px-1.5 pb-1 text-left">
                  <Avatar index={p.avatar} size={30} tone={st.tone === "idle" ? null : st.tone} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{p.name}</span>
                    <span className="block truncate text-[12px] text-ink-3">{tab ? tab.title : t(st.label)}</span>
                  </span>
                  {p.chrome.mode !== "plain" && <span className="tabular shrink-0 rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-ink-2">{t(`${p.chrome.tabs.length} 个标签页`, `${p.chrome.tabs.length} ${p.chrome.tabs.length === 1 ? "tab" : "tabs"}`)}</span>}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {resting.length > 0 && (
        <section aria-labelledby="screens-resting">
          <h2 id="screens-resting" className="text-[13px] font-medium text-ink-2">
            {t("休眠中的 Chrome", "Chrome is resting")}
          </h2>
          <p className="mb-3 mt-0.5 text-[12px] text-ink-3">{t("Flow 仍在生成视频，应用通过轻量连接轮询结果。如果你打开 Chrome 查看，跟踪将切回 Chrome 内进行。", "Flow is still making the video; the app checks for the result over a light connection. Opening Chrome to look moves tracking back into Chrome.")}</p>
          <div className="flex flex-wrap gap-2">
            {resting.map((p) => (
              <OffChip key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}

      {off.length > 0 && (
        <section>
          <h2 className="mb-3 text-[13px] font-medium text-ink-2">{t("已关闭", "Closed")}</h2>
          <div className="flex flex-wrap gap-2">
            {off.map((p) => (
              <OffChip key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function OffChip({ profile: p }: { profile: Profile }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  return (
    <div className="glass-card flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-1.5">
      <Avatar index={p.avatar} size={30} tone={p.chrome.state === "error" ? "bad" : null} />
      <span className="max-w-[160px] truncate text-[13px] font-medium text-ink">{p.name}</span>
      {p.chrome.resting && <span className="text-[12px] text-ink-3">{t("Flow 正在生成视频", "Flow is making the video")}</span>}
      <Button size="sm" variant="ghost" className="h-7 px-2.5" icon={<Play className="size-3.5" />} loading={busy === "start"} disabled={!canStart(p.chrome.state)} onClick={() => void run("start", () => api.startChrome(p.id))}>
        {t("打开", "Open")}
      </Button>
    </div>
  );
}
