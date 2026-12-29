/**
 * A scripted stand-in for one Chrome tab showing Google Flow, at the CDP level: the real TabControl and
 * FlowDriver run against it. It answers the driver's DOM probes from a small model of Flow's pages (home,
 * project, character editor, edit view, scene), turns clicks/keys/text into state changes and emits the
 * network responses Flow would (shapes from docs/build-2.0/evidence/ui-map-p3.md and the fixtures).
 * Only what the driver uses is modelled; anything else fails loudly.
 */
import fs from "node:fs";
import path from "node:path";
import type { TabChannel } from "../src/main/chrome/tab";

const UUID = (n: number, tag = "f") => `${tag.repeat(8).slice(0, 8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ORIGIN = "https://flow.google.com";
const BE = (rpc: string) => `${ORIGIN}/_/AiSandboxAngularFrontend/data/batchexecute?rpcids=${rpc}&source-path=%2F`;

export function be(rpc: string, data: unknown): string {
  const frame = JSON.stringify([["wrb.fr", rpc, JSON.stringify(data), null, null, null, "generic"]]);
  return `)]}'\n\n${frame.length}\n${frame}\n`;
}

/** A media entry as Flow's responses carry it: `[mediaId, projectId, itemId, …, meta]`, status at meta[8]. */
export function mediaEntry(mediaId: string, projectId: string, itemId: string, status: number, kind: "video" | "image" = "video", extra: unknown[] = []) {
  const meta = [[1793700000, 0], "prompt", null, null, null, null, null, null, [status]];
  const url = status === 3 ? `https://flow-content.google/${kind}/${mediaId}?Expires=1&KeyName=k&Signature=s` : null;
  return [mediaId, projectId, itemId, null, null, meta, url, ...extra];
}

interface Character {
  name: string;
  personality: string;
  voice: string | null;
  deleted?: boolean;
}

interface Project {
  title: string;
  characters: Map<string, Character>;
  items: Map<string, { media: string[]; scene: string | null }>;
  scenes: Map<string, string[]>;
}

type Focus = "prompt" | "title" | "search" | "name" | "personality" | "sample" | "performance" | "voiceSearch" | "duration" | null;
type Overlay = null | "settings" | "modelMenu" | "picker" | "projectSelect" | "timelineMenu" | "voice" | "rights" | "imageRights" | "downloadMenu";

interface Ctl {
  name: string;
  x: number;
  y: number;
  act: () => void;
}

export interface FakeOptions {
  /** Chips the chosen model rejects are flagged (AC-OPT-08). */
  rejectIngredients?: boolean;
  /** Price in the generate tooltip; null = no tooltip. */
  price?: number | null;
  /** Ask the rights question when a video is uploaded. */
  rightsDialog?: boolean;
  /** Delay (ms of wall time) before media are done. */
  doneAfterMs?: number;
  /** The project page has an editable title (false = rename cannot be done). */
  titleField?: boolean;
  /** Omni durations the settings panel offers. */
  durations?: number[];
  sliderMax?: number;
  sliderStuck?: boolean;
  /** Credits Flow takes when a character is made from a portrait (live Flow: 0). */
  characterPrice?: number;
  /** Flow reads the credit balance whenever a project page loads. */
  creditsOnLoad?: boolean;
  /** Preset voices this account has. */
  voices?: string[];
  /** Text of the upscale entry in a video's Download menu (live Flow 03/11/2026: no price on it). */
  upscaleLabel?: string;
  /** The page polls the status of what it just generated (a `jwpduf` POST with Chrome's wire headers). */
  pagePolls?: boolean;
  /** HTTP status the page's own fetch (light wait) gets; 200 = answers like Flow. */
  browserReadCode?: number;
  /** The account's Flow remembers "Tác nhân" (agent) mode: the composer hides its settings button until it is off. */
  agentMode?: boolean;
  /**
   * What Flow does with each take of the next generations, by index: "fail" reports a failed status, "drop" removes
   * the take from the project and never mentions it again (live Veo ×2, 04/11/2026), "stall" keeps it in the
   * project as still being made but never mentions it again. Missing = made normally.
   */
  takes?: ("ok" | "fail" | "drop" | "stall")[];
  /** Opening a project page answers with Flow's listing of what the project holds. */
  listing?: boolean;
  /** Flow asks "Quyền sử dụng hình ảnh này" (Huỷ · Tôi đồng ý) when an image is uploaded (live 04/11/2026, one account). */
  imageRights?: boolean;
  /** Wording of that question (Flow shows it in the account's language). */
  imageRightsText?: string;
}

export class FakeFlow implements TabChannel {
  readonly targetId = "T1";
  closed = false;
  url = `${ORIGIN}/`;
  credits = 960;
  readonly projects = new Map<string, Project>();
  /** What happened, for assertions: "press:<rpc>", "upload:<kind>", "rename:<title>", "navigate:<path>"… */
  readonly log: string[] = [];
  readonly opts: Required<FakeOptions>;

  private listeners = new Set<(m: string, p: Record<string, unknown>) => void>();
  private seq = 0;
  private bodies = new Map<string, string>();
  private focus: Focus = null;
  private overlay: Overlay = null;
  /** "Tác nhân" chip pressed (see FakeOptions.agentMode). */
  agentOn = false;
  private prompt = "";
  private mentions: { id: string; name: string }[] = [];
  private pressedMentions: { id: string; name: string }[] = [];

