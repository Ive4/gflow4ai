/**
 * FlowDriver against a scripted Flow (tests/fakeFlow.ts) through the real TabControl: projects, characters,
 * extend, edit and uploads (docs/build-2.0/spec.md AC-PRJ, AC-CHR, AC-OPT-08, AC-EXT, AC-EDT).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { TabControl } from "../src/main/chrome/tab";
import { FlowDriver, FlowError, type DriverCharacter, type DriverContext, type DriverHooks, type ProjectPlan } from "../src/main/flow/driver";
import { saveMedia } from "../src/main/flow/download";
import { FakeFlow, be, mediaEntry } from "./fakeFlow";
import { LIGHT_URL, LightWatch } from "../src/main/flow/lightwatch";
import { priceGate, type FlowRefs, type JobSpec } from "../../src/studio/domain/flow";
import { STORE_PROJECT_TITLE, storeTitleFor } from "../../src/studio/domain/project";
import { RECOVERY_NOTE } from "../../src/studio/domain/lightwait";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const fast = { open: 2000, page: 2000, ui: 1500, upload: 2000, submit: 2000, image: 3000, video: 3000, nudge: 60_000, url: 2000, upscale: 3000, export: 3000 };

interface Calls {
  stages: string[];
  projects: { id: string; role: string; created: boolean; title: string | null }[];
  broken: string[];
  built: { id: string; ref: string; store: string }[];
  created: { id: string; ref: string; store: string }[];
  failed: string[];
  uploads: { token: string; project: string; media: string; item: string }[];
  gone: string[];
  pressed: number[];
  submitted: FlowRefs[];
  outputs: { index: number; mediaId: string; file: string }[];
  credits: number[];
  lost: { ids: string[]; total: number }[];
}

function harness(flow: FakeFlow, over: { agreeImageRights?: boolean; spec: JobSpec; project?: ProjectPlan; store?: string | null; characters?: DriverCharacter[]; cap?: number; assets?: Record<string, { file: string; kind: "image" | "video"; rights: boolean }>; uploads?: Record<string, { mediaId: string; itemId: string }>; timeouts?: Partial<typeof fast> & { silent?: number } }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-driver-"));
  dirs.push(dir);
  const tab = new TabControl(flow, { sleep: () => new Promise((r) => setImmediate(r)), random: () => 0 });
  const calls: Calls = { stages: [], projects: [], broken: [], built: [], created: [], failed: [], uploads: [], gone: [], pressed: [], submitted: [], outputs: [], credits: [], lost: [] };
  const abort = new AbortController();
  const ctx: DriverContext = {
    tab,
    job: { id: "job-1", spec: over.spec, flow: null, saved: new Set() },
    project: over.project ?? { kind: "work", use: null, title: "Flow Studio · 03/11 · #1" },
    store: { projectId: over.store ?? null, title: STORE_PROJECT_TITLE },
    characters: over.characters ?? [],
    checkPrice: (live, estimate, fixed) => priceGate({ live, estimate, cap: over.cap ?? 20, kind: over.spec.mode === "image" ? "image" : "video", fixed }),
    asset: (token) => {
      const a = over.assets?.[token];
      return a ? { file: a.file, ext: path.extname(a.file).slice(1), kind: a.kind, rightsConfirmed: a.rights } : null;
    },
    uploadRef: (token, pid) => {
      const u = over.uploads?.[`${token}@${pid}`];
      return u ? { mediaId: u.mediaId, itemId: u.itemId } : null;
    },
    ...(over.agreeImageRights === undefined ? {} : { agreeImageRights: () => over.agreeImageRights! }),
    uploadDir: path.join(dir, "up"),
    exportDir: path.join(dir, "exports"),
    destBase: (i) => path.join(dir, "lib", `out-${i}`),
    download: async (url, destBase) => {
      const file = `${destBase}.mp4`;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, url);
      return { file, bytes: url.length, sha256: "x", kind: "video", mime: "video/mp4", ext: "mp4" };
    },
    saveFile: async (file, destBase) => saveMedia(fs.createReadStream(file), destBase, { maxBytes: 1e9, declared: fs.statSync(file).size }),
    signal: abort.signal,
    log: () => {},
    timeouts: { ...fast, ...over.timeouts },
  };
  const hooks: DriverHooks = {
    stage: (s, note) => calls.stages.push(note ? `${s}:${note}` : s),
    projectReady: (p) => calls.projects.push(p),
    projectBroken: (id) => calls.broken.push(id),
    characterBuilt: (id, ref, store) => calls.built.push({ id, ref, store }),
    characterCreated: (id, ref, store) => calls.created.push({ id, ref, store }),
    characterFailed: (id) => calls.failed.push(id),
    uploaded: (token, project, media, item) => calls.uploads.push({ token, project, media, item }),
    uploadGone: (token) => calls.gone.push(token),
    credits: (n) => calls.credits.push(n),
    pressing: (p) => calls.pressed.push(p),
    submitted: (refs) => calls.submitted.push(refs),
    output: ({ index, mediaId, result }) => calls.outputs.push({ index, mediaId, file: result.file }),
    lost: (ids, total) => calls.lost.push({ ids, total }),
  };
  return { driver: new FlowDriver(ctx, hooks), calls, dir, ctx };
}

const omni = (prompt: string, over: Partial<JobSpec> = {}): JobSpec => ({ mode: "video_text", prompt, model: "omni-1.1-flash", aspect: "16:9", count: 1, resolution: "360p", durationSec: 4, ...over });
const P = "11111111-0000-4000-8000-000000000001";

describe("Omni 1.2 slider", () => {
  it("recovers an accepted 15-second job without touching settings or pressing again", async () => {
    const flow = new FakeFlow({ listing: true });
    const mediaId = "aaaaaaaa-0000-4000-8000-00000000000a";
    const itemId = "bbbbbbbb-0000-4000-8000-00000000000b";
    flow.addProject(P, "Flow Studio · recovery").items.set(itemId, { media: [mediaId], scene: null });
    flow.media.set(mediaId, { pid: P, item: itemId, kind: "video", done: true });
    const h = harness(flow, { spec: omni("Adult vlogger", { model: "omni-1.2-flash", durationSec: 15 }), project: { kind: "source", projectId: P } });
    h.ctx.job.flow = { projectId: P, outputs: [{ mediaId, itemId }] };
    await h.driver.run();
    expect(h.calls.pressed).toEqual([]);
    expect(flow.log.filter((entry) => entry.startsWith("duration:"))).toEqual([]);
    expect(h.calls.outputs).toHaveLength(1);
  });
  it("reads back 15 seconds and presses only once at the live price", async () => {
    const flow = new FakeFlow({ price: 20 });
    const h = harness(flow, { spec: omni("Vietnamese adult vlogger", { model: "omni-1.2-flash", durationSec: 15 }) });
    await h.driver.run();
    expect(flow.log).toContain("duration:15");
    expect(h.calls.pressed).toEqual([20]);
    expect(h.calls.outputs).toHaveLength(1);
  });
  it("refuses 15 seconds on an account capped at 10 before Create", async () => {
    const flow = new FakeFlow({ sliderMax: 10 });
    const h = harness(flow, { spec: omni("Vietnamese adult vlogger", { model: "omni-1.2-flash", durationSec: 15 }) });
    await expect(h.driver.run()).rejects.toMatchObject({ code: "option_locked" });
    expect(h.calls.pressed).toEqual([]);
  });
  it("never presses Create when the slider ignores input", async () => {
    const flow = new FakeFlow({ sliderStuck: true });
    const h = harness(flow, { spec: omni("Vietnamese adult vlogger", { model: "omni-1.2-flash", durationSec: 15 }), timeouts: { ui: 100 } });
    await expect(h.driver.run()).rejects.toBeDefined();
    expect(h.calls.pressed).toEqual([]);
  });
});

describe("projects (AC-PRJ-01, AC-PRJ-04)", () => {
  it("first job of a profile makes a project from Flow's home, names it, and generates there", async () => {
    const flow = new FakeFlow({ price: 4 });
    const h = harness(flow, { spec: omni("A cat on a windowsill") });
    await h.driver.run();
    expect(h.calls.projects).toHaveLength(1);
    const made = h.calls.projects[0]!;
    expect(made).toMatchObject({ role: "work", created: true, title: "Flow Studio · 03/11 · #1" });
    expect(flow.projects.get(made.id)!.title).toBe("Flow Studio · 03/11 · #1");
    expect(flow.log).toContain("press:YhhmEf");
    expect(h.calls.pressed).toEqual([4]);
    expect(h.calls.submitted[0]!.projectId).toBe(made.id);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("a deleted work project is reported and replaced by a new one before generating", async () => {
    const flow = new FakeFlow();
    const h = harness(flow, { spec: omni("Rain"), project: { kind: "work", use: P, title: "Flow Studio · 03/11 · #2" } });
    await h.driver.run();
    expect(h.calls.broken).toEqual([P]);
    expect(h.calls.projects).toEqual([expect.objectContaining({ role: "work", created: true, title: "Flow Studio · 03/11 · #2" })]);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("an existing work project is used as is (no new project, no rename)", async () => {
    const flow = new FakeFlow();
    flow.addProject(P, "Flow Studio · 03/11 · #1");
    const h = harness(flow, { spec: omni("Sun"), project: { kind: "work", use: P, title: "" } });
    await h.driver.run();
    expect(h.calls.projects).toEqual([{ id: P, role: "work", created: false, title: null }]);
    expect(flow.log.filter((l) => l.startsWith("rename:"))).toEqual([]);
    expect(h.calls.submitted[0]!.projectId).toBe(P);
  });
});

describe("characters (AC-CHR-03, AC-CHR-04, AC-OPT-08)", () => {
  const portrait = (dir: string) => {
    const f = path.join(dir, "portrait.jpg");
    fs.writeFileSync(f, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    return f;
  };

  it("builds a missing character in the store project (0 credit), then mentions it with Flow's own id", async () => {
    const flow = new FakeFlow({ price: 8 });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-char-"));
    dirs.push(tmp);
    const chars: DriverCharacter[] = [{ id: "c-batu", name: "Bà Tư", ref: null, staleRef: null, build: { name: "Bà Tư", personality: "Hiền, hay cười", portraitFile: portrait(tmp), voice: { kind: "preset", preset: "Sulafat" } } }];
    const h = harness(flow, { spec: omni("@Bà Tư bưng tô phở", { mode: "video_ingredients", characters: ["c-batu"] }), characters: chars });
    await h.driver.run();

    const store = h.calls.projects.find((p) => p.role === "store")!;
    expect(store).toMatchObject({ created: true, title: storeTitleFor(store.id) });
    expect(flow.projects.get(store.id)!.title).toBe(storeTitleFor(store.id));
    const inFlow = flow.charactersIn(store.id);
    expect(inFlow).toEqual([{ ref: h.calls.built[0]!.ref, name: "Bà Tư", personality: "Hiền, hay cười", voice: "sulafat" }]);
    expect(h.calls.built).toEqual([{ id: "c-batu", ref: inFlow[0]!.ref, store: store.id }]);
    // Building cost nothing: the only press is the generation itself (8 credits).
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:MZZa6b"]);
    expect(flow.credits).toBe(960 - 8);
    expect(h.calls.stages).toContain("assets:Dựng nhân vật Bà Tư");
    const work = h.calls.projects.find((p) => p.role === "work")!;
    expect(h.calls.submitted[0]!.projectId).toBe(work.id);
    expect(work.id).not.toBe(store.id);
  });

  it("a half-made character's leftover name is cleared even when Flow ignores select-all", async () => {
    const flow = new FakeFlow();
    flow.selectAllIgnoredInName = true;
    const STORE = "22222222-0000-4000-8000-000000000002";
    const HALF = "33333333-0000-4000-8000-000000000009";
    flow.addProject(STORE, STORE_PROJECT_TITLE).characters.set(HALF, { name: "Bà Tư F", personality: "", voice: null });
    flow.addProject(P, "w");
    const chars: DriverCharacter[] = [{ id: "c-batu", name: "Bà Tư FS", ref: null, resumeRef: HALF, staleRef: null, build: { name: "Bà Tư FS", personality: "Hiền", portraitFile: "/nope.jpg", voice: { kind: "preset", preset: "Sulafat" } } }];
    const h = harness(flow, { spec: omni("@Bà Tư FS cười", { mode: "video_ingredients", characters: ["c-batu"] }), project: { kind: "work", use: P, title: "" }, store: STORE, characters: chars });
    await h.driver.run();
    expect(flow.charactersIn(STORE)).toEqual([{ ref: HALF, name: "Bà Tư FS", personality: "Hiền", voice: "sulafat" }]);
  });

  it("a preset Flow takes on click (dialog closes) still counts as set", async () => {
    const flow = new FakeFlow();
    flow.voiceAppliesOnClick = true;
    const STORE = "22222222-0000-4000-8000-000000000002";
    const HALF = "33333333-0000-4000-8000-000000000009";
    flow.addProject(STORE, STORE_PROJECT_TITLE).characters.set(HALF, { name: "Bà Tư", personality: "", voice: null });
    flow.addProject(P, "w");
    const chars: DriverCharacter[] = [{ id: "c-batu", name: "Bà Tư", ref: null, resumeRef: HALF, staleRef: null, build: { name: "Bà Tư", personality: "Hiền", portraitFile: "/nope.jpg", voice: { kind: "preset", preset: "Sulafat" } } }];
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), project: { kind: "work", use: P, title: "" }, store: STORE, characters: chars });
    await h.driver.run();
    expect(flow.charactersIn(STORE)).toEqual([{ ref: HALF, name: "Bà Tư", personality: "Hiền", voice: "sulafat" }]);
  });

  it("a build that stopped half way is finished on the same Flow character, not made again", async () => {
    const flow = new FakeFlow();
    const STORE = "22222222-0000-4000-8000-000000000002";
    const HALF = "33333333-0000-4000-8000-000000000009";
    flow.addProject(STORE, STORE_PROJECT_TITLE).characters.set(HALF, { name: "Bà Tư", personality: "", voice: null });
    flow.addProject(P, "w");
    const chars: DriverCharacter[] = [{ id: "c-batu", name: "Bà Tư", ref: null, resumeRef: HALF, staleRef: null, build: { name: "Bà Tư", personality: "Hiền", portraitFile: "/nope.jpg", voice: { kind: "preset", preset: "Achernar" } } }];
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), project: { kind: "work", use: P, title: "" }, store: STORE, characters: chars });
    await h.driver.run();
    expect(flow.log.some((l) => l.startsWith("upload:portrait"))).toBe(false);
    expect(h.calls.created).toEqual([]);
    expect(h.calls.built).toEqual([{ id: "c-batu", ref: HALF, store: STORE }]);
    expect(flow.charactersIn(STORE)).toEqual([{ ref: HALF, name: "Bà Tư", personality: "Hiền", voice: "achernar" }]);
  });

  it("a character already built in this profile is not built again", async () => {
    const flow = new FakeFlow();
    const STORE = "22222222-0000-4000-8000-000000000002";
    const REF = "33333333-0000-4000-8000-000000000003";
    flow.addProject(STORE, STORE_PROJECT_TITLE).characters.set(REF, { name: "Bà Tư", personality: "", voice: "sulafat" });
    flow.addProject(P, "Flow Studio · 03/11 · #1");
    const chars: DriverCharacter[] = [{ id: "c-batu", name: "Bà Tư", ref: REF, staleRef: null, build: { name: "Bà Tư", personality: "", portraitFile: "/nope.jpg", voice: { kind: "auto" } } }];
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), project: { kind: "work", use: P, title: "" }, store: STORE, characters: chars });
    await h.driver.run();
    expect(h.calls.built).toEqual([]);
    expect(flow.log.some((l) => l.includes("/character"))).toBe(false);
    expect(flow.charactersIn(STORE)).toHaveLength(1);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("stops before generating when Flow flags an ingredient the model does not take", async () => {
    const flow = new FakeFlow({ rejectIngredients: true });
    const STORE = "22222222-0000-4000-8000-000000000002";
    const REF = "33333333-0000-4000-8000-000000000003";
    flow.addProject(STORE, STORE_PROJECT_TITLE).characters.set(REF, { name: "Minh", personality: "", voice: null });
    flow.addProject(P, "w");
    const chars: DriverCharacter[] = [{ id: "c-minh", name: "Minh", ref: REF, staleRef: null, build: { name: "Minh", personality: "", portraitFile: "/x.jpg", voice: { kind: "auto" } } }];
    const h = harness(flow, { spec: omni("@Minh chạy", { mode: "video_ingredients", model: "veo-3.1-quality", resolution: undefined, durationSec: undefined, characters: ["c-minh"] }), project: { kind: "work", use: P, title: "" }, store: STORE, characters: chars, cap: 200 });
    await expect(h.driver.run()).rejects.toMatchObject({ kind: "content", code: "ingredient_rejected" });
    expect(h.calls.pressed).toEqual([]);
    expect(flow.log.some((l) => l.startsWith("press:"))).toBe(false);
  });
});

describe("extend (AC-EXT-02, AC-EXT-03)", () => {
  // Flow 12/2026 extends every video with Omni 1.2 Flash (live run 29/12/2026 on win-03, docs/qa/runs); the old
  // Veo extend no longer exists, so a job queued for it stops before anything is opened or pressed.
  it("an extension queued for the old Veo extend is refused before any press, 0 credit", async () => {
    const flow = new FakeFlow({ price: 10 });
    const pr = flow.addProject(P, "w");
    const ITEM = "44444444-0000-4000-8000-000000000004";
    const MEDIA = "55555555-0000-4000-8000-000000000005";
    pr.items.set(ITEM, { media: [MEDIA], scene: null });
    const spec: JobSpec = { mode: "video_extend", prompt: "Night falls", model: "veo-3.1-lite", aspect: "16:9", count: 1, source: { jobId: "j0", index: 0, mediaId: MEDIA, itemId: ITEM, projectId: P } };
    const h = harness(flow, { spec });
    await expect(h.driver.run()).rejects.toMatchObject({ kind: "content", code: "extend_legacy" });
    expect(h.calls.pressed).toEqual([]);
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual([]);
  });
});

describe("edit (AC-EDT-01, AC-EDT-03, AC-EDT-04)", () => {
  const video = (dir: string) => {
    const f = path.join(dir, "clip.mp4");
    fs.writeFileSync(f, Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypmp42"), Buffer.alloc(32)]));
    return f;
  };
  const TOKEN = "0123456789abcdef0123456789abcdef";

  it("Omni 1.2: edits the version the job names, picked from the history, never the newest one", async () => {
    const flow = new FakeFlow({ price: 3 });
    const pr = flow.addProject(P, "w");
    const ITEM = "44444444-0000-4000-8000-000000000004";
    const SRC = "55555555-0000-4000-8000-000000000005";
    pr.items.set(ITEM, { media: [SRC, "66666666-0000-4000-8000-000000000006"], scene: null });
    const spec: JobSpec = { mode: "video_edit", prompt: "Make it snow", model: "omni-1.2-flash", aspect: "16:9", count: 1, durationSec: 3, resolution: "360p", source: { jobId: "j0", index: 0, mediaId: SRC, itemId: ITEM, projectId: P } };
    const h = harness(flow, { spec });
    await h.driver.run();
    expect(flow.log).toContain("version:0");
    expect(flow.log).toContain(`edit-of:${SRC}`);
    expect(flow.log).toContain("press:jIps6");
  });

  it("edits a Flow video in its edit view (new version of the same item)", async () => {
    const flow = new FakeFlow({ price: 10 });
    const pr = flow.addProject(P, "w");
    const ITEM = "44444444-0000-4000-8000-000000000004";
    pr.items.set(ITEM, { media: ["55555555-0000-4000-8000-000000000005"], scene: null });
    const spec: JobSpec = { mode: "video_edit", prompt: "Make it snow", model: "omni-1.1-flash", aspect: "16:9", count: 1, source: { jobId: "j0", index: 0, mediaId: "55555555-0000-4000-8000-000000000005", itemId: ITEM, projectId: P } };
    const h = harness(flow, { spec });
    await h.driver.run();
    expect(flow.log).toContain("press:jIps6");
    expect(h.calls.submitted[0]!.outputs).toEqual([{ mediaId: expect.not.stringMatching("55555555"), itemId: ITEM }]);
    expect(pr.items.get(ITEM)!.media).toHaveLength(2);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("uploads a confirmed video once (Flow's rights dialog answered with plain Agree), then edits it", async () => {
    const flow = new FakeFlow({ price: 20 });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-edit-"));
    dirs.push(tmp);
    flow.addProject(P, "w");
    flow.nextUpload("video");
    const spec: JobSpec = { mode: "video_edit", prompt: "Warmer colours", model: "omni-1.1-flash", aspect: "16:9", count: 1, editVideo: TOKEN };
    const h = harness(flow, { spec, project: { kind: "work", use: P, title: "" }, assets: { [TOKEN]: { file: video(tmp), kind: "video", rights: true } } });
    await h.driver.run();
    expect(flow.log).toContain("rights:agreed");
    expect(h.calls.uploads).toEqual([{ token: TOKEN, project: P, media: expect.any(String), item: expect.any(String) }]);
    expect(flow.log).toContain(`navigate:/project/${P}/edit/${h.calls.uploads[0]!.item}`);
    expect(h.calls.pressed).toEqual([20]);

    // Second job with the same video in the same project: no upload.
    const flow2 = flow;
    const before = flow2.log.filter((l) => l.startsWith("upload:")).length;
    const u = h.calls.uploads[0]!;
    const h2 = harness(flow2, { spec, project: { kind: "work", use: P, title: "" }, assets: { [TOKEN]: { file: video(tmp), kind: "video", rights: true } }, uploads: { [`${TOKEN}@${P}`]: { mediaId: u.media, itemId: u.item } } });
    await h2.driver.run();
    expect(flow2.log.filter((l) => l.startsWith("upload:")).length).toBe(before);
    expect(h2.calls.uploads).toEqual([]);
    expect(h2.calls.outputs).toHaveLength(1);
  });

  it("never uploads a video whose rights the user did not confirm", async () => {
    const flow = new FakeFlow();
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-edit-"));
    dirs.push(tmp);
    flow.addProject(P, "w");
    const spec: JobSpec = { mode: "video_edit", prompt: "x", model: "omni-1.1-flash", aspect: "16:9", count: 1, editVideo: TOKEN };
    const h = harness(flow, { spec, project: { kind: "work", use: P, title: "" }, assets: { [TOKEN]: { file: video(tmp), kind: "video", rights: false } } });
    const err = await h.driver.run().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(FlowError);
    expect(err).toMatchObject({ kind: "content", code: "rights" });
    expect(flow.log.some((l) => l.startsWith("upload:"))).toBe(false);
  });
});

describe("build 2.0 driver rules that stop before generating (live-safe, 0 credit)", () => {
  const portrait = (dir: string) => {
    const f = path.join(dir, "portrait.jpg");
    fs.writeFileSync(f, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    return f;
  };
  const char = (dir: string, over: Partial<DriverCharacter["build"]> = {}): DriverCharacter[] => [
    { id: "c-batu", name: "Bà Tư", ref: null, staleRef: null, build: { name: "Bà Tư", personality: "Hiền", portraitFile: portrait(dir), voice: { kind: "preset", preset: "Sulafat" }, ...over } },
  ];
  const tmp = () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), "fs-rule-"));
    dirs.push(d);
    return d;
  };

  it("AC-PRJ-01: a work project Flow would not rename still runs the job (rename failure is not fatal)", async () => {
    const flow = new FakeFlow({ titleField: false });
    const h = harness(flow, { spec: omni("A kite over the dunes") });
    await h.driver.run();
    expect(h.calls.projects).toEqual([expect.objectContaining({ role: "work", created: true, title: null })]);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("AC-PRJ-05: a project the user made is never opened, renamed or added to", async () => {
    const flow = new FakeFlow();
    const MINE = "99999999-0000-4000-8000-000000000009";
    flow.addProject(MINE, "Dự án của anh");
    const h = harness(flow, { spec: omni("Night market") });
    await h.driver.run();
    expect(flow.projects.get(MINE)!.title).toBe("Dự án của anh");
    expect(flow.projects.get(MINE)!.items.size).toBe(0);
    expect(flow.log.filter((l) => l.includes(MINE))).toEqual([]);
    expect(h.calls.submitted[0]!.projectId).not.toBe(MINE);
  });

  it("AC-CHR-07: a same-name character the user made is ignored — the app builds and mentions its own", async () => {
    const flow = new FakeFlow();
    const MINE = "99999999-0000-4000-8000-000000000009";
    const mine = flow.addProject(MINE, "Dự án của anh");
    mine.characters.set("88888888-0000-4000-8000-000000000008", { name: "Bà Tư", personality: "của anh", voice: null });
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), characters: char(tmp()) });
    await h.driver.run();
    const built = h.calls.built[0]!;
    expect(built.ref).not.toBe("88888888-0000-4000-8000-000000000008");
    expect(built.store).not.toBe(MINE);
    expect(flow.lastMentions()).toEqual([{ id: built.ref, name: "Bà Tư" }]);
    expect(mine.characters.get("88888888-0000-4000-8000-000000000008")).toMatchObject({ name: "Bà Tư", personality: "của anh" });
  });

  it("AC-CHR-09: a balance drop while building a character stops the job before generating", async () => {
    const flow = new FakeFlow({ characterPrice: 5, creditsOnLoad: true });
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), characters: char(tmp()) });
    await expect(h.driver.run()).rejects.toMatchObject({ kind: "price", code: "character_price", message: "Flow trừ 5 credit khi dựng nhân vật Bà Tư — em dừng, không tạo video" });
    expect(h.calls.pressed).toEqual([]);
    expect(h.calls.failed).toEqual(["c-batu"]);
    expect(h.calls.built).toEqual([]);
  });

  it("AC-VOI-03: a voice Flow no longer has fails the build and the job before anything is sent", async () => {
    const flow = new FakeFlow({ voices: ["Achernar", "Puck"] });
    const h = harness(flow, { spec: omni("@Bà Tư cười", { mode: "video_ingredients", characters: ["c-batu"] }), characters: char(tmp()) });
    await expect(h.driver.run()).rejects.toMatchObject({ code: "voice_missing", message: "Flow không còn giọng Sulafat cho tài khoản này" });
    expect(h.calls.failed).toEqual(["c-batu"]);
    expect(h.calls.pressed).toEqual([]);
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual([]);
  });

  it("AC-OPT-05: an Omni option Flow does not offer is a temporary error before generating", async () => {
    const flow = new FakeFlow({ durations: [4, 6, 8] });
    const h = harness(flow, { spec: omni("Waves", { durationSec: 10 }) });
    await expect(h.driver.run()).rejects.toMatchObject({ kind: "transient", code: "option_missing", message: "Flow không có tuỳ chọn 10 giây" });
    expect(h.calls.pressed).toEqual([]);
    expect(h.calls.submitted).toEqual([]);
  });
});

describe("upscale (AC-UPS-02, AC-UPS-04)", () => {
  const MEDIA = "aaaaaaaa-0000-4000-8000-00000000000a";
  const ITEM = "bbbbbbbb-0000-4000-8000-00000000000b";
  const up = (): JobSpec => ({ mode: "video_upscale", prompt: "Egg coffee", model: "veo-3.1-lite", aspect: "16:9", count: 1, upscaleTo: "1080p", source: { jobId: "j0", index: 0, mediaId: MEDIA, itemId: ITEM, projectId: P } });
  const seed = (flow: FakeFlow) => flow.addProject(P, "Flow Studio · 03/11 · #1").items.set(ITEM, { media: [MEDIA], scene: null });

  it("picks 1080p in the video's Download menu (0 credit) and saves the _upsampled copy", async () => {
    const flow = new FakeFlow();
    seed(flow);
    const h = harness(flow, { spec: up(), project: { kind: "source", projectId: P } });
    await h.driver.run();
    expect(flow.log).toContain("press:p0UkFb");
    expect(h.calls.submitted[0]).toEqual({ projectId: P, outputs: [{ mediaId: `${MEDIA}_upsampled`, itemId: ITEM }] });
    expect(h.calls.outputs).toEqual([expect.objectContaining({ index: 0, mediaId: `${MEDIA}_upsampled` })]);
    expect(flow.credits).toBe(960);
  });

  it("opens the job's own version from the history when Flow shows a newer one (after an extend)", async () => {
    const flow = new FakeFlow();
    const NEWER = "cccccccc-0000-4000-8000-00000000000c";
    flow.addProject(P, "Flow Studio · 03/11 · #1").items.set(ITEM, { media: [MEDIA, NEWER], scene: null });
    const h = harness(flow, { spec: up(), project: { kind: "source", projectId: P } });
    await h.driver.run();
    expect(flow.log).toContain("version:0");
    expect(h.calls.outputs).toEqual([expect.objectContaining({ index: 0, mediaId: `${MEDIA}_upsampled` })]);
  });

  it("AC-UPS-02: a price shown on the upscale entry is never pressed", async () => {
    const flow = new FakeFlow({ upscaleLabel: "1080p Upscaled · 20 credits" });
    seed(flow);
    const h = harness(flow, { spec: up(), project: { kind: "source", projectId: P } });
    await expect(h.driver.run()).rejects.toMatchObject({ kind: "price", code: "upscale_price", message: "Flow tính credit cho bản nâng (20 credit) — em không bấm" });
    expect(flow.log).not.toContain("press:p0UkFb");
    expect(h.calls.submitted).toEqual([]);
  });
});

describe("chờ nhẹ through the real driver (docs/build-2.1 AC-DHT-01/03/04)", () => {
  const light = (h: ReturnType<typeof harness>, mode: "light" | "closed", over: Partial<ConstructorParameters<typeof LightWatch>[0]> = {}, flow?: FakeFlow) => {
    const events: string[] = [];
    h.ctx.light = new LightWatch({
      mode,
      jobMode: h.ctx.job.spec.mode,
      tab: h.ctx.tab,
      lease: () => ({ route: { kind: "direct" }, port: null, release: () => events.push("release"), onTakeover: () => () => {} }),
      closeChrome: async () => {
        events.push("close");
        // Like the real Chrome exit: the Flow tab is gone for the rest of the job.
        if (flow) flow.closed = true;
        return true;
      },
      acceptedAt: () => Date.now(),
      note: (n) => events.push(`note:${n.split(" · ")[0]}`),
      log: () => {},
      sleep: () => new Promise((r) => setTimeout(r, 3)),
      random: () => 0.5,
      ...over,
    });
    return events;
  };

  it("light: the page's own status read is reused from a tiny tab; one press, result saved", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 30 });
    const h = harness(flow, { spec: omni("Light wait") });
    const ev = light(h, "light");
    await h.driver.run();
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
    expect(flow.log).toContain(`navigate:${LIGHT_URL.replace("https://flow.google.com", "")}`);
    expect(flow.pageReads[0]).toMatch(/^jwpduf:/);
    expect(flow.pageReads.every((r) => /^(jwpduf|as29s):/.test(r))).toBe(true);
    expect(h.calls.outputs).toHaveLength(1);
    expect(ev).toContain("note:Chrome nghỉ nhẹ");
    expect(h.ctx.light!.tracking).toBe("light");
  });

  it("light: a refused control read keeps the job in Flow's page and it finishes as usual", async () => {
    const flow = new FakeFlow({ pagePolls: true, browserReadCode: 401 });
    const h = harness(flow, { spec: omni("Refused") });
    light(h, "light");
    await h.driver.run();
    expect(flow.log.some((l) => l.includes("manifest.json"))).toBe(false);
    expect(h.ctx.light!.tracking).toBe("browser");
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("closed: a refused HTTP/2 read after Chrome closed hands the same job back (light_recover), no second press", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 10_000 });
    const h = harness(flow, { spec: omni("Closed then refused") });
    let n = 0;
    const ev = light(h, "closed", {
      nodeRead: async () => {
        n++;
        return n === 1 ? { code: 200, body: be("jwpduf", [null, 1, [...flow.media.entries()].map(([m, x]) => mediaEntry(m, x.pid, x.item, 2))]), retryAfter: null, via: "h2" } : { code: 401, body: "", retryAfter: null, via: "h2" };
      },
    }, flow);
    const e = await h.driver.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(FlowError);
    expect((e as FlowError).code).toBe("light_recover");
    expect(ev.slice(0, 1)).toEqual(["close"]);
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
    expect(h.calls.submitted).toHaveLength(1);
    expect(h.calls.outputs).toHaveLength(0);
  });

  it("light: a refused signed link is looked up once more and downloaded once more (AC-DHT-09)", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 20 });
    const h = harness(flow, { spec: omni("Refused link") });
    light(h, "light");
    const tried: string[] = [];
    const ok = h.ctx.download;
    h.ctx.download = async (url, dest, signal) => {
      tried.push(url);
      if (!url.includes("Signature=s2")) throw new Error("Máy chủ từ chối tải (403)");
      return ok(url, dest, signal);
    };
    await h.driver.run();
    expect(tried).toHaveLength(2);
    expect(tried[1]).toContain("Signature=s2");
    expect(flow.pageReads.filter((r) => r.startsWith("as29s:"))).toHaveLength(1);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("closed: a link refused twice hands the same job back to Flow's page instead of failing it", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 20 });
    const h = harness(flow, { spec: omni("Refused twice") });
    light(h, "closed", {
      nodeRead: async (req) => {
        const rpc = new URL(req.url).searchParams.get("rpcids");
        const entries = [...flow.media.entries()].map(([m, x]) => mediaEntry(m, x.pid, x.item, x.done ? 3 : 2));
        return { code: 200, body: be(rpc === "as29s" ? "as29s" : "jwpduf", rpc === "as29s" ? entries : [null, 1, entries]).replace(/Signature=s/g, rpc === "as29s" ? "Signature=s2" : "Signature=s"), retryAfter: null, via: "h2" };
      },
    }, flow);
    h.ctx.download = async () => {
      throw new Error("Máy chủ từ chối tải (403)");
    };
    const e = await h.driver.run().catch((x: unknown) => x);
    expect((e as FlowError).code).toBe("light_recover");
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
  });

  it("closed: Flow done over HTTP/2 while Chrome is gone → the result is saved without the tab (P0b live bug, 04/11)", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 20 });
    const h = harness(flow, { spec: omni("Closed done") });
    const ev = light(h, "closed", {
      nodeRead: async (req) => {
        const rpc = new URL(req.url).searchParams.get("rpcids");
        const entries = [...flow.media.entries()].map(([m, x]) => mediaEntry(m, x.pid, x.item, x.done ? 3 : 2));
        return { code: 200, body: be(rpc === "as29s" ? "as29s" : "jwpduf", rpc === "as29s" ? entries : [null, 1, entries]), retryAfter: null, via: "h2" };
      },
    }, flow);
    await h.driver.run();
    expect(flow.closed).toBe(true);
    expect(ev).toContain("close");
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
    expect(h.calls.outputs).toHaveLength(1);
  });

  it("closed: no signed link once Chrome is gone hands the job back instead of touching the dead tab", async () => {
    const flow = new FakeFlow({ pagePolls: true, doneAfterMs: 20 });
    const h = harness(flow, { spec: omni("Closed no link") });
    light(h, "closed", {
      nodeRead: async (req) => {
        const rpc = new URL(req.url).searchParams.get("rpcids");
        const entries = [...flow.media.entries()].map(([m, x]) => mediaEntry(m, x.pid, x.item, x.done ? 3 : 2));
        // Status reads work; the media lookup answers without any link.
        return { code: 200, body: rpc === "as29s" ? be("as29s", []) : be("jwpduf", [null, 1, entries]).replace(/https:\/\/flow-content\.google[^"\\]*/g, ""), retryAfter: null, via: "h2" };
      },
    }, flow);
    const e = await h.driver.run().catch((x: unknown) => x);
    expect((e as FlowError).code).toBe("light_recover");
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
    expect(h.calls.outputs).toHaveLength(0);
  });
});

