import { BookOpen, FolderHeart, ListVideo, MonitorPlay, PanelLeftClose, PanelLeftOpen, Settings as SettingsIcon, Sparkles, UserRound, Users } from "lucide-react";
import type { Profile } from "../api";
import { profileSummary } from "../domain/profile";
import type { ScreenId } from "../nav";
import { Avatar } from "../ui/Avatar";
import { LogoMark } from "../ui/Logo";
import { SidebarCredit } from "../ui/MakerCredit";
import { cx, IconButton } from "../ui/primitives";
import { useStudioText } from '../ui/Locale';

export type { ScreenId } from "../nav";

export const NAV: { id: ScreenId; label: string; en: string; icon: typeof Users; key: string }[] = [
  { id: "studio", label: "工作室", en: "Studio", icon: Sparkles, key: "1" },
  { id: "queue", label: "队列", en: "Queue", icon: ListVideo, key: "2" },
  { id: "library", label: "素材库", en: "Library", icon: FolderHeart, key: "3" },
  { id: "characters", label: "角色", en: "Characters", icon: UserRound, key: "4" },
  { id: "profiles", label: "配置文件", en: "Profiles", icon: Users, key: "5" },
  { id: "screens", label: "浏览器", en: "Browsers", icon: MonitorPlay, key: "6" },
  { id: "settings", label: "设置", en: "Settings", icon: SettingsIcon, key: "7" },
  { id: "guide", label: "指南", en: "Guide", icon: BookOpen, key: "8" },
];

export function Sidebar({
  screen,
  onNavigate,
  profiles,
  activeJobs = 0,
  characters = 0,
  outputs = 0,
  collapsed,
  onToggle,
  onPickProfile,
}: {
  screen: ScreenId;
  onNavigate: (s: ScreenId) => void;
  profiles: Profile[];
  /** Queued + running jobs (badge on the queue item). */
  activeJobs?: number;
  characters?: number;
  outputs?: number;
  collapsed: boolean;
  onToggle: () => void;
  onPickProfile: (p: Profile) => void;
}) {
  const t = useStudioText();
  const live = profiles.filter((p) => p.chrome.state === "running");
  const counts: Partial<Record<ScreenId, number>> = { profiles: profiles.length, queue: activeJobs, screens: live.length, characters, library: outputs };
  // Running profiles first, then the rest (S02 concept), at most 8.
  const ordered = [...live, ...profiles.filter((p) => p.chrome.state !== "running")];
  const shown = ordered.slice(0, 8);
  const more = profiles.length - shown.length;

  return (
    <nav aria-label={t("主导航", "Main navigation")} className={cx("glass relative z-20 m-3 mr-0 flex shrink-0 flex-col rounded-panel pt-3 transition-[width] duration-200 ease-out", collapsed ? "w-[76px] items-center" : "w-[256px]")}>
      <div className={cx("drag flex h-12 items-center gap-2.5", collapsed ? "justify-center px-2" : "px-5")}>
        <LogoMark size={32} />
        {!collapsed && (
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-base font-semibold text-ink">GFlow4AI</span>
            <span className="block text-[11px] font-medium text-ink-3">for AI Agents</span>
          </span>
        )}
      </div>

      <ul className={cx("mt-4 flex flex-col gap-1", collapsed ? "items-center px-2" : "px-3")}>
        {NAV.map((n) => {
          const on = screen === n.id;
          const Icon = n.icon;
          const count = counts[n.id];
          const liveBadge = n.id === "screens" || n.id === "queue";
          return (
            <li key={n.id} className={collapsed ? "" : "w-full"}>
              <button
                type="button"
                onClick={() => onNavigate(n.id)}
                aria-current={on ? "page" : undefined}
                aria-label={collapsed ? t(n.label, n.en) : undefined}
                aria-keyshortcuts={`Control+${n.key}`}
                title={collapsed ? `${t(n.label, n.en)} (Ctrl+${n.key})` : `Ctrl+${n.key}`}
                className={cx(
                  "relative flex h-11 items-center gap-3 rounded-[14px] text-sm transition-colors duration-150",
                  collapsed ? "w-11 justify-center" : "w-full px-3.5",
                  on ? "bg-brand-soft font-semibold text-brand-ink shadow-sm" : "text-ink-2 hover:bg-surface/60 hover:text-ink",
                )}
              >
                <Icon className={cx("size-[19px] shrink-0", on && n.id === "studio" && "text-brand")} aria-hidden />
                {!collapsed && <span className="flex-1 text-left">{t(n.label, n.en)}</span>}
                {!collapsed && count != null && count > 0 && (
                  <span className={cx("tabular min-w-6 rounded-full px-2 py-0.5 text-center text-[11px] font-semibold", liveBadge ? "bg-live-soft text-brand-ink" : "bg-ink/6 text-ink-2")}>{count}</span>
                )}
                {collapsed && liveBadge && count != null && count > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-live" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={cx("mt-5 h-px bg-line", collapsed ? "mx-3 w-10" : "mx-5")} />

      <div className={cx("scroll-area mt-4 min-h-0 flex-1 overflow-x-hidden", collapsed ? "px-2" : "px-3")}>
        {!collapsed && <div className="mb-2 px-2 text-[13px] font-medium text-ink-2">{live.length ? t(`运行中的配置文件 · ${live.length}`, `Active profiles · ${live.length}`) : t("配置文件", "Profiles")}</div>}
        {profiles.length === 0 && !collapsed && <p className="px-2 py-1 text-[13px] text-ink-3">{t("暂无配置文件", "No profiles yet")}</p>}
        <ul className={cx("flex flex-col", collapsed ? "items-center gap-2" : "gap-0.5")}>
          {shown.map((p) => {
            const st = profileSummary(p);
            return (
              <li key={p.id} className="w-full">
                <button
                  type="button"
                  onClick={() => onPickProfile(p)}
                  title={collapsed ? `${p.name} — ${t(st.label)}` : undefined}
                  aria-label={`${p.name} — ${t(st.label)}`}
                  className={cx("flex w-full items-center gap-3 rounded-[14px] py-1.5 text-left transition-colors hover:bg-surface/60", collapsed ? "justify-center px-0" : "px-2")}
                >
                  <Avatar index={p.avatar} size={40} tone={st.tone === "idle" ? null : st.tone} pulse={p.chrome.state === "running"} />
                  {!collapsed && (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                      <span className="block truncate text-[12px] text-ink-2">{t(st.label)}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {more > 0 && (
          <button type="button" onClick={() => onNavigate("profiles")} className={cx("mt-1 rounded-[14px] py-1.5 text-[13px] font-medium text-ink-2 hover:bg-surface/60", collapsed ? "w-11" : "w-full px-2 text-left")}>
            +{more} {t("个配置文件", "profiles")}
          </button>
        )}
      </div>

      <SidebarCredit collapsed={collapsed} />

      <div className={cx("flex items-center gap-2 pb-4 pt-2", collapsed ? "justify-center" : "px-5")}>
        {!collapsed && <p className="flex-1 text-[12px] leading-snug text-ink-3">{t("每个配置文件独立 Chrome、独立代理，互不干扰。", "One profile, one Chrome, one proxy. Your own world.")}</p>}
        <IconButton label={collapsed ? t("展开侧边栏", "Expand sidebar") : t("收起侧边栏", "Collapse sidebar")} size="sm" variant="quiet" onClick={onToggle}>
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </IconButton>
      </div>
    </nav>
  );
}