  /** Character mentions in the prompt when generate was last pressed. */
  lastMentions() {
    return this.pressedMentions;
  }
  private chips: string[] = [];
  private extendMode = false;
  private title = "";
  private search = "";
  private pickerProject = "";
  private sample = "";
  private performance = "";
  private voicePick: string | null = null;
  /** Live Flow can take a searched preset the moment it is clicked and close the dialog. */
  voiceAppliesOnClick = false;
  private chooserOn = false;
  private pendingChooser: "image" | "video" | "portrait" | null = null;
  private pendingVideo: string | null = null;
  private downloadPath: string | null = null;
  private selectedClip = -1;
  private settings = { kind: "video", vmode: "frames", aspect: "16:9", model: "Omni 1.1 Flash", res: "360p", dur: 4, count: 1 };
  private ids = 0;
  /** Generated media: where they live and whether Flow finished them (for the page's own reads). */
  readonly media = new Map<string, { pid: string; item: string; kind: "image" | "video"; done: boolean; failed?: boolean }>();
  /** Reads the light wait made through the page ("rpc:mediaId,…"). */
  readonly pageReads: string[] = [];

  constructor(opts: FakeOptions = {}) {
    this.opts = {
      rejectIngredients: false,
      price: 4,
      rightsDialog: true,
      doneAfterMs: 0,
      titleField: true,
      durations: [4, 6, 8, 10],
      sliderMax: 15,
      sliderStuck: false,
      characterPrice: 0,
      creditsOnLoad: false,
      voices: ["Achernar", "Sulafat", "Puck"],
      upscaleLabel: "1080p Upscaled",
      pagePolls: false,
      browserReadCode: 200,
      agentMode: false,
      takes: [],
      listing: false,
      imageRights: false,
      imageRightsText: "Quyền sử dụng hình ảnh này Hãy đảm bảo rằng bạn có các quyền cần thiết",
      ...opts,
    };
    this.agentOn = this.opts.agentMode;
  }

  newId(tag: string) {
    return UUID(++this.ids, tag);
  }

  addProject(id: string, title: string): Project {
    const p: Project = { title, characters: new Map(), items: new Map(), scenes: new Map() };
    this.projects.set(id, p);
    return p;
  }

  // ───────────── TabChannel ─────────────

  onEvent(cb: (method: string, params: Record<string, unknown>) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(method: string, params: Record<string, unknown>) {
    for (const l of [...this.listeners]) l(method, params);
  }

  /** Flow's own network traffic: the request, then its response body. */
  respond(url: string, body: string) {
    const id = `r${++this.seq}`;
    this.bodies.set(id, body);
    this.emit("Network.requestWillBeSent", { requestId: id, request: { url } });
    this.emit("Network.responseReceived", { requestId: id, response: { url, status: 200 } });
    if (this.streamAbort) {
      // Like live Flow's extend answer: the page reads the first frame of a stream and cancels the rest.
      void Promise.resolve().then(() => {
        if (this.streaming.has(id)) this.emit("Network.dataReceived", { requestId: id, dataLength: body.length, data: Buffer.from(body).toString("base64") });
        this.emit("Network.loadingFailed", { requestId: id, errorText: "net::ERR_ABORTED", canceled: true });
      });
      return;
    }
    this.emit("Network.loadingFinished", { requestId: id, encodedDataLength: body.length });
  }
  /** Answers end as aborted streams (getResponseBody then has nothing). */
  streamAbort = false;
  /** Supports Network.streamResourceContent (Chrome 123+); off = older Chrome. */
  canStream = true;
  private readonly streaming = new Set<string>();

  async sendBrowser<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    switch (method) {
      case "Target.activateTarget":
        return {} as T;
      case "Browser.getWindowForTarget":
        return { windowId: 1, bounds: { windowState: "normal" } } as T;
      case "Browser.setDownloadBehavior":
        this.downloadPath = params["behavior"] === "allowAndName" ? String(params["downloadPath"]) : null;
        this.log.push(`downloads:${String(params["behavior"])}`);
        return {} as T;
    }
    throw new Error(`fake: browser ${method}`);
  }

