/**
 * Which queued job runs on which profile next, and why every other job is still waiting — pure, shared by the
 * Windows queue and the web demo. Rules: docs/build-2.0/spec.md §5.5 (AC-JOB-07, AC-ROT-01…05, AC-CRD-03).
 *
 * One job per profile at a time; at most `maxConcurrent` profiles generate at once. A job pinned to a profile
 * (follow-ups on a Flow video, "each profile runs every prompt") waits for that profile; any other job goes to
 * the best free profile of its pool: one that already holds every character the job needs, then more credits,
 * then the one idle the longest. A job that cannot start never blocks the jobs behind it.
 */

export interface QueueJob {
  id: string;
  /** Profile the job is bound to (pinned) — null lets any profile of `pool` take it. */
  profileId: string | null;
  pool: readonly string[];
  pinned: boolean;
  /** "source" = works on a Flow video stored in that profile (extend/edit/upscale). */
  pinReason?: "source" | "batch" | undefined;
  notBefore: number | null;
  estimate: number;
  /** Local characters the job uses; a profile that already built all of them is preferred. */
  characters?: readonly string[] | undefined;
  /** `ui` or an API key id; API keys may carry their own daily credit cap. */
  owner?: string | undefined;
}

export interface QueueProfile {
  id: string;
  name: string;
  /** Running a job right now. */
  busy: boolean;
  /** Why the profile cannot take work (held, cooling down, signed out, Chrome not ready…); null = ready. */
  blocked: string | null;
  /** Flow balance that is still fresh enough to trust; null = unknown (the profile may still take work). */
  credits: number | null;
  spentToday: number;
  lastActiveAt: number | null;
  /** Characters with a ready build in this profile. */
  readyCharacters?: readonly string[] | undefined;
}

export interface OwnerCap {
  name: string;
  /** 0 = no cap. */
  cap: number;
  spent: number;
}

export interface ScheduleOptions {
  maxConcurrent: number;
  /** Profiles generating right now (counts against `maxConcurrent`). */
  running: number;
  /** Per-profile daily credit cap; 0 = none. */
  dailyCap: number;
  ownerCaps?: Readonly<Record<string, OwnerCap>> | undefined;
  /** Formats a retry time for the waiting reason (local clock). */
  clock?: ((ts: number) => string) | undefined;
}

export interface SchedulePlan {
  assign: { jobId: string; profileId: string }[];
  /** jobId → why it is not starting now. */
  waiting: Record<string, string>;
  /** Jobs that can never run as asked (their profile was deleted). */
  fail: { jobId: string; error: string }[];
}

export const MAX_CONCURRENT_DEFAULT = 3;
export const MAX_CONCURRENT_LIMIT = 20;

