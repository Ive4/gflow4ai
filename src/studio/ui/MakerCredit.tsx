import { useNav } from "../nav";
import { useStudioText } from "./Locale";
import { cx } from "./primitives";
import logoFull from "../assets/andrew-babo-logo-360.webp";
import logoMark from "../assets/andrew-babo-mark-96.webp";

/** Maker signature. A name, so it reads the same in both UI languages. */
export const MAKER_NAME = "Andrew Babo";
export const MAKER_SIGNATURE = `Made by ${MAKER_NAME}`;

/**
 * Quiet credit at the foot of the sidebar: the small AB logo plus "Made by Andrew Babo".
 * Collapsed, only the logo stays. Opens Settings › About.
 */
export function SidebarCredit({ collapsed }: { collapsed: boolean }) {
  const nav = useNav();
  const t = useStudioText();
  return (
    <button
      type="button"
      data-maker-credit
      onClick={() => nav.go("settings", "about")}
      title={collapsed ? MAKER_SIGNATURE : undefined}
      aria-label={`${MAKER_SIGNATURE} · ${t("Giới thiệu", "About")}`}
      className={cx(
        "group flex items-center rounded-[12px] text-ink-3 opacity-80 transition-[opacity,background-color] duration-200 hover:bg-surface/60 hover:opacity-100",
        collapsed ? "mx-auto size-10 justify-center" : "mx-3 gap-2.5 px-2 py-1.5",
      )}
    >
      <img src={logoMark} alt="" aria-hidden draggable={false} className={cx("w-auto shrink-0 select-none", collapsed ? "h-[18px]" : "h-4")} />
      {!collapsed && (
        <span className="truncate text-xs leading-none tracking-[0.01em]">
          Made by <span className="font-medium text-ink-2 transition-colors group-hover:text-brand">{MAKER_NAME}</span>
        </span>
      )}
    </button>
  );
}

/** Settings › About: the full Andrew Babo logo on a warm panel. */
export function MakerCard() {
  const t = useStudioText();
  return (
    <section data-maker-card className="glass-card overflow-hidden rounded-panel">
      <div className="flex flex-col items-center px-6 pb-7 pt-8 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-3">{t("Thiết kế và phát triển bởi", "Designed and built by")}</p>
        <img src={logoFull} alt={MAKER_NAME} draggable={false} width={360} height={213} className="mt-5 h-auto w-[264px] select-none" />
        <p className="mt-4 text-sm text-ink-3">© 2026 {MAKER_NAME}</p>
      </div>
    </section>
  );
}