  async send<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    if (this.closed) throw new Error("closed");
    switch (method) {
      case "Network.enable":
      case "Network.disable":
      case "Page.enable":
      case "Page.disable":
        return {} as T;
      case "Page.setInterceptFileChooserDialog":
        this.chooserOn = !!params["enabled"];
        return {} as T;
      case "Network.streamResourceContent":
        if (!this.canStream) throw new Error("'Network.streamResourceContent' wasn't found");
        this.streaming.add(String(params["requestId"]));
        // Chrome hands over what it already has; an aborted stream's bytes come later in dataReceived.
        return { bufferedData: this.streamAbort ? "" : Buffer.from(this.bodies.get(String(params["requestId"])) ?? "").toString("base64") } as T;
      case "Network.getResponseBody":
        return { body: this.bodies.get(String(params["requestId"])) ?? "", base64Encoded: false } as T;
      case "Page.createIsolatedWorld":
        return { executionContextId: 1 } as T;
      case "Runtime.evaluate": {
        const expr = String(params["expression"]);
        if (expr.includes('credentials: "include"')) return { result: { value: this.pageRead(expr) } } as T;
        return { result: { value: this.probe(expr) } } as T;
      }
      case "Page.navigate":
        this.navigate(String(params["url"]));
        return {} as T;
      case "Input.dispatchMouseEvent":
        if (params["type"] === "mousePressed") this.clickAt(Number(params["x"]), Number(params["y"]));
        return {} as T;
      case "Input.dispatchKeyEvent":
        if (params["type"] === "keyDown" || params["type"] === "rawKeyDown") this.keyDown(String(params["key"]), Number(params["modifiers"] ?? 0));
        return {} as T;
      case "Input.insertText":
        this.typeText(String(params["text"]));
        return {} as T;
      case "DOM.setFileInputFiles":
        this.filesChosen((params["files"] as string[]) ?? []);
        return {} as T;
    }
    throw new Error(`fake: ${method}`);
  }

  // ───────────── navigation ─────────────

  /** Which version of the item the edit view has open (index into its media); null = the newest, like Flow. */
  private openVersion: number | null = null;
  private openMedia(r: { pid: string; sub: string | null }) {
    const media = this.projects.get(r.pid)?.items.get(r.sub ?? "")?.media ?? [];
    return media[this.openVersion ?? media.length - 1] ?? null;
  }

  private route() {
    const m = /^https:\/\/flow\.google\.com\/project\/([0-9a-f-]{36})(?:\/(edit|scene|character)(?:\/([0-9a-f-]{36}))?)?/.exec(this.url);
    if (!m) return { page: "home" as const };
    return { page: (m[2] ?? "project") as "project" | "edit" | "scene" | "character", pid: m[1]!, sub: m[3] ?? null };
  }

  private navigate(url: string) {
    this.log.push(`navigate:${url.replace(ORIGIN, "")}`);
    this.url = url;
    this.overlay = null;
    this.focus = null;
    this.extendMode = false;
    this.openVersion = null;
    this.selectedClip = -1;
    const r = this.route();
    if (r.page !== "home" && !this.projects.has(r.pid)) this.url = `${ORIGIN}/`; // deleted: Flow shows its home
    const now = this.route();
    if (now.page === "project") {
      this.title = this.projects.get(now.pid)!.title;
      this.prompt = "";
      this.mentions = [];
      this.chips = [];
    }
    if (now.page === "edit" || now.page === "scene") this.prompt = "";
    if (this.opts.creditsOnLoad && now.page !== "home") this.respond(BE("nzlxg"), be("nzlxg", [this.credits]));
    if (this.opts.listing && now.page === "project") {
      const held = [...this.projects.get(now.pid)!.items].flatMap(([item, it]) => {
        const m = it.media.at(-1);
        const x = m ? this.media.get(m) : undefined;
        return m && x ? [mediaEntry(m, now.pid, item, x.failed ? 4 : x.done ? 3 : 2, x.kind)] : [];
      });
      this.respond(BE("Zzl0ze"), be("Zzl0ze", [held]));
    }
  }

  // ───────────── controls ─────────────

  private controls(): Ctl[] {
    const r = this.route();
    const out: Ctl[] = [];
    const add = (name: string, x: number, y: number, act: () => void) => out.push({ name, x, y, act });
    if (this.overlay === "settings") {
      const radios: [string, string, () => void][] = [
        ["r-image", "image", () => (this.settings.kind = "image")],
        ["r-video", "videocam", () => (this.settings.kind = "video")],
        ["r-frames", "crop_free", () => (this.settings.vmode = "frames")],
        ["r-ingr", "chrome_extension", () => (this.settings.vmode = "ingredients")],
        ["r-169", "crop_16_9", () => (this.settings.aspect = "16:9")],
        ["r-916", "crop_9_16", () => (this.settings.aspect = "9:16")],
      ];
      radios.forEach(([n, , act], i) => add(n, 100 + i * 20, 300, act));
      ["360p", "720p"].forEach((v, i) => add(`r-${v}`, 100 + i * 20, 320, () => (this.settings.res = v)));
      this.opts.durations.forEach((v, i) => add(`r-${v}s`, 100 + i * 20, 340, () => (this.settings.dur = v)));
      [1, 2, 3, 4].forEach((v, i) => add(`r-x${v}`, 100 + i * 20, 360, () => (this.settings.count = v)));
      if (this.settings.model === "Omni 1.2 Flash") add("duration", 250, 340, () => { this.focus = "duration"; this.settings.dur = 10; });
      add("model", 300, 380, () => (this.overlay = "modelMenu"));
      return out;
    }
    if (this.overlay === "modelMenu") {
      ["Omni 1.1 Flash", "Veo 3.1 - Lite", "Veo 3.1 - Quality", "Omni 1.2 Flash"].forEach((m, i) =>
        add(`m-${i}`, 300, 400 + i * 20, () => {
          this.settings.model = m;
          this.overlay = "settings";
        }),
      );
      return out;
    }
    if (this.overlay === "projectSelect") {
      [...this.projects.values()].forEach((p, i) =>
        add(`po-${i}`, 500, 200 + i * 20, () => {
          this.pickerProject = p.title;
          this.overlay = "picker";
        }),
      );
      return out;
    }
    if (this.overlay === "picker") {
      add("pickerUpload", 400, 150, () => this.chooser(this.pendingChooser ?? "image"));
      add("pickerProject", 400, 120, () => (this.overlay = "projectSelect"));
      add("pickerSearch", 400, 170, () => (this.focus = "search"));
      this.pickerOptions().forEach((o, i) => add(`opt-${i}`, 400, 200 + i * 20, () => this.pickOption(o)));
      return out;
    }
    if (this.overlay === "imageRights") {
      add("imgRightsCancel", 420, 470, () => (this.overlay = "picker"));
      add("imgRightsAgree", 860, 470, () => {
        this.log.push("imageRights:agreed");
        this.overlay = "picker";
      });
      return out;
    }
    if (this.overlay === "rights") {
      add("rightsCancel", 420, 510, () => (this.overlay = null));
      add("rightsForever", 720, 510, () => this.rightsAgreed());
      add("rightsAgree", 860, 510, () => this.rightsAgreed());
      return out;
    }
    if (this.overlay === "downloadMenu") {
      add("dl-720", 860, 60, () => (this.overlay = null));
      add("dl-1080", 860, 80, () => this.upscale());
      return out;
    }
    if (this.overlay === "timelineMenu") {
      add("addClip", 600, 600, () => (this.overlay = null));
      add("extendItem", 600, 620, () => {
        this.overlay = null;
        this.extendMode = true;
      });
      return out;
    }
    if (this.overlay === "voice") {
      add("voiceSearch", 700, 100, () => (this.focus = "voiceSearch"));
      this.voiceItems().forEach((v, i) =>
        add(`voice-${i}`, 700, 130 + i * 20, () => {
          this.voicePick = v;
          const c = this.currentCharacter();
          if (this.voiceAppliesOnClick && c) {
            c.voice = v.toLowerCase();
            this.overlay = null;
          }
        }),
      );
      add("sample", 700, 400, () => (this.focus = "sample"));
      add("performance", 700, 430, () => (this.focus = "performance"));
      add("voiceAdd", 700, 460, () => {
        const c = this.currentCharacter();
        if (c && this.voicePick) c.voice = this.voicePick.toLowerCase() + (this.sample || this.performance ? " tuỳ chỉnh" : "");
        this.overlay = null;
      });
      return out;
    }
    if (r.page === "home") {
      add("newProject", 100, 100, () => {
        const id = this.newId("e");
        this.addProject(id, "Untitled");
        this.navigate(`${ORIGIN}/project/${id}`);
      });
      return out;
    }
    const p = this.projects.get(r.pid)!;
    if (r.page === "character") {
      const c = r.sub ? p.characters.get(r.sub) : null;
      if (!r.sub) add("charUpload", 640, 400, () => this.chooser("portrait"));
      else if (c) {
        add("name", 300, 120, () => (this.focus = "name"));
        add("editName", 340, 120, () => (this.focus = "name"));
        add("personality", 300, 300, () => (this.focus = "personality"));
        if (c.voice) add("voiceRemove", 360, 200, () => (c.voice = null));
        else
          add("voiceEmpty", 300, 200, () => {
            this.overlay = "voice";
            this.voicePick = null;
            this.search = "";
            this.sample = "";
            this.performance = "";
          });
      }
      return out;
    }
    if (this.opts.titleField) add("title", 200, 20, () => (this.focus = "title"));
    if (r.page === "edit" || r.page === "scene") {
      const clips = this.clips();
      clips.forEach((_, i) => add(`clip-${i}`, 100 + i * 50, 700, () => (this.selectedClip = i)));
      if (this.selectedClip >= 0) add("timelineAdd", 100 + this.selectedClip * 50 + 25, 700, () => (this.overlay = "timelineMenu"));
      add("downloadAny", 900, 20, () => this.exportScene());
      if (r.page === "edit") add("download", 860, 20, () => (this.overlay = "downloadMenu"));
      if (r.page === "edit") (this.projects.get(r.pid)?.items.get(r.sub ?? "")?.media ?? []).forEach((_, i) => add(`version-${i}`, 1100, 100 + i * 40, () => { this.openVersion = i; this.log.push(`version:${i}`); }));
    }
    if (r.page === "project" || r.page === "edit" || this.extendMode) {
      add("textbox", 640, 760, () => (this.focus = "prompt"));
      add("generate", 900, 800, () => this.press());
      if (r.page === "project") {
        if (!this.agentOn) add("trigger", 800, 800, () => (this.overlay = "settings"));
        else add("agent", 820, 800, () => ((this.agentOn = false), this.log.push("agent:off")));
        add("add", 360, 800, () => (this.overlay = "picker"));
      }
    }
    return out;
  }

  private clickAt(x: number, y: number) {
    const c = this.controls().find((k) => k.x === x && k.y === y);
    if (!c) {
      // A click outside an overlay closes it (like Flow).
      if (this.overlay) this.overlay = null;
      return;
    }
    c.act();
  }

  private keyDown(key: string, mods: number) {
    if (this.focus === "duration" && (key === "ArrowLeft" || key === "ArrowRight")) {
      if (!this.opts.sliderStuck) this.settings.dur = Math.max(3, Math.min(this.opts.sliderMax, this.settings.dur + (key === "ArrowRight" ? 1 : -1)));
      this.log.push(`duration:${this.settings.dur}`);
      return;
    }
    if (key === "a" && mods === 2) {
      if (!(this.selectAllIgnoredInName && this.focus === "name")) this.selectAll = true;
      return;
    }
    if (key === "Backspace") {
      if (this.selectAll) this.setFocused("");
      else this.setFocused([...this.focusedValue()].slice(0, -1).join(""));
      this.selectAll = false;
      return;
    }
    if (key === "Escape") {
      if (this.overlay === "settings" || this.overlay === "modelMenu" || this.overlay === "picker" || this.overlay === "voice") this.overlay = null;
      return;
    }
    if (key === "Enter" || key === "Tab") {
      this.commitFocused();
      this.focus = null;
    }
  }
  private selectAll = false;
  /** Live Flow's character name box ignored Ctrl+A once (03/11/2026). */
  selectAllIgnoredInName = false;

  private focusedValue(): string {
    const c = this.currentCharacter();
    switch (this.focus) {
      case "prompt":
        return this.prompt;
      case "title":
        return this.title;
      case "search":
      case "voiceSearch":
        return this.search;
      case "name":
        return this.draftName ?? c?.name ?? "";
      case "personality":
        return this.draftPersonality ?? c?.personality ?? "";
      case "sample":
        return this.sample;
      case "performance":
        return this.performance;
    }
    return "";
  }
  private draftName: string | null = null;
  private draftPersonality: string | null = null;

  private setFocused(v: string) {
    switch (this.focus) {
      case "prompt":
        this.prompt = v;
        if (!v) this.mentions = [];
        break;
      case "title":
        this.title = v;
        break;
      case "search":
      case "voiceSearch":
        this.search = v;
        break;
      case "name":
        this.draftName = v;
        break;
      case "personality":
        this.draftPersonality = v;
        break;
      case "sample":
        this.sample = v;
        break;
      case "performance":
        this.performance = v;
        break;
    }
  }

  private commitFocused() {
    const r = this.route();
    const c = this.currentCharacter();
    if (this.focus === "title" && r.page !== "home") {
      this.projects.get(r.pid)!.title = this.title;
      this.log.push(`rename:${this.title}`);
    }
    if (this.focus === "name" && c && this.draftName !== null) {
      c.name = this.draftName;
      this.draftName = null;
      this.log.push("save:name");
    }
    if (this.focus === "personality" && c && this.draftPersonality !== null) {
      c.personality = this.draftPersonality;
      this.draftPersonality = null;
      this.log.push("save:personality");
    }
  }

  private typeText(t: string) {
    if (this.focus === "prompt" && t === "@") {
      this.overlay = "picker";
      this.focus = "search";
      this.search = "";
      this.mentionPending = true;
      return;
    }
    const v = this.selectAll ? "" : this.focusedValue();
    this.selectAll = false;
    this.setFocused(v + t);
  }
  private mentionPending = false;

  // ───────────── picker, characters, uploads ─────────────

  private pickerOptions(): { title: string; ref: string }[] {
    const p = [...this.projects.values()].find((x) => x.title === this.pickerProject);
    if (!p) return [];
    return [...p.characters.entries()].filter(([, c]) => !c.deleted && (!this.search || c.name.toLowerCase().includes(this.search.toLowerCase()))).map(([ref, c]) => ({ title: c.name, ref }));
  }

  private pickOption(o: { title: string; ref: string }) {
    if (this.mentionPending) {
      this.mentions.push({ id: o.ref, name: o.title });
      this.prompt += o.title;
      this.chips.push(`char:${o.ref}`);
      this.mentionPending = false;
      this.overlay = null;
      this.focus = "prompt";
    }
  }

  private voiceItems(): string[] {
    return this.opts.voices.filter((v) => !this.search || v.toLowerCase().includes(this.search.toLowerCase()));
  }

  private currentCharacter(): Character | null {
    const r = this.route();
    if (r.page !== "character" || !r.sub) return null;
    return this.projects.get(r.pid)?.characters.get(r.sub) ?? null;
  }

  private chooser(kind: "image" | "video" | "portrait") {
    if (!this.chooserOn) throw new Error("fake: native file chooser would open");
    this.pendingChooser = kind;
    this.emit("Page.fileChooserOpened", { backendNodeId: 7 });
  }

  /** Test hook: what the next picker upload is (the fake cannot read the file's type). */
  nextUpload(kind: "image" | "video") {
    this.pendingChooser = kind;
  }

  private filesChosen(files: string[]) {
    const kind = this.pendingChooser;
    this.pendingChooser = null;
    const r = this.route();
    if (r.page === "home") throw new Error("fake: upload on home");
    this.log.push(`upload:${kind}:${path.basename(files[0] ?? "")}`);
    if (kind === "portrait") {
      const ref = this.newId("c");
      this.projects.get(r.pid)!.characters.set(ref, { name: "Nhân vật 1", personality: "", voice: null });
      if (this.opts.characterPrice > 0) this.credits -= this.opts.characterPrice;
      this.navigate(`${ORIGIN}/project/${r.pid}/character/${ref}`);
      return;
    }
    if (kind === "image" && this.opts.imageRights) {
      this.overlay = "imageRights";
      return;
    }
    if (kind === "video") {
      this.pendingVideo = r.pid;
      if (this.opts.rightsDialog) this.overlay = "rights";
      else this.rightsAgreed();
    }
  }

  private rightsAgreed() {
    this.overlay = "picker";
    const pid = this.pendingVideo!;
    this.pendingVideo = null;
    const media = this.newId("d");
    const item = this.newId("b");
    this.projects.get(pid)!.items.set(item, { media: [media], scene: null });
    this.log.push("rights:agreed");
    this.respond(`${ORIGIN}/upload/v1/flow/upload/video/${pid}?upload_id=x`, JSON.stringify({ mediaId: media, media: { projectId: pid, video: { dimensions: { width: 1280, height: 720, length: "8.000s" } } }, workflow: { name: item } }));
  }

  // ───────────── generation ─────────────

  private clips(): string[] {
    const r = this.route();
    if (r.page !== "edit" && r.page !== "scene") return [];
    const p = this.projects.get(r.pid)!;
    if (r.page === "scene") return p.scenes.get(r.sub!) ?? [];
    return p.items.get(r.sub!)?.media.slice(-1) ?? [];
  }

  private press() {
    const r = this.route();
    if (r.page === "home") return;
    const p = this.projects.get(r.pid)!;
    if (this.opts.rejectIngredients && this.chips.length) return; // Flow keeps generate locked
    let rpc: string;
    let price = this.opts.price ?? 0;
    const outputs: [string, string][] = [];
    let scene: string | null = null;
    if (this.extendMode) {
      rpc = "fZytfe";
      price = this.opts.price ?? 10;
      scene = r.page === "scene" ? r.sub! : this.newId("5");
      const clip = this.newId("a");
      const item = this.newId("9");
      if (r.page === "edit") p.scenes.set(scene, [...(p.items.get(r.sub!)?.media.slice(-1) ?? []), clip]);
      else p.scenes.get(scene)!.push(clip);
      p.items.set(item, { media: [clip], scene });
      outputs.push([clip, item]);
    } else if (r.page === "edit") {
      rpc = "jIps6";
      this.log.push(`edit-of:${this.openMedia(r)}`);
      const media = this.newId("a");
      p.items.get(r.sub!)!.media.push(media);
      outputs.push([media, r.sub!]);
    } else {
      rpc = this.settings.kind === "image" ? "ogiZ0b" : this.settings.vmode === "ingredients" ? "MZZa6b" : "YhhmEf";
      for (let i = 0; i < this.settings.count; i++) {
        const media = this.newId("a");
        const item = this.newId("9");
        p.items.set(item, { media: [media], scene: null });
        outputs.push([media, item]);
      }
    }
    this.credits -= price;
    this.log.push(`press:${rpc}`);
    this.pressedMentions = [...this.mentions];
    const kind = this.settings.kind === "image" && rpc === "ogiZ0b" ? "image" : "video";
    const media = outputs.map(([m, i]) => mediaEntry(m, r.pid, i, 6, kind, scene ? [scene] : []));
    for (const [m, i] of outputs) this.media.set(m, { pid: r.pid, item: i, kind, done: false });
    this.respond(BE(rpc), be(rpc, [null, this.credits, outputs.map(([, i]) => [i, null, null, [], r.pid]), media]));
    if (this.opts.pagePolls) this.pagePoll(outputs.map(([m]) => m));
    const done = () => {
      const said: unknown[] = [];
      outputs.forEach(([m, i], n) => {
        const fate = this.opts.takes[n] ?? "ok";
        if (fate === "drop") {
          this.media.delete(m);
          p.items.delete(i);
          return;
        }
        if (fate === "stall") return;
        const x = this.media.get(m)!;
        x.done = fate === "ok";
        x.failed = fate === "fail";
        said.push(mediaEntry(m, r.pid, i, fate === "fail" ? 4 : 3, kind));
      });
      this.respond(BE("jwpduf"), be("jwpduf", [null, this.credits, said]));
    };
    if (this.opts.doneAfterMs) setTimeout(done, this.opts.doneAfterMs);
    else setTimeout(done, 5);
    this.prompt = "";
    this.mentions = [];
  }

  /** The page asks for the status of `ids` like live Flow: a POST, then Chrome's ExtraInfo with the wire headers. */
  private pagePoll(ids: string[]) {
    const id = `q${++this.seq}`;
    const body = new URLSearchParams({ "f.req": JSON.stringify([[["jwpduf", JSON.stringify([ids]), null, "generic"]]]), at: "fake-at" }).toString();
    this.emit("Network.requestWillBeSent", { requestId: id, request: { url: BE("jwpduf"), method: "POST", postData: body, headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" } } });
    this.emit("Network.requestWillBeSentExtraInfo", { requestId: id, headers: { cookie: "SID=fake", "user-agent": "Chrome/fake", "x-same-domain": "1" } });
  }

  /** The light wait's fetch from the page: status or media lookup answered from the model (others: refused). */
  private pageRead(expr: string): { code: number; body: string; retryAfter: string | null } {
    const url = JSON.parse(/fetch\(("(?:[^"\\]|\\.)*")/.exec(expr)![1]!) as string;
    const body = JSON.parse(/body: ("(?:[^"\\]|\\.)*")/.exec(expr)![1]!) as string;
    const rpc = new URL(url).searchParams.get("rpcids")!;
    const row = (JSON.parse(new URLSearchParams(body).get("f.req")!) as unknown[][][])[0]![0]!;
    const flat = (JSON.parse(String(row[1])) as unknown[]).flat(3) as string[];
    this.pageReads.push(`${rpc}:${flat.join(",")}`);
    if (this.opts.browserReadCode !== 200) return { code: this.opts.browserReadCode, body: "", retryAfter: null };
    const entries = flat.filter((m) => this.media.has(m)).map((m) => {
      const x = this.media.get(m)!;
      return mediaEntry(m, x.pid, x.item, x.failed ? 4 : x.done ? 3 : 2, x.kind);
    });
    if (rpc === "jwpduf") return { code: 200, body: be("jwpduf", [null, this.credits, entries]), retryAfter: null };
    // The lookup hands out a freshly signed link (live Flow re-signs on each lookup).
    if (rpc === "as29s") return { code: 200, body: be("as29s", entries).replace(/Signature=s/g, "Signature=s2"), retryAfter: null };
    throw new Error(`fake: page read ${rpc}`);
  }

  /** Download → 1080p on an item's edit view: Flow answers p0UkFb, then the copy appears under `<media>_upsampled`. */
  private upscale() {
    this.overlay = null;
    const r = this.route();
    if (r.page !== "edit") return;
    const media = this.openMedia(r)!;
    const want = `${media}_upsampled`;
    this.log.push("press:p0UkFb");
    this.respond(BE("p0UkFb"), be("p0UkFb", [null, this.credits, [[r.sub, null, null, []]], [mediaEntry(want, r.pid, r.sub!, 6)]]));
    setTimeout(() => this.respond(BE("jwpduf"), be("jwpduf", [null, this.credits, [mediaEntry(want, r.pid, r.sub!, 3)]])), 5);
  }

  /** "Download scene": Flow assembles it and Chrome saves it (a tiny MP4 header here). */
  private exportScene() {
    const r = this.route();
    if (r.page !== "scene") return;
    if (!this.downloadPath) throw new Error("fake: scene download with Chrome downloads not captured");
    this.log.push(`export:${r.sub}`);
    const file = path.join(this.downloadPath, `guid-${this.seq++}`);
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypmp42"), Buffer.alloc(64, 1)]);
    setTimeout(() => fs.writeFileSync(file, mp4), 5);
  }

  /** The price tooltip shows after hovering generate. */
  private tooltip(): number | null {
    return this.opts.price;
  }

  // ───────────── probes ─────────────

  private probe(expr: string): unknown {
    const q = JSON.parse(expr.slice(expr.lastIndexOf(")({") + 2, -1)) as { kind: string; title?: string };
    const ctl = (name: string, extra: Record<string, unknown> = {}) => {
      const c = this.controls().find((k) => k.name === name);
      return c ? { x: c.x, y: c.y, w: 20, h: 20, inView: true, text: "", icons: [] as string[], disabled: false, checked: false, ...extra } : null;
    };
    const r = this.route();
    switch (q.kind) {
      case "page": {
        const comp = ctl("textbox")
          ? {
              agent: ctl("agent"),
              textbox: ctl("textbox"),
              text: this.prompt,
              mentions: this.mentions.map((m) => ({ id: m.id, invalid: this.opts.rejectIngredients })),
              invalid: this.opts.rejectIngredients ? this.chips.map((_, i) => i) : [],
              extend: this.extendMode,
              trigger: ctl("trigger"),
              generate: ctl("generate", { disabled: this.opts.rejectIngredients && this.chips.length > 0 }),
              clear: null,
              // Like Flow: the project composer in Video · Frames shows start/end slots and no "+".
              add: r.page === "project" && this.settings.kind === "video" && this.settings.vmode === "frames" ? null : ctl("add", { icons: ["add"] }),
              empty: [],
              chips: this.chips.map((_, i) => ({ x: 10 + i, y: 10, w: 10, h: 10, inView: true, text: "", icons: [], disabled: false, checked: false, img: null })),
            }
          : null;
        const title = ctl("title");
        return {
          url: this.url,
          title: title ? { ...title, value: this.title } : null,
          lang: "vi",
          ready: "complete",
          composer: comp,
          newProject: ctl("newProject", { icons: ["add"] }),
          snack: null,
          picker: this.overlay === "picker",
          overlay: !!this.overlay,
          account: true,
          signIn: false,
          challenge: false,
        };
      }
      case "settings": {
        if (this.overlay !== "settings") return { radios: [], model: null, cost: null };
        const s = this.settings;
        const radio = (name: string, icon: string, text: string, checked: boolean) => ({ ...ctl(name)!, icons: icon ? [icon] : [], text, checked, group: "" });
        return {
          radios: [
            radio("r-image", "image", "", s.kind === "image"),
            radio("r-video", "videocam", "", s.kind === "video"),
            radio("r-frames", "crop_free", "", s.vmode === "frames"),
            radio("r-ingr", "chrome_extension", "", s.vmode === "ingredients"),
            radio("r-169", "crop_16_9", "", s.aspect === "16:9"),
            radio("r-916", "crop_9_16", "", s.aspect === "9:16"),
            radio("r-360p", "", "360p", s.res === "360p"),
            radio("r-720p", "", "720p", s.res === "720p"),
            ...this.opts.durations.map((v) => radio(`r-${v}s`, "", `${v}s`, s.dur === v)),
            ...[1, 2, 3, 4].map((v) => radio(`r-x${v}`, "", `x${v}`, s.count === v)),
          ],
          model: { ...ctl("model")!, text: s.model, icons: ["arrow_drop_down"] },
          cost: this.opts.price,
          duration: s.model === "Omni 1.2 Flash" ? { ...ctl("duration"), min: 0, max: this.opts.sliderMax - 3, value: s.dur - 3, step: 1, seconds: s.dur, disabled: false } : null,
        };
      }
      case "newProject":
        return ctl("newProject", { icons: ["add"] });
      case "menu": {
        if (this.overlay === "modelMenu") return ["Omni 1.1 Flash", "Veo 3.1 - Lite", "Veo 3.1 - Quality", "Omni 1.2 Flash"].map((m, i) => ({ ...ctl(`m-${i}`)!, text: m, label: m }));
        if (this.overlay === "downloadMenu")
          return [
            { ...ctl("dl-720")!, text: "720p Original size", label: "720p Original size" },
            { ...ctl("dl-1080")!, text: this.opts.upscaleLabel, label: this.opts.upscaleLabel },
          ];
        if (this.overlay === "timelineMenu")
          return [
            { ...ctl("addClip")!, text: "Thêm đoạn video", label: "Thêm đoạn video", icons: ["add"] },
            { ...ctl("extendItem")!, text: "Mở rộng (Veo 3.1 - Lite)", label: "Mở rộng (Veo 3.1 - Lite)", icons: ["keyboard_double_arrow_right"] },
          ];
        return [];
      }
      case "picker": {
        const open = this.overlay === "picker";
        const options = open ? this.pickerOptions().map((o, i) => ({ ...ctl(`opt-${i}`)!, title: o.title, full: o.title, selected: false, thumb: null })) : [];
        return {
          open,
          project: open ? { ...ctl("pickerProject")!, value: this.pickerProject } : null,
          upload: open ? ctl("pickerUpload") : null,
          add: null,
          search: open ? ctl("pickerSearch") : null,
          close: null,
          options,
        };
      }
      case "projectOption": {
        if (this.overlay !== "projectSelect") return null;
        const i = [...this.projects.values()].findIndex((p) => p.title === q.title);
        return i >= 0 ? ctl(`po-${i}`) : null;
      }
      case "tooltip":
        return this.tooltip();
      case "images":
        return {};
      case "option":
        return null;
      case "edit":
        return { url: this.url, download: r.page === "edit" ? ctl("download", { icons: ["download"] }) : null, downloadAny: ctl("downloadAny", { icons: ["download"] }) };
      case "source":
        return r.page === "edit" ? { mediaIds: [this.openMedia(r)].filter(Boolean), model: "Omni 1.2 Flash" } : { mediaIds: [], model: "" };
      case "history": {
        const media = r.page === "edit" ? (this.projects.get(r.pid)?.items.get(r.sub ?? "")?.media ?? []) : [];
        return { toggle: null, tiles: media.map((_, i) => ({ ...ctl(`version-${i}`)!, selected: i === (this.openVersion ?? media.length - 1) })) };
      }
      case "timeline": {
        const clips = this.clips().map((_, i, all) => ({ ...ctl(`clip-${i}`)!, last: i === all.length - 1, selected: i === this.selectedClip }));
        return { clips, add: ctl("timelineAdd", { icons: ["add"] }) };
      }
      case "dialog": {
        if (this.overlay === "imageRights") return { open: true, text: this.opts.imageRightsText, buttons: [ctl("imgRightsCancel"), { ...ctl("imgRightsAgree")!, primary: true }] };
        if (this.overlay !== "rights") return { open: false, text: "", buttons: [] };
        return { open: true, text: "Quyền sử dụng video này", buttons: [ctl("rightsCancel"), ctl("rightsForever"), ctl("rightsAgree")] };
      }
      case "focus":
        return { editable: this.focus !== null, value: this.focus ? this.focusedValue() : "" };
      case "character": {
        const c = this.currentCharacter();
        return {
          url: this.url,
          characterId: r.page === "character" ? r.sub : null,
          upload: ctl("charUpload", { icons: ["upload"] }),
          name: c ? { ...ctl("name")!, value: this.focus === "name" && this.draftName !== null ? this.draftName : c.name } : null,
          editName: c ? ctl("editName", { icons: ["edit"] }) : null,
          voiceEmpty: ctl("voiceEmpty"),
          voice: c?.voice ?? null,
          voiceRemove: ctl("voiceRemove"),
          personality: c ? { ...ctl("personality")!, value: this.focus === "personality" && this.draftPersonality !== null ? this.draftPersonality : c.personality } : null,
          done: null,
          portrait: !!c,
          busy: false,
        };
      }
      case "voice": {
        if (this.overlay !== "voice") return { open: false, search: null, items: [], sample: null, performance: null, add: null, close: null };
        return {
          open: true,
          search: ctl("voiceSearch"),
          items: this.voiceItems().map((v, i) => ({ ...ctl(`voice-${i}`)!, title: v, selected: this.voicePick === v })),
          sample: { ...ctl("sample")!, value: this.sample },
          performance: { ...ctl("performance")!, value: this.performance },
          add: ctl("voiceAdd", { disabled: !this.voicePick }),
          close: null,
        };
      }
    }
    throw new Error(`fake: probe ${q.kind}`);
  }

  /** Characters Flow holds in a project (assertions). */
  charactersIn(projectId: string) {
    return [...(this.projects.get(projectId)?.characters.entries() ?? [])].map(([ref, c]) => ({ ref, ...c }));
  }
}
