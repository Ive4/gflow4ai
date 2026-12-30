import { demoText, demoError, DEMO_EN } from "./demoLocale";
/**
 * Web preview: a simulated generation queue, character library and staged files with SAMPLE results (no Flow,
 * no credits, no files on a machine). It follows the same domain rules as the app (planBatch, planSync,
 * assignJobs, credit gates, follow-ups, character validation) so the screens behave like the real thing.
 */
import {
  StudioError,
  type AssetView,
  type CharacterInput,
  type CharacterView,
  type FollowUpInput,
  type JobOrigin,
  type JobOutput,
  type JobView,
  type Profile,
  type QueueView,
  type Settings,
  type VideoAssetView,
} from "../api";
import { characterHash, fnv64, validateCharacter, type BindingState } from "../domain/character";
import {
  assignJobs,
  estimateCredits,
  findUpscale,
  followUpsFor,
  kindOf,
  isOmni,
  durationDefault,
  planBatch,
  planEdit,
  planExtend,
  planSync,
  planUpscale,
  priceGate,
  retryMode,
  variantOf,
  type BatchInput,
  type FlowRefs,
  type JobSpec,
  type JobStage,
} from "../domain/flow";
import coffee from "./results/coffee.jpg";
import banhmi from "./results/banhmi.jpg";
import boat from "./results/boat.jpg";
import pho from "./results/pho.jpg";
import neon from "./results/neon.jpg";
import baTu1 from "./results/ba-tu-pho-1.jpg";
import baTu2 from "./results/ba-tu-pho-2.jpg";
import charBaTu from "./results/char-ba-tu.jpg";
import charChuBa from "./results/char-chu-ba.jpg";

const LANDSCAPE = [coffee, banhmi, boat];
const sampleAssets = (): { name: string; url: string }[] => [
  { name: "sample-noodles.jpg", url: pho },
  { name: "sample-sandwich.jpg", url: banhmi },
  { name: "sample-paper-boat.jpg", url: boat },
  { name: "sample-coffee.jpg", url: coffee },
  { name: "sample-auntie-lin-portrait.jpg", url: charBaTu },
  { name: "sample-uncle-chen-portrait.jpg", url: charChuBa },
];

const STAGES: JobStage[] = ["opening", "project", "settings", "images", "prompt", "price", "submitting", "generating", "downloading"];
const CHAR_STAGES: JobStage[] = ["opening", "project", "assets", "settings", "images", "prompt", "price", "submitting", "generating", "downloading"];
const UPSCALE_STAGES: JobStage[] = ["opening", "submitting", "generating", "downloading"];
const SYNC_STAGES: JobStage[] = ["opening", "project", "assets"];
const stagesOf = (j: Pick<JobView, "spec">) =>
  j.spec.mode === "video_upscale" ? UPSCALE_STAGES : j.spec.mode === "character_sync" ? SYNC_STAGES : j.spec.characters?.length ? CHAR_STAGES : STAGES;
/** Sample Flow IDs (the web preview has no Flow account). */
const sampleFlowId = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
/** Sample Flow refs of a finished demo job, so follow-ups (upscale/extend/edit) can be planned in the preview. */
const refsFor = (count: number, extended: boolean): FlowRefs => ({
  projectId: sampleFlowId(0),
  outputs: Array.from({ length: count }, (_, i) => ({ mediaId: sampleFlowId(i + 1), itemId: sampleFlowId(i + 5) })),
  ...(extended ? { sceneId: sampleFlowId(9) } : {}),
});
const sampleFlow = (j: Pick<JobView, "status" | "outputs" | "spec">) => (j.status === "done" ? refsFor(Math.max(1, j.outputs.length), j.spec.mode === "video_extend") : null);

let seq = 0;
const uid = (kind = "job") => `demo-${kind}-${Date.now().toString(36)}-${(++seq).toString(36)}`;
const token = (i: number) => (i.toString(16).padStart(2, "0") + "a1b2c3d4e5f60718293a4b5c6d7e8f9").slice(0, 32);
const tokenOf = (s: string) => (fnv64(s) + fnv64(`${s}#`)).slice(0, 32);

