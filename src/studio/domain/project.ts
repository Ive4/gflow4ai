/**
 * Flow projects the app keeps in each profile (docs/build-2.0/spec.md §5.4, AC-PRJ-02): one **store** project
 * that holds characters/voices, and a **work** project for results that rolls over every local day or after a
 * number of app-made items. The app only ever touches projects recorded in its own `flow_projects` table.
 */

export const STORE_PROJECT_TITLE = "Flow Studio · 资源库";

/**
 * The title the store project carries in Flow: the base name plus the start of its Flow id. Flow's "@" picker
 * chooses projects by title only, and an account can hold an older project with the plain base name (live
 * 06/11/2026: the picker opened that one and listed no characters), so the title must be unique per project.
 */
export function storeTitleFor(flowProjectId: string): string {
  return `${STORE_PROJECT_TITLE} ${flowProjectId.replace(/-/g, "").slice(0, 6)}`;
}
export const WORK_ITEMS_DEFAULT = 40;
export const WORK_ITEMS_MIN = 10;
export const WORK_ITEMS_MAX = 200;

export type ProjectRole = "store" | "work";

export interface FlowProject {
  profileId: string;
  flowProjectId: string;
  role: ProjectRole;
  title: string;
  /** Local day it was created, `yyyy-MM-dd`. */
  localDay: string;
  /** Items the app created in it. */
  appItems: number;
  createdAt: number;
  retiredAt: number | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `yyyy-MM-dd` of the machine's local day. */
export function localDayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "Flow Studio · 03/11 · #1" */
export function workProjectTitle(ts: number, n: number): string {
  const d = new Date(ts);
  return `Flow Studio · ${pad(d.getDate())}/${pad(d.getMonth() + 1)} · #${n}`;
}

export const clampWorkLimit = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.max(WORK_ITEMS_MIN, Math.min(WORK_ITEMS_MAX, Math.round(v))) : WORK_ITEMS_DEFAULT;
};

export type WorkDecision =
  | { action: "use"; flowProjectId: string }
  | { action: "create"; title: string; localDay: string; retire: string | null; reason: "none" | "new_day" | "full" | "broken" };

/**
 * Which work project a new (non follow-up) job of a profile goes to. `projects` are that profile's rows;
 * `broken` lists project ids Flow could not open any more.
 */
export function decideWorkProject(projects: readonly FlowProject[], now: number, limit = WORK_ITEMS_DEFAULT, broken: readonly string[] = []): WorkDecision {
  const day = localDayKey(now);
  const work = projects.filter((p) => p.role === "work");
  const current = work.filter((p) => p.retiredAt === null).sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
  const today = work.filter((p) => p.localDay === day).length;
  const create = (reason: "none" | "new_day" | "full" | "broken"): WorkDecision => ({
    action: "create",
    title: workProjectTitle(now, today + 1),
    localDay: day,
    retire: current?.flowProjectId ?? null,
    reason,
  });
  if (!current) return create("none");
  if (broken.includes(current.flowProjectId)) return create("broken");
  if (current.localDay !== day) return create("new_day");
  if (current.appItems >= clampWorkLimit(limit)) return create("full");
  return { action: "use", flowProjectId: current.flowProjectId };
}

/** The profile's store project, if the app made one and it is still in use. */
export const storeProjectOf = (projects: readonly FlowProject[]) => projects.find((p) => p.role === "store" && p.retiredAt === null) ?? null;

/** Only projects the app recorded may be renamed, added to or opened for app work (AC-PRJ-05). */
export const isAppProject = (projects: readonly FlowProject[], flowProjectId: string) => projects.some((p) => p.flowProjectId === flowProjectId);
