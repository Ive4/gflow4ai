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

/** "Màn hình" — every running Chrome side by side, like a control room. */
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
          ? { tone: "info", title: t("Bản xem trước không có cửa sổ Chrome thật", "The preview has no real Chrome windows"), body: t(`Trong app, ${n} cửa sổ sẽ được xếp thành lưới trên màn hình.`, `In the app, ${n} windows would be arranged in a grid on your screen.`) }
          : { tone: "ok", title: t(`Đã xếp ${n} cửa sổ Chrome`, `Arranged ${n} Chrome windows`), body: t("Mỗi hồ sơ một ô trên màn hình — anh thao tác trực tiếp trong từng cửa sổ.", "One tile per profile on your screen — you work directly in each window.") },
      );
    });
  const live = snap.profiles.filter((p) => p.chrome.state === "running" || p.chrome.state === "starting");
  // Chrome closed on purpose while Flow makes a video: no picture (it would be stale), only the state and "Mở".
  const resting = snap.profiles.filter((p) => !live.includes(p) && p.chrome.resting);
  const off = snap.profiles.filter((p) => !live.includes(p) && !p.chrome.resting);
  const interval = snap.settings.thumbIntervalSec;

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 px-8 pb-12 pt-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("Màn hình", "Browsers")}</h1>
          <p className="mt-1 text-sm text-ink-2">
            {live.length} {t("Chrome đang mở", "Chrome is open")}{resting.length ? t(` · ${resting.length} đang nghỉ`, ` · ${resting.length} resting`) : ""} · {interval ? t(`cập nhật mỗi ${interval} giây`, `updates every ${interval} s`) : t("đã tắt cập nhật hình (Cài đặt)", "picture updates are off (Settings)")} {t("· bấm một màn để xem lớn và xem các tab", "· click a screen to see it large with its tabs")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {api.tileWindows && live.length > 0 && (
            <Button variant="secondary" icon={<LayoutGrid className="size-4" />} loading={busy === "tile"} onClick={() => void tile()} title={t("Xếp mọi cửa sổ Chrome đang mở thành lưới trên màn hình", "Arrange every open Chrome window in a grid on your screen")}>
              {t("Xếp cửa sổ", "Arrange windows")}
            </Button>
          )}
          <Segmented
          label={t("Cỡ màn", "Tile size")}
          value={size}
          onChange={setSize}
          options={[
            { value: "s", label: t("Nhỏ", "Small") },
            { value: "m", label: t("Vừa", "Medium") },
            { value: "l", label: t("Lớn", "Large") },
          ]}
          />
        </div>
      </header>

      {live.length === 0 ? (
        <div className="glass-card flex flex-col items-center rounded-panel px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-live-soft">
            <MonitorPlay className="size-6 text-brand" aria-hidden />
          </span>
          <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink">{t("Chưa có Chrome nào đang mở", "No Chrome is open yet")}</h2>
          <p className="mt-2 max-w-md text-sm text-ink-2">{t("Mở Chrome cho một vài hồ sơ, màn hình của chúng sẽ hiện ở đây cùng lúc.", "Open Chrome for a few profiles and their screens appear here side by side.")}</p>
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
                  {p.chrome.mode !== "plain" && <span className="tabular shrink-0 rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-ink-2">{p.chrome.tabs.length} tab</span>}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {resting.length > 0 && (
        <section aria-labelledby="screens-resting">
          <h2 id="screens-resting" className="text-[13px] font-medium text-ink-2">
            {t("Chrome đang nghỉ", "Chrome is resting")}
          </h2>
          <p className="mb-3 mt-0.5 text-[12px] text-ink-3">{t("Flow vẫn đang làm video, app hỏi kết quả nhẹ qua mạng. Mở Chrome để xem thì việc quay về theo dõi trong Chrome.", "Flow is still making the video; the app checks for the result over a light connection. Opening Chrome to look moves tracking back into Chrome.")}</p>
          <div className="flex flex-wrap gap-2">
            {resting.map((p) => (
              <OffChip key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}

      {off.length > 0 && (
        <section>
          <h2 className="mb-3 text-[13px] font-medium text-ink-2">{t("Đang tắt", "Closing")}</h2>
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
      {p.chrome.resting && <span className="text-[12px] text-ink-3">{t("Flow đang làm video", "Flow is making the video")}</span>}
      <Button size="sm" variant="ghost" className="h-7 px-2.5" icon={<Play className="size-3.5" />} loading={busy === "start"} disabled={!canStart(p.chrome.state)} onClick={() => void run("start", () => api.startChrome(p.id))}>
        {t("Mở", "Open")}
      </Button>
    </div>
  );
}