describe("Flow remembers \"Tác nhân\" mode (live 04/11/2026, casapartment)", () => {
  it("a new project in agent mode counts as ready; the agent is turned off before settings; one press", async () => {
    const flow = new FakeFlow({ agentMode: true });
    const h = harness(flow, { spec: omni("Agent account") });
    await h.driver.run();
    expect(flow.log).toContain("agent:off");
    expect(flow.log.indexOf("agent:off")).toBeLessThan(flow.log.findIndex((l) => l.startsWith("press:")));
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
    expect(h.calls.outputs).toHaveLength(1);
    expect(h.calls.projects.filter((p) => p.created)).toHaveLength(1);
  });
});

describe("takes Flow did not make (docs/build-2.1 AC-DHT-21)", () => {
  const two = (prompt: string) => omni(prompt, { count: 2 });
  const quick = { silent: 40, url: 300 };

  it("a take Flow drops (gone from its project, never mentioned again): the other is saved, the job is done", async () => {
    const flow = new FakeFlow({ takes: ["ok", "drop"], listing: true });
    const h = harness(flow, { spec: two("Veo x2, one dropped"), timeouts: quick });
    await h.driver.run();
    const [made, dropped] = h.calls.submitted[0]!.outputs;
    expect(h.calls.outputs.map((o) => o.mediaId)).toEqual([made!.mediaId]);
    expect(h.calls.lost).toEqual([{ ids: [dropped!.mediaId], total: 2 }]);
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual(["press:YhhmEf"]);
  });

  it("a take Flow reports as failed: the other is saved, the failed one is reported, one press", async () => {
    const flow = new FakeFlow({ takes: ["fail", "ok"] });
    const h = harness(flow, { spec: two("One failed take") });
    await h.driver.run();
    const [failed, made] = h.calls.submitted[0]!.outputs;
    expect(h.calls.outputs.map((o) => o.mediaId)).toEqual([made!.mediaId]);
    expect(h.calls.outputs[0]!.index).toBe(1);
    expect(h.calls.lost).toEqual([{ ids: [failed!.mediaId], total: 2 }]);
  });

  it("every take failed: the job fails as a generation error and nothing is saved", async () => {
    const flow = new FakeFlow({ takes: ["fail", "fail"] });
    const h = harness(flow, { spec: two("All failed") });
    const e = await h.driver.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(FlowError);
    expect((e as FlowError).kind).toBe("generation");
    expect(h.calls.outputs).toHaveLength(0);
    expect(h.calls.lost).toHaveLength(0);
  });

  it("a silent take Flow's project still holds is never written off: no link yet, the job is retried later", async () => {
    const flow = new FakeFlow({ takes: ["ok", "stall"], listing: true });
    const h = harness(flow, { spec: two("Still there"), timeouts: quick });
    const e = await h.driver.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(FlowError);
    expect((e as FlowError).code).toBe("no_url");
    expect(h.calls.outputs.map((o) => o.mediaId)).toEqual([h.calls.submitted[0]!.outputs[0]!.mediaId]);
    expect(h.calls.lost).toHaveLength(0);
  });
});

