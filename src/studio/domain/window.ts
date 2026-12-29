/**
 * Where a profile's controlled Chrome window lives. "Parked" = moved fully outside every display, so it keeps
 * rendering (control-mode Chrome runs with native occlusion off) and is watched only through the app's live
 * view; taking control brings it back onto the screen. Pure rules shared by the main process and tests.
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Size of a controlled Chrome window (first launch, parked, or brought back). */
export const WORK_WINDOW = { width: 1280, height: 860 } as const;
/** Gap between the parked window and the left-most display edge. */
const PARK_GAP = 600;

/** Top-left corner for a parked window: left of every display, at the primary display's height. */
export function parkPosition(displays: readonly Rect[], width: number = WORK_WINDOW.width): { x: number; y: number } {
  if (!displays.length) return { x: -(width + PARK_GAP + 1920), y: 40 };
  const left = Math.min(...displays.map((d) => d.x));
  const top = displays[0]!.y;
  return { x: left - width - PARK_GAP, y: top + 40 };
}

export function parkRect(displays: readonly Rect[]): Rect {
  return { ...parkPosition(displays), ...WORK_WINDOW };
}

/** Visible part (width, height) of a window on one display. */
function overlap(a: Rect, b: Rect): { w: number; h: number } {
  return { w: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), h: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) };
}

/** True when no display shows a grabbable 120×40 piece of the window. */
export function isOffScreen(win: Rect, displays: readonly Rect[]): boolean {
  if (!displays.length) return false;
  return !displays.some((d) => {
    const o = overlap(win, d);
    return o.w >= 120 && o.h >= 40;
  });
}

/** A window of the work size centred in the work area (shrunk to fit small screens). */
export function centeredRect(area: Rect, size: { width: number; height: number } = WORK_WINDOW): Rect {
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  return { x: Math.round(area.x + (area.width - width) / 2), y: Math.round(area.y + (area.height - height) / 2), width, height };
}