const hhmm = (ts: number) => {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const hasAll = (p: QueueProfile, chars: readonly string[]) => chars.every((c) => p.readyCharacters?.includes(c));

/** Ready profiles in the order they should take a job (AC-ROT-01, AC-ROT-04). */
export function rankForJob<P extends QueueProfile>(ready: readonly P[], characters: readonly string[] = []): P[] {
  return [...ready].sort((a, b) => {
    if (characters.length) {
      const ha = hasAll(a, characters) ? 1 : 0;
      const hb = hasAll(b, characters) ? 1 : 0;
      if (ha !== hb) return hb - ha;
    }
    const ca = a.credits ?? -1;
    const cb = b.credits ?? -1;
    if (ca !== cb) return cb - ca;
    const la = a.lastActiveAt ?? 0;
    const lb = b.lastActiveAt ?? 0;
    if (la !== lb) return la - lb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

type Why = "busy" | "blocked" | "daily" | "credits";

export function planSchedule(jobs: readonly QueueJob[], profiles: readonly QueueProfile[], opts: ScheduleOptions, now: number): SchedulePlan {
  const clock = opts.clock ?? hhmm;
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const taken = new Set<string>();
  const ownerSpent = new Map<string, number>();
  let slots = Math.max(0, opts.maxConcurrent - opts.running);
  const plan: SchedulePlan = { assign: [], waiting: {}, fail: [] };

  for (const j of jobs) {
    if (j.notBefore !== null && j.notBefore > now) {
      plan.waiting[j.id] = `Thử lại lúc ${clock(j.notBefore)}`;
      continue;
    }
    const cap = j.owner ? opts.ownerCaps?.[j.owner] : undefined;
    if (cap && cap.cap > 0) {
      const spent = cap.spent + (ownerSpent.get(j.owner!) ?? 0);
      if (spent + j.estimate > cap.cap) {
        plan.waiting[j.id] = `Khoá API “${cap.name}” đã dùng ${spent}/${cap.cap} credit hôm nay — việc này cần ${j.estimate}`;
        continue;
      }
    }
    const pinned = j.pinned && j.profileId !== null;
    const ids = pinned ? [j.profileId!] : [...new Set(j.pool)];
    const candidates = ids.map((id) => byId.get(id)).filter((p): p is QueueProfile => !!p);
    if (!candidates.length) {
      // A pinned job loses its profile id when that profile is deleted (the store clears it): still say which one went.
      plan.fail.push({ jobId: j.id, error: j.pinned ? (j.pinReason === "source" ? "Hồ sơ gốc đã bị xoá" : "Hồ sơ của việc này đã bị xoá") : "Không còn hồ sơ nào trong nhóm đã chọn" });
      continue;
    }
    const why = (p: QueueProfile): Why | null => {
      if (p.busy || taken.has(p.id)) return "busy";
      if (p.blocked) return "blocked";
      if (opts.dailyCap > 0 && p.spentToday + j.estimate > opts.dailyCap) return "daily";
      if (p.credits !== null && p.credits < j.estimate) return "credits";
      return null;
    };
    const reasons = candidates.map((p) => [p, why(p)] as const);
    const eligible = reasons.filter(([, w]) => w === null).map(([p]) => p);
    if (!eligible.length) {
      plan.waiting[j.id] = pinned ? pinnedReason(j, reasons[0]![0], reasons[0]![1]!, opts.dailyCap) : poolReason(j, reasons, opts.dailyCap);
      continue;
    }
    if (slots <= 0) {
      plan.waiting[j.id] = `Đã đủ ${opts.maxConcurrent} hồ sơ chạy cùng lúc`;
      continue;
    }
    const chosen = rankForJob(eligible, j.characters ?? [])[0]!;
    taken.add(chosen.id);
    slots--;
    if (j.owner) ownerSpent.set(j.owner, (ownerSpent.get(j.owner) ?? 0) + j.estimate);
    plan.assign.push({ jobId: j.id, profileId: chosen.id });
  }
  return plan;
}

function pinnedReason(j: QueueJob, p: QueueProfile, w: Why, dailyCap: number): string {
  switch (w) {
    case "busy":
      return j.pinReason === "source" ? `Chờ hồ sơ ${p.name} (video gốc ở đó)` : `Chờ hồ sơ ${p.name}`;
    case "blocked":
      return `Hồ sơ ${p.name}: ${p.blocked}`;
    case "daily":
      return `Hồ sơ ${p.name} đã dùng ${p.spentToday}/${dailyCap} credit hôm nay — việc này cần ${j.estimate}`;
    case "credits":
      return `Hồ sơ ${p.name} còn ${p.credits} credit, việc này cần ${j.estimate}`;
  }
}

function poolReason(j: QueueJob, reasons: readonly (readonly [QueueProfile, Why | null])[], dailyCap: number): string {
  const kinds = new Set(reasons.map(([, w]) => w));
  if (kinds.size === 1 && kinds.has("credits")) return `Không hồ sơ nào đủ credit (cần ${j.estimate})`;
  if (kinds.size === 1 && kinds.has("daily")) return `Mọi hồ sơ đã chạm trần ${dailyCap} credit/ngày — việc này cần ${j.estimate}`;
  if (![...kinds].some((k) => k === "busy" || k === "blocked")) return `Không hồ sơ nào đủ credit hoặc còn trần ngày (cần ${j.estimate})`;
  if (kinds.has("busy")) return "Chờ hồ sơ rảnh";
  const first = reasons.find(([, w]) => w === "blocked")![0];
  return reasons.length === 1 ? `Hồ sơ ${first.name}: ${first.blocked}` : `Chưa có hồ sơ nào sẵn sàng (${first.name}: ${first.blocked})`;
}
