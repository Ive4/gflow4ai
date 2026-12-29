/**
 * When a controlled Chrome that has nothing to do is closed (docs/build-2.4/spec.md AC-RES-02, AC-RES-03).
 * Pure rule shared by the app and its tests; the main process decides what "nothing to do" means.
 */
export const CHROME_HOLD_OPTIONS = [15, 60, 180, 0] as const;
export const CHROME_IDLE_OPTIONS = [5, 10, 30, 0] as const;
export const CHROME_HOLD_DEFAULT = 15;
export const CHROME_IDLE_DEFAULT = 10;

export type ChromeCloseReason = "work_done" | "idle";

export interface ChromeIdleInput {
  now: number;
  /** Since when the profile has had no job running or due, nobody watching and no window brought out; null = busy. */
  idleSince: number | null;
  /** The queue used this Chrome for a job since it was opened. */
  worked: boolean;
  /** Seconds to keep Chrome after its last job (0 = keep it open). */
  holdSec: number;
  /** Minutes an unused Chrome stays open (0 = never closed by itself). */
  idleMin: number;
}

export function chromeCloseReason(x: ChromeIdleInput): ChromeCloseReason | null {
  if (x.idleSince === null) return null;
  const idleMs = x.now - x.idleSince;
  if (x.worked && x.holdSec > 0 && idleMs >= x.holdSec * 1000) return "work_done";
  if (x.idleMin > 0 && idleMs >= x.idleMin * 60_000) return "idle";
  return null;
}