function sampleFor(job: Pick<JobView, "spec">, i: number): string {
  if (job.spec.aspect === "9:16" || job.spec.aspect === "3:4") return neon;
  if (/林阿姨|热腾腾的面/.test(job.spec.prompt) && job.spec.aspect === "16:9") return i % 2 ? baTu2 : baTu1;
  if (job.spec.aspect === "1:1") return pho;
  const h = [...job.spec.prompt].reduce((a, c) => a + c.charCodeAt(0), i);
  return LANDSCAPE[h % LANDSCAPE.length]!;
}

function durationOf(spec: JobSpec): number {
  if (spec.mode === "video_extend") return 16_000;
  if (spec.mode === "video_edit") return 8_000;
  return isOmni(spec.model) ? (spec.durationSec ?? durationDefault(spec.model)) * 1000 : 8000;
}

function outputsFor(job: JobView): JobOutput[] {
  const video = kindOf(job.spec.mode) === "video";
  const variant = variantOf(job.spec);
  const flow = refsFor(job.spec.count, job.spec.mode === "video_extend");
  const big = job.spec.mode === "video_upscale" && job.spec.upscaleTo !== "720p";
  const [w, h] = job.spec.aspect === "9:16" ? [720, 1280] : job.spec.aspect === "1:1" ? [1024, 1024] : big ? [1920, 1080] : job.spec.resolution === "360p" ? [640, 360] : [1280, 720];
  return Array.from({ length: job.spec.count }, (_, i) => {
    const original = Object.entries(DEMO_EN).find(([, en]) => en === job.spec.prompt)?.[0] ?? job.spec.prompt;
    const img = sampleFor({ spec: { ...job.spec, prompt: original } }, i);
    const suffix = variant === "original" ? "" : `-${variant === "extended" ? "ext" : variant === "edited" ? "edit" : variant}`;
    const name = `sample-${job.id.slice(-4)}-${i + 1}${suffix}.${video ? "mp4" : "jpg"}`;
    const kind = video ? ("video" as const) : ("image" as const);
    return {
      id: `${job.id}-o${i}`,
      index: i,
      kind,
      name,
      bytes: big ? 12_412_000 : video ? 1_391_783 + i * 7_331 : 412_000 + i * 913,
      url: img,
      ...(video ? { poster: img, durationMs: durationOf(job.spec) } : {}),
      variant,
      width: w,
      height: h,
      followUps: followUpsFor({ status: "done", spec: job.spec, flow }, { index: i, kind }),
      inFlow: true,
    };
  });
}

export interface DemoJobsHost {
  locale?: "en" | "zh" | undefined;
  profiles(): Profile[];
  settings(): Settings;
  setCredits(profileId: string, credits: number): void;
  publish(): void;
  /** Preview-only: this many older finished sample jobs (to try history beyond the newest 400). */
  history?: number | undefined;
}