describe("Flow's image-rights question (build 2.0 AC-OPT-09)", () => {
  it("is never answered by the app: the job stops before anything is generated and waits for the account's owner", async () => {
    const flow = new FakeFlow({ imageRights: true });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-img-"));
    dirs.push(tmp);
    const img = path.join(tmp, "cat.jpg");
    fs.writeFileSync(img, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    const h = harness(flow, { spec: { mode: "video_ingredients", prompt: "The cat walks by", model: "veo-3.1-lite", aspect: "16:9", count: 1, refImages: ["tok-cat"] }, assets: { "tok-cat": { file: img, kind: "image", rights: false } } });
    const e = await h.driver.run().catch((x: unknown) => x);
    expect(e).toBeInstanceOf(FlowError);
    expect((e as FlowError).kind).toBe("consent");
    expect(flow.log.filter((l) => l.startsWith("press:"))).toEqual([]);
    expect(flow.log).not.toContain("imageRights:agreed");
    expect(h.calls.pressed).toEqual([]);
  });

  const withCat = () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-img-"));
    dirs.push(tmp);
    const img = path.join(tmp, "cat.jpg");
    fs.writeFileSync(img, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    return { spec: { mode: "video_ingredients", prompt: "The cat walks by", model: "veo-3.1-lite", aspect: "16:9", count: 1, refImages: ["tok-cat"] } as JobSpec, assets: { "tok-cat": { file: img, kind: "image" as const, rights: false } } };
  };

  it("AC-FIX-10: with the setting on the app agrees once, whatever language Flow asks in", async () => {
    for (const text of ["Rights to use this image Make sure you have the necessary rights", "この画像を使用する権利", "Derechos para usar esta imagen"]) {
      const flow = new FakeFlow({ imageRights: true, imageRightsText: text });
      const h = harness(flow, { ...withCat(), agreeImageRights: true });
      // The fake has no image library, so the run ends waiting for the uploaded image; what matters here is that
      // the question was answered exactly once and no longer stops the profile.
      const e = await h.driver.run().catch((x: unknown) => x);
      expect(flow.log.filter((l) => l === "imageRights:agreed")).toHaveLength(1);
      expect((e as FlowError).code).not.toBe("image_rights");
    }
  });

  it("AC-FIX-10: with the setting off the question is left for the owner, in any language", async () => {
    const flow = new FakeFlow({ imageRights: true, imageRightsText: "この画像を使用する権利" });
    const h = harness(flow, { ...withCat(), agreeImageRights: false });
    const e = await h.driver.run().catch((x: unknown) => x);
    expect((e as FlowError).code).toBe("image_rights");
    expect(flow.log).not.toContain("imageRights:agreed");
    expect(h.calls.pressed).toEqual([]);
  });
});