export function createDemoJobs(host: DemoJobsHost) {
  const translate = demoText(host.locale);
  const DemoError = demoError(host.locale);
  const assets = new Map<string, AssetView>();
  sampleAssets().forEach((a, i) => assets.set(token(i), { token: token(i), name: a.name, bytes: 380_000 + i * 1000, url: a.url }));
  const videos = new Map<string, VideoAssetView>();
  let jobs: JobView[] = [];
  let paused = false;
  // Sample hold (AC-ROT-06): this profile takes no jobs until "恢复运行".
  const holds: Record<string, string> = { "demo-2": translate("Google 检测到异常活动 — 请打开 Flow 检查后点击“恢复运行”") };
  const progress = new Map<string, number>();
  const now = Date.now();

  // ——— sample characters ———
  const portrait = (i: number) => assets.get(token(i))!;
  const mkChar = (id: string, name: string, personality: string, p: AssetView, voice: CharacterView["voice"], bindings: Record<string, BindingState>, at: number): CharacterView => {
    const hash = characterHash({ name, personality, portrait: p.token, body: null, voice });
    return { id, name, personality, portrait: p, body: null, voice, contentHash: hash, createdAt: at, updatedAt: at, bindings };
  };
  let characters: CharacterView[] = [
    mkChar("demo-char-1", translate("林阿姨"), translate("巷口卖面条的阿姨，和蔼爱笑，说话语速缓慢温和。"), portrait(4), { kind: "preset", preset: "Sulafat" }, { "demo-1": "ready", "demo-0": "stale" }, now - 3 * 86_400_000),
    mkChar("demo-char-2", translate("陈大叔"), translate("开观光三轮车的大叔，性格开朗，爱讲老街故事。"), portrait(5), { kind: "custom", base: "Charon", description: translate("低沉温暖的男声，略带沙哑"), sample: translate("上车吧孩子，叔带你逛一圈老街！") }, {}, now - 86_400_000),
  ];
  const charById = (id: string) => characters.find((c) => c.id === id);

  const base = (over: Partial<JobView> & Pick<JobView, "spec">): JobView => ({
    id: uid(),
    batchId: uid("turn"),
    profileId: null,
    pool: [],
    pinned: false,
    status: "queued",
    stage: null,
    note: null,
    error: null,
    errorCode: null,
    estimate: estimateCredits(over.spec),
    price: null,
    charged: null,
    creditsAfter: null,
    attempts: 0,
    createdAt: now,
    startedAt: null,
    submittedAt: null,
    finishedAt: null,
    outputs: [],
    expected: over.spec.count,
    resumable: false,
    uncertain: false,
    origin: "studio",
    ...over,
  });

  // Seed: finished turns (one with a character), a multi-prompt turn, an API job, one stopped by the credit cap,
  // one generating and two waiting.
  const pool = ["demo-0", "demo-1", "demo-2"];
  const done = (min: number) => ({ status: "done" as const, createdAt: now - min * 60_000, startedAt: now - (min - 1) * 60_000, submittedAt: now - (min - 1.5) * 60_000, finishedAt: now - (min - 2) * 60_000 });
  const food = "demo-turn-food";
  const seedJobs: JobView[] = [
    base({ profileId: "demo-0", pool, spec: { mode: "video_text", prompt: translate("木桌上冒着热气的早间咖啡特写，晨光洒入，缓慢推镜"), model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4 }, price: 4, charged: 4, ...done(52) }),
    base({ profileId: "demo-1", pool, spec: { mode: "image", prompt: translate("俯拍一碗热气腾腾的牛肉面，自然光"), model: "nano-banana-2.1", aspect: "1:1", count: 2 }, price: 0, charged: 0, ...done(40) }),
    base({ profileId: "demo-2", pool, spec: { mode: "video_frames", prompt: translate("微笑的摊主递出一份刚出炉的法棍三明治"), model: "veo-3.1-lite", aspect: "16:9", count: 1, startImage: token(1) }, price: 10, charged: 10, ...done(30) }),
    base({ batchId: food, profileId: "demo-0", pool, spec: { mode: "image", prompt: translate("芭蕉叶上金黄酥脆的煎饼"), model: "nano-banana-pro", aspect: "16:9", count: 1 }, price: 0, charged: 0, ...done(24) }),
    base({ batchId: food, profileId: "demo-2", pool, spec: { mode: "image", prompt: translate("黄昏时分古镇老街的传统小吃摊"), model: "nano-banana-pro", aspect: "16:9", count: 1 }, price: 0, charged: 0, ...done(24) }),
    base({ batchId: food, profileId: "demo-1", pool, spec: { mode: "image", prompt: translate("街边冰茶，胶片摄影风格"), model: "nano-banana-pro", aspect: "9:16", count: 1 }, price: 0, charged: 0, ...done(24) }),
    base({ profileId: "demo-1", pool, spec: { mode: "video_ingredients", prompt: translate("@林阿姨端着一碗热腾腾的面条，笑着说：“热面来啦，快趁热吃吧！”"), model: "veo-3.1-lite", aspect: "16:9", count: 2, refImages: [], characters: ["demo-char-1"] }, price: 20, charged: 20, ...done(16) }),
    base({ profileId: "demo-2", pool, spec: { mode: "video_text", prompt: translate("无人机航拍日出时分的梯田云海"), model: "veo-3.1-quality", aspect: "16:9", count: 1 }, status: "failed", price: 100, error: translate("Flow 报价 100 积分，超出单次任务 20 积分上限（可在设置中修改）"), errorCode: "over_cap", createdAt: now - 12 * 60_000, startedAt: now - 11 * 60_000, finishedAt: now - 11 * 60_000 }),
    base({ profileId: "demo-0", pool, spec: { mode: "video_text", prompt: translate("雨点落在铁皮屋顶上，暖黄灯光下升腾起薄雾"), model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4 }, status: "failed", price: 4, uncertain: true, error: translate("应用已点击生成但未收到 Flow 回复 — 无法确认 Flow 是否已接收请求"), errorCode: "uncertain", createdAt: now - 10 * 60_000, startedAt: now - 9.5 * 60_000, submittedAt: now - 9 * 60_000, finishedAt: now - 7 * 60_000 }),
    base({ profileId: "demo-0", pool, origin: "api", ownerLabel: translate("脚本 Agent"), spec: { mode: "image", prompt: translate("水彩海报：纸船顺着雨后的老街漂流"), model: "nano-banana-2.1", aspect: "16:9", count: 1 }, price: 0, charged: 0, ...done(8) }),
    base({ profileId: "demo-1", pool, spec: { mode: "video_text", prompt: translate("纸船顺着雨后水渠漂流，电影感画面"), model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "720p", durationSec: 6 }, status: "running", stage: "generating", price: 10, charged: 10, createdAt: now - 4 * 60_000, startedAt: now - 3 * 60_000, submittedAt: now - 2 * 60_000 }),
    base({ profileId: null, pool, spec: { mode: "video_ingredients", prompt: translate("清晨餐桌上热气腾腾的面条与早点"), model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4, refImages: [token(0), token(1)] }, createdAt: now - 3 * 60_000 }),
    base({ profileId: null, pool, spec: { mode: "image", prompt: translate("古镇夜晚的暖色灯笼倒映在河面上"), model: "nano-banana-2.1", aspect: "16:9", count: 1 }, createdAt: now - 2 * 60_000 }),
  ];
  jobs = seedJobs.map((j) => (j.status === "done" ? { ...j, outputs: outputsFor(j) } : j)).reverse();
  if (host.history) {
    const older: JobView[] = [];
    for (let n = 0; n < host.history; n++) {
      const min = 24 * 60 + (n + 1) * 30; // from a day ago backwards: newest first, like the app's list
      const spec = { mode: "image" as const, prompt: translate(`更早的轮次 #${host.history - n}（示例）：${[translate("古镇老街"), translate("稻田"), translate("水上集市"), translate("灯塔")][n % 4]}`), model: "nano-banana-2.1" as const, aspect: "16:9" as const, count: 1 as const };
      const j = base({ profileId: pool[n % 3]!, pool, spec, price: 0, charged: 0, ...done(min) });
      older.push({ ...j, outputs: outputsFor(j) });
    }
    jobs = [...jobs, ...older];
  }
  // Sample states for the library (labelled sample data): one favourite, and one file "removed from this
  // machine" whose tile offers "从 Flow 重新下载" (AC-LIB-02).
  const missing = new Map<string, Pick<JobOutput, "url" | "poster">>();
  {
    const done = jobs.filter((j) => j.status === "done" && j.outputs.length);
    const fav = done.find((j) => j.spec.mode === "image");
    if (fav) jobs = jobs.map((j) => (j.id === fav.id ? { ...j, outputs: j.outputs.map((o, i) => (i === 0 ? { ...o, favorite: true } : o)) } : j));
    const gone = done.filter((j) => kindOf(j.spec.mode) === "video").at(-1);
    if (gone) {
      const o = gone.outputs[0]!;
      missing.set(o.id, { url: o.url, poster: o.poster });
      jobs = jobs.map((j) => (j.id === gone.id ? { ...j, outputs: j.outputs.map((x) => (x.id === o.id ? { ...x, url: "data:image/jpeg;base64,AA==", poster: undefined } : x)) } : j));
    }
  }
  progress.set(jobs.find((j) => j.status === "running")!.id, STAGES.indexOf("generating") - 1);

  const set = (id: string, fn: (j: JobView) => JobView) => {
    jobs = jobs.map((j) => (j.id === id ? fn(j) : j));
  };
  const find = (id: string) => {
    const j = jobs.find((x) => x.id === id);
    if (!j) throw new DemoError(translate("未找到任务"), "not_found");
    return j;
  };
  const outputById = (id: string) => {
    for (const j of jobs) for (const o of j.outputs) if (o.id === id) return { job: j, output: o };
    throw new DemoError(translate("素材库中未找到此成品"), "not_found");
  };
  const bindReady = (charIds: readonly string[], profileId: string) => {
    characters = characters.map((c) => (charIds.includes(c.id) ? { ...c, bindings: { ...c.bindings, [profileId]: "ready" } } : c));
  };

  const ready = (p: Profile) => p.chrome.state === "running" && p.chrome.mode === "control" && p.session.state === "signed_in";

  function step() {
    let changed = false;
    // Advance running jobs one stage per tick.
    for (const j of jobs.filter((x) => x.status === "running")) {
      const at = (progress.get(j.id) ?? 0) + 1;
      progress.set(j.id, at);
      changed = true;
      const stages = stagesOf(j);
      if (at < stages.length) {
        const stage = stages[at]!;
        if (stage === "submitting") {
          const gate = priceGate({ live: j.estimate, estimate: j.estimate, cap: host.settings().jobCreditCap, kind: kindOf(j.spec.mode) });
          if (!gate.ok) {
            set(j.id, (x) => ({ ...x, status: "failed", stage: null, price: j.estimate, error: translate(gate.message), errorCode: gate.code, finishedAt: Date.now() }));
            continue;
          }
        }
        if (stage === "assets" && j.profileId && j.spec.characters?.length) bindReady(j.spec.characters, j.profileId);
        const note = stage === "assets" && j.spec.characters?.length ? translate(`正在准备角色 ${j.spec.characters.map((c) => charById(c)?.name ?? "?").join(", ")}`) : null;
        set(j.id, (x) => ({ ...x, stage, note, ...(stage === "generating" ? { submittedAt: Date.now(), price: j.estimate, charged: j.estimate } : {}) }));
        if (stage === "generating" && j.profileId) {
          const p = host.profiles().find((x) => x.id === j.profileId);
          if (p?.flow.credits != null) host.setCredits(p.id, Math.max(0, p.flow.credits - j.estimate));
        }
      } else {
        set(j.id, (x) => ({ ...x, status: "done", stage: null, note: null, finishedAt: Date.now(), charged: x.charged ?? 0, outputs: x.spec.mode === "character_sync" ? [] : outputsFor(x) }));
        progress.delete(j.id);
      }
    }
    if (!paused) {
      const busy = new Set(jobs.filter((j) => j.status === "running").map((j) => j.profileId));
      const max = host.settings().maxConcurrent;
      const free = host
        .profiles()
        .filter((p) => ready(p) && !busy.has(p.id) && !holds[p.id])
        .slice(0, Math.max(0, max - busy.size))
        .map((p) => ({ id: p.id, credits: p.flow.credits, lastActiveAt: p.lastOpenedAt }));
      const queued = jobs.filter((j) => j.status === "queued").reverse();
      for (const a of assignJobs(queued.map((j) => ({ id: j.id, profileId: j.profileId, pool: j.pool, pinned: j.pinned, notBefore: null, estimate: j.estimate })), free, Date.now())) {
        set(a.jobId, (x) => ({ ...x, status: "running", profileId: a.profileId, stage: "opening", startedAt: Date.now(), note: null }));
        progress.set(a.jobId, 0);
        changed = true;
      }
    }
    if (changed) host.publish();
  }

  const timer = setInterval(step, 1800);
  void timer;

  const addPlanned = (planned: { profileId: string | null; pool: string[]; pinned: boolean; spec: JobSpec }[], origin: JobOrigin, extra: Partial<JobView> = {}) => {
    const batchId = uid("turn");
    const t = Date.now();
    const added = planned.map((pj, i) => base({ batchId, profileId: pj.profileId, pool: pj.pool, pinned: pj.pinned, spec: pj.spec, createdAt: t + i, origin, ...extra }));
    jobs = [...[...added].reverse(), ...jobs];
    host.publish();
    return added;
  };

  return {
    jobs: () => jobs.map((j) => ((j.status === "failed" || j.status === "cancelled") && j.submittedAt && j.outputs.length > 0 ? { ...j, paidRetry: true } : j)),
    characters: () => characters,
    queue: (): QueueView => {
      const active: Record<string, string> = {};
      for (const j of jobs) if (j.status === "running" && j.profileId) active[j.profileId] = j.id;
      const waits: Record<string, string> = {};
      for (const p of host.profiles()) {
        if (p.chrome.state === "running" && p.chrome.mode === "plain") waits[p.id] = translate("正在使用普通 Chrome 登录 — 完成后点击“完成”即可让应用使用此配置文件");
        else if (p.session.state === "signed_out") waits[p.id] = translate("尚未登录 Google");
      }
      const waiting: Record<string, string> = {};
      const running = Object.keys(active).length;
      for (const j of jobs) {
        if (j.status !== "queued") continue;
        if (paused) waiting[j.id] = translate("队列已暂停");
        else if (running >= host.settings().maxConcurrent) waiting[j.id] = translate(`已有 ${running} 个配置文件正在生成（最多同时 ${host.settings().maxConcurrent} 个）`);
        else waiting[j.id] = translate("等待空闲配置文件");
      }
      return { paused, active, holds: { ...waits, ...holds }, waiting };
    },
    async add(input: BatchInput & { origin?: "studio" | "batch" | undefined }): Promise<JobView[]> {
      const plan = planBatch(input);
      if (!plan.ok) throw new DemoError(plan.error, "invalid", { [plan.field]: plan.error });
      for (const j of plan.jobs) for (const c of j.spec.characters ?? []) if (!charById(c)) throw new DemoError(translate("引用的角色已被删除 — 请移除对应的 @ 提及"), "invalid", { characters: translate("角色不存在") });
      return addPlanned(plan.jobs, input.origin ?? "studio");
    },
    async upscale(jobId: string, index: number): Promise<JobView> {
      const j = find(jobId);
      const out = j.outputs.find((o) => o.index === index);
      if (!out) throw new DemoError(translate("素材库中未找到此视频"), "not_found");
      const prior = findUpscale(jobs, jobId, index);
      if (prior) {
        if (prior.status === "failed") set(prior.id, (x) => ({ ...x, status: "queued", stage: null, error: null, errorCode: null, finishedAt: null }));
        host.publish();
        return find(prior.id);
      }
      const plan = planUpscale({ id: j.id, status: j.status, spec: j.spec, flow: sampleFlow(j) }, { index, kind: out.kind });
      if (!plan.ok) throw new DemoError(plan.error, "invalid");
      return addPlanned([{ profileId: j.profileId, pool: j.profileId ? [j.profileId] : [], pinned: true, spec: plan.spec }], "studio", { parentOutputId: out.id, estimate: 0 })[0]!;
    },
    async followUp(jobId: string, index: number, input: FollowUpInput): Promise<JobView> {
      const j = find(jobId);
      const out = j.outputs.find((o) => o.index === index);
      if (!out) throw new DemoError(translate("素材库中未找到此视频"), "not_found");
      const ref = { id: j.id, status: j.status, spec: j.spec, flow: sampleFlow(j) };
      const plan = input.kind === "extend" ? planExtend(ref, { index, kind: out.kind }, input.prompt) : planEdit(ref, { index, kind: out.kind }, input.prompt);
      if (!plan.ok) throw new DemoError(plan.error, "invalid", { prompt: plan.error });
      return addPlanned([{ profileId: j.profileId, pool: j.profileId ? [j.profileId] : [], pinned: true, spec: plan.spec }], "studio", { parentOutputId: out.id, estimate: estimateCredits(plan.spec) })[0]!;
    },
    /** Sample data has no Chrome: report the profile so the screen can show where it would open. */
    async openInFlow(outputId: string): Promise<{ profileId: string }> {
      const { job } = outputById(outputId);
      if (!job.profileId) throw new DemoError(translate("素材库中未找到此成品"), "not_found");
      return { profileId: job.profileId };
    },
    async setFavorite(outputId: string, favorite: boolean) {
      const { job } = outputById(outputId);
      set(job.id, (x) => ({ ...x, outputs: x.outputs.map((o) => (o.id === outputId ? { ...o, favorite } : o)) }));
      host.publish();
    },
    /** Sample data: the item just leaves the library (there is no file on a machine in the web preview). */
    async deleteOutputs(outputIds: string[]) {
      const gone = new Set(outputIds);
      jobs = jobs.map((x) => (x.outputs.some((o) => gone.has(o.id)) ? { ...x, outputs: x.outputs.filter((o) => !gone.has(o.id)) } : x));
      host.publish();
    },
    async redownload(outputId: string): Promise<JobView> {
      const { job } = outputById(outputId);
      const back = missing.get(outputId);
      missing.delete(outputId);
      set(job.id, (x) => ({ ...x, note: translate("已从 Flow 重新下载（示例）— 未重新生成，0 积分"), outputs: x.outputs.map((o) => (o.id === outputId && back ? { ...o, ...back } : o)) }));
      host.publish();
      return find(job.id);
    },
    async cancel(id: string) {
      const j = find(id);
      if (j.status !== "queued" && j.status !== "running") return;
      progress.delete(id);
      set(id, (x) => ({ ...x, status: "cancelled", stage: null, finishedAt: Date.now(), error: x.submittedAt ? translate("已取消。Flow 已接收请求，积分已扣除且可能仍会完成生成；重试将仅下载成品。") : translate("已取消。") }));
      host.publish();
    },
    async retry(id: string, force: boolean) {
      const j = find(id);
      const mode = retryMode({ flow: j.submittedAt ? { projectId: "demo", outputs: [{ mediaId: "m", itemId: "i" }] } : null, outputsSaved: j.outputs.length, submitUncertain: j.uncertain });
      if (mode === "blocked" && !force) throw new DemoError(translate("无法确认 Flow 上次是否已接收请求。请在 Flow 中检查；如无成品，请点击“重新生成”（可能消耗积分）。"), "uncertain");
      if (mode === "confirm" && !force) throw new DemoError(translate("Flow 已完成此任务且所有成品均已保存。重新生成属于新的生成，可能消耗积分 — 需要确认。"), "confirm_paid");
      set(id, (x) => ({ ...x, status: "queued", stage: null, error: null, errorCode: null, finishedAt: null, uncertain: false, profileId: x.pinned ? x.profileId : null, ...(mode === "resume" ? { note: translate("仅重新下载成品，不会重新生成") } : { submittedAt: null, charged: null, price: null }) }));
      host.publish();
    },
    async remove(ids: string[]) {
      const drop = new Set(ids);
      jobs = jobs.filter((j) => !drop.has(j.id) || j.status === "running");
      host.publish();
    },
    async setPaused(p: boolean) {
      paused = p;
      host.publish();
    },
    async release(profileId: string) {
      delete holds[profileId];
      host.publish();
    },
    async pickImages(): Promise<AssetView[]> {
      const list = [...assets.values()];
      const pick = list[Math.floor(Math.random() * list.length)]!;
      return [pick];
    },
    assetUrl: (t: string) => assets.get(t)?.url ?? pho,
    async stageImageData(name: string, data: Uint8Array): Promise<AssetView> {
      const t = tokenOf(`${name}:${data.length}:${Array.from(data.subarray(0, 64)).join(",")}`);
      const url = URL.createObjectURL(new Blob([data.slice()], { type: "image/png" }));
      const a = { token: t, name: name.slice(0, 120), bytes: data.length, url };
      assets.set(t, a);
      return a;
    },
    async outputAsAsset(outputId: string): Promise<AssetView> {
      const { output } = outputById(outputId);
      const t = tokenOf(output.id);
      const a = { token: t, name: output.name, bytes: output.bytes, url: output.poster ?? output.url };
      assets.set(t, a);
      return a;
    },
    async pickEditVideo(): Promise<VideoAssetView> {
      const t = tokenOf("sample-video-45s");
      const v = videos.get(t) ?? { token: t, name: "sample-video-45-seconds.mp4", bytes: 24_500_000, url: boat, durationMs: 45_000, rightsConfirmed: false };
      videos.set(t, v);
      return v;
    },
    async confirmRights(t: string) {
      const v = videos.get(t);
      if (!v) throw new DemoError(translate("请重新选择视频"), "not_found");
      videos.set(t, { ...v, rightsConfirmed: true });
    },

    // ——— characters ———
    async saveCharacter(input: CharacterInput, id?: string): Promise<CharacterView> {
      const cur = id ? characters.find((c) => c.id === id) : undefined;
      if (id && !cur) throw new DemoError(translate("未找到角色"), "not_found");
      const v = validateCharacter(input, characters, id);
      if (!v.ok) throw new DemoError(Object.values(v.errors)[0] ?? translate("信息无效"), "invalid", v.errors as Record<string, string>);
      const p = assets.get(v.value.portrait!);
      if (!p) throw new DemoError(translate("请重新选择肖像图片"), "invalid", { portrait: translate("请重新选择肖像图片") });
      const body = v.value.body ? (assets.get(v.value.body) ?? null) : null;
      const hash = characterHash(v.value);
      const t = Date.now();
      const bindings: Record<string, BindingState> = {};
      for (const [pid, st] of Object.entries(cur?.bindings ?? {})) bindings[pid] = cur && cur.contentHash !== hash && st === "ready" ? "stale" : st;
      const next: CharacterView = { id: cur?.id ?? uid("char"), name: v.value.name, personality: v.value.personality, portrait: p, body, voice: v.value.voice, contentHash: hash, createdAt: cur?.createdAt ?? t, updatedAt: t, bindings };
      characters = cur ? characters.map((c) => (c.id === cur.id ? next : c)) : [...characters, next];
      host.publish();
      return next;
    },
    async deleteCharacter(id: string) {
      if (!characters.some((c) => c.id === id)) throw new DemoError(translate("未找到角色"), "not_found");
      characters = characters.filter((c) => c.id !== id);
      host.publish();
    },
    async syncCharacters(characterIds: string[], profileIds: string[]): Promise<JobView[]> {
      for (const c of characterIds) if (!charById(c)) throw new DemoError(translate("未找到角色"), "not_found");
      const known = new Set(host.profiles().map((p) => p.id));
      if (profileIds.some((p) => !known.has(p))) throw new DemoError(translate("所选配置文件已不存在"), "not_found");
      const plan = planSync(characterIds, profileIds);
      if (!plan.ok) throw new DemoError(plan.error, "invalid");
      return plan.jobs.map((pj) => addPlanned([pj], "sync", { characterIds: pj.spec.characters, estimate: 0 })[0]!);
    },
  };
}
