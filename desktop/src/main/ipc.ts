/**
 * IPC boundary (AC-IPC-01): only our own bundled renderer may call, every payload is schema-validated,
 * every result is an envelope so error codes / field errors survive the trip.
 */
import fs from "node:fs/promises";
import { z } from "zod";
import { StudioError } from "../../../src/studio/api";
import { INVOKE_CHANNELS, type InvokeChannel, type IpcResult } from "../shared/channels";
import type { StudioService } from "./service";

export const APP_ORIGIN = "app://bundle";

export function isTrustedSender(frameUrl: string | undefined | null, devOrigin: string | null = null): boolean {
  if (!frameUrl) return false;
  try {
    const u = new URL(frameUrl);
    if (u.protocol === "app:" && u.host === "bundle") return true;
    return devOrigin !== null && u.origin === devOrigin;
  } catch {
    return false;
  }
}

const Id = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
const TabId = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const HttpUrl = z
  .string()
  .max(4096)
  .refine((u) => {
    try {
      const p = new URL(u).protocol;
      return p === "https:" || p === "http:";
    } catch {
      return false;
    }
  }, "Chỉ mở được địa chỉ http/https");

const Follow = z.object({ mode: z.enum(["proxy", "system", "fixed"]), value: z.string().max(64).nullable() }).strict();

const ProfileInput = z.object({
  name: z.string().max(200),
  avatar: z.number().int().min(0).max(64),
  note: z.string().max(1000),
  proxy: z.discriminatedUnion("mode", [z.object({ mode: z.literal("keep") }), z.object({ mode: z.literal("none") }), z.object({ mode: z.literal("set"), raw: z.string().max(2048) })]),
  network: z.object({ timezone: Follow, language: Follow }).strict().optional(),
});

const SettingsPatch = z
  .object({
    thumbIntervalSec: z.union([z.literal(0), z.literal(2), z.literal(5), z.literal(10)]),
    maxRunning: z.number().int().min(1).max(64),
    glass: z.enum(["full", "light", "solid"]),
    chromePath: z.string().max(1024).nullable(),
    signInPlain: z.boolean(),
    jobCreditCap: z.number().int().min(0).max(1000),
    dailyCreditCap: z.number().int().min(0).max(100_000),
    autoStartChrome: z.boolean(),
    pacingSec: z.number().int().min(3).max(300),
    maxConcurrent: z.number().int().min(1).max(20),
    jobsPerProfile: z.number().int().min(1).max(4),
    workItemsLimit: z.number().int().min(10).max(200),
    libraryDir: z.string().max(1024).nullable(),
    parkChrome: z.boolean(),
    waitMode: z.enum(["full", "light", "closed"]),
    agreeImageRights: z.boolean(),
    chromeHoldSec: z.number().int().min(0).max(180),
    chromeIdleMin: z.number().int().min(0).max(30),
    removeLogo: z.boolean(),
  })
  .partial()
  .strict();

const ApiKeyDraft = z
  .object({ name: z.string().max(200), scopes: z.array(z.enum(["read", "generate", "characters"])).max(3), dailyCap: z.number().int().min(0).max(100_000), remote: z.boolean().optional() })
  .strict();

/** Remote access (docs/build-2.3): the token is validated again by the controller and never echoed back. */
const RemoteInput = z
  .object({
    mode: z.enum(["off", "quick", "named"]),
    hostname: z.union([z.string().max(300), z.null()]).optional(),
    token: z.string().max(4096).optional(),
    clearToken: z.boolean().optional(),
    port: z.number().int().min(1).max(65535).optional(),
  })
  .strict();

const None = z.union([z.undefined(), z.null()]);

const Token = z.string().regex(/^[0-9a-f]{32}$/);
const LocalId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const JobBase = z
  .object({
    mode: z.enum(["image", "video_text", "video_frames", "video_ingredients", "video_edit"]),
    model: z.enum(["nano-banana-3", "nano-banana-pro", "nano-banana-2.1", "nano-banana-2-lite", "omni-1.1-flash", "omni-1.2-flash", "veo-3.1-lite", "veo-3.1-fast", "veo-3.1-quality"]),
    aspect: z.enum(["16:9", "9:16", "4:3", "1:1", "3:4"]),
    count: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    resolution: z.enum(["360p", "720p"]).optional(),
    durationSec: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7), z.literal(8), z.literal(9), z.literal(10), z.literal(11), z.literal(12), z.literal(13), z.literal(14), z.literal(15)]).optional(),
    startImage: Token.optional(),
    endImage: Token.optional(),
    refImages: z.array(Token).max(6).optional(),
    characters: z.array(LocalId).max(6).optional(),
    editVideo: Token.optional(),
  })
  .strict();
const Voice = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("auto") }).strict(),
  z.object({ kind: z.literal("preset"), preset: z.string().max(40) }).strict(),
  z.object({ kind: z.literal("custom"), base: z.string().max(40), description: z.string().max(400), sample: z.string().max(240) }).strict(),
]);
const CharacterInput = z
  .object({ name: z.string().max(200), personality: z.string().max(2000), portrait: Token.nullable(), body: Token.nullable(), voice: Voice })
  .strict();
const BatchInput = z
  .object({
    base: JobBase,
    prompts: z.array(z.string().max(4000)).min(1).max(200),
    profileIds: z.array(Id).min(1).max(64),
    distribute: z.enum(["spread", "each"]),
    origin: z.enum(["studio", "batch"]).optional(),
  })
  .strict();

export const SCHEMAS = {
  "snapshot:get": None,
  "profile:create": ProfileInput,
  "profile:update": z.object({ id: Id, input: ProfileInput }),
  "profile:delete": z.object({ id: Id }),
  "proxy:check": z.union([z.object({ profileId: Id }).strict(), z.object({ raw: z.string().max(2048) }).strict()]),
  "chrome:start": z.object({ id: Id, url: HttpUrl.optional(), mode: z.enum(["control", "plain"]).optional() }).strict(),
  "chrome:stop": z.object({ id: Id }),
  "chrome:focus": z.object({ id: Id }),
  "chrome:park": z.object({ id: Id }),
  // Validated field by field in the service (domain/liveInput) before anything reaches Chrome.
  "chrome:input": z.object({ id: Id, input: z.record(z.string(), z.unknown()) }).strict(),
  "chrome:identity": z.object({ id: Id }),
  "chrome:openUrl": z.object({ id: Id, url: HttpUrl, newTab: z.boolean().optional() }),
  "chrome:activateTab": z.object({ id: Id, tabId: TabId }),
  "chrome:closeTab": z.object({ id: Id, tabId: TabId }),
  "chrome:tile": None,
  "session:refresh": z.object({ id: Id }),
  "frames:focus": z.object({ id: Id.nullable() }),
  "settings:update": SettingsPatch,
  "settings:pickChrome": None,
  "app:openDataDir": None,
  "jobs:add": BatchInput,
  "jobs:cancel": z.object({ id: Id }).strict(),
  "jobs:retry": z.object({ id: Id, force: z.boolean().optional() }).strict(),
  "jobs:upscale": z.object({ id: Id, index: z.number().int().min(0).max(3) }).strict(),
  "jobs:followUp": z
    .object({ id: Id, index: z.number().int().min(0).max(3), kind: z.enum(["extend", "edit"]), prompt: z.string().trim().min(1).max(4000) })
    .strict(),
  "jobs:remove": z.object({ ids: z.array(Id).min(1).max(1000) }).strict(),
  "jobs:older": None,
  "queue:pause": z.object({ paused: z.boolean() }).strict(),
  "queue:release": z.object({ id: Id }).strict(),
  "assets:pick": z.union([z.undefined(), z.null(), z.object({ multiple: z.boolean().optional() }).strict()]),
  "output:open": z.object({ id: Id }).strict(),
  "output:reveal": z.object({ id: Id }).strict(),
  "output:cleanLogo": z.object({ id: Id }).strict(),
  "output:revealOriginal": z.object({ id: Id }).strict(),
  "output:favorite": z.object({ id: Id, favorite: z.boolean() }).strict(),
  "output:openInFlow": z.object({ id: Id }).strict(),
  "output:delete": z.object({ ids: z.array(Id).min(1).max(1000) }).strict(),
  "library:open": None,
  "library:pick": None,
  // PNG of a video's last frame taken in the renderer (≤ 20 MB, checked again by content in the service).
  "assets:stageData": z.object({ name: z.string().min(1).max(200), data: z.instanceof(Uint8Array).refine((d) => d.length > 0 && d.length <= 20 * 1024 * 1024, "Ảnh tối đa 20 MB") }).strict(),
  "assets:fromOutput": z.object({ id: Id }).strict(),
  "assets:pickVideo": None,
  "assets:rights": z.object({ token: Token }).strict(),
  "output:redownload": z.object({ id: Id }).strict(),
  "character:save": z.object({ id: LocalId.optional(), input: CharacterInput }).strict(),
  "character:delete": z.object({ id: LocalId }).strict(),
  "character:sync": z.object({ characterIds: z.array(LocalId).min(1).max(20), profileIds: z.array(Id).min(1).max(64) }).strict(),
  "voice:preview": z.object({ voiceId: z.string().regex(/^[A-Za-z]{2,24}$/) }).strict(),
  "api:server": z.object({ enabled: z.boolean(), port: z.number().int().min(1).max(65535) }).strict(),
  "api:createKey": ApiKeyDraft,
  "api:revokeKey": z.object({ id: Id }).strict(),
  "api:audit": None,
  "api:guide": None,
  "api:saveGuide": None,
  "api:keyRemote": z.object({ id: Id, remote: z.boolean() }).strict(),
  "api:remote": RemoteInput,
  "api:remoteRetry": None,
  "api:revokeGrant": z.object({ id: Id }).strict(),
  "app:checkUpdate": None,
} satisfies Record<InvokeChannel, z.ZodTypeAny>;

export interface IpcExtras {
  /** Fetches and validates the website update manifest; null on any failure. */
  checkUpdate?(): Promise<import("../../../src/studio/domain/update").UpdateInfo | null>;
  pickChromePath(): Promise<string | null>;
  openDataDir(): Promise<void>;
  /** System picker for images; resolves to absolute paths (never sent to the renderer). */
  pickImages(multiple: boolean): Promise<string[]>;
  /** System picker for one video to edit (MP4/MOV/AVI/WMV); absolute path or null. */
  pickVideo(): Promise<string | null>;
  pickDirectory(): Promise<string | null>;
  openPath(file: string): Promise<void>;
  showItem(file: string): void;
  /** "Lưu thành…" dialog for the agent guide; absolute path or null when cancelled. */
  pickSavePath(defaultName: string): Promise<string | null>;
}

type Payload<C extends InvokeChannel> = z.infer<(typeof SCHEMAS)[C]>;

export async function dispatch(service: StudioService, extras: IpcExtras, channel: InvokeChannel, data: unknown): Promise<unknown> {
  switch (channel) {
    case "snapshot:get":
      return service.snapshot();
    case "profile:create":
      return service.createProfile(data as Payload<"profile:create">);
    case "profile:update": {
      const d = data as Payload<"profile:update">;
      return service.updateProfile(d.id, d.input);
    }
    case "profile:delete":
      return service.deleteProfile((data as Payload<"profile:delete">).id);
    case "proxy:check":
      return service.checkProxy(data as Payload<"proxy:check">);
    case "chrome:start": {
      const d = data as Payload<"chrome:start">;
      return service.startChrome(d.id, d.url || d.mode ? { ...(d.url ? { url: d.url } : {}), ...(d.mode ? { mode: d.mode } : {}) } : undefined);
    }
    case "chrome:stop":
      return service.stopChrome((data as Payload<"chrome:stop">).id);
    case "chrome:focus":
      return service.focusChrome((data as Payload<"chrome:focus">).id);
    case "chrome:park":
      return service.parkChrome((data as Payload<"chrome:park">).id);
    case "chrome:input": {
      const d = data as Payload<"chrome:input">;
      return service.sendInput(d.id, d.input);
    }
    case "chrome:identity":
      return service.checkIdentity((data as Payload<"chrome:identity">).id);
    case "chrome:openUrl": {
      const d = data as Payload<"chrome:openUrl">;
      return service.openUrl(d.id, d.url, { newTab: !!d.newTab });
    }
    case "chrome:activateTab": {
      const d = data as Payload<"chrome:activateTab">;
      return service.activateTab(d.id, d.tabId);
    }
    case "chrome:closeTab": {
      const d = data as Payload<"chrome:closeTab">;
      return service.closeTab(d.id, d.tabId);
    }
    case "chrome:tile":
      return service.tileWindows();
    case "session:refresh":
      return service.refreshSession((data as Payload<"session:refresh">).id);
    case "frames:focus":
      service.setLiveFocus((data as Payload<"frames:focus">).id);
      return null;
    case "settings:update":
      return service.updateSettings(data as Payload<"settings:update">);
    case "settings:pickChrome": {
      const p = await extras.pickChromePath();
      if (p) await service.updateSettings({ chromePath: p });
      return p;
    }
    case "app:openDataDir":
      await extras.openDataDir();
      return null;
    case "jobs:add":
      return service.addJobs(data as Payload<"jobs:add">);
    case "jobs:cancel":
      return service.cancelJob((data as Payload<"jobs:cancel">).id);
    case "jobs:retry": {
      const d = data as Payload<"jobs:retry">;
      return service.retryJob(d.id, { force: !!d.force });
    }
    case "jobs:upscale": {
      const d = data as Payload<"jobs:upscale">;
      return service.upscaleOutput(d.id, d.index);
    }
    case "jobs:followUp": {
      const d = data as Payload<"jobs:followUp">;
      return service.followUpOutput(d.id, d.index, { kind: d.kind, prompt: d.prompt });
    }
    case "jobs:remove":
      return service.removeJobs((data as Payload<"jobs:remove">).ids);
    case "jobs:older":
      return service.loadOlderJobs();
    case "queue:pause":
      return service.setQueuePaused((data as Payload<"queue:pause">).paused);
    case "queue:release":
      return service.releaseHold((data as Payload<"queue:release">).id);
    case "assets:pick": {
      const d = data as Payload<"assets:pick">;
      const files = await extras.pickImages(d?.multiple ?? true);
      return files.length ? service.stageImages(files) : [];
    }
    case "output:open":
      await extras.openPath(service.outputFile((data as Payload<"output:open">).id));
      return null;
    case "output:reveal":
      extras.showItem(service.outputFile((data as Payload<"output:reveal">).id));
      return null;
    case "output:cleanLogo":
      service.cleanOutputLogo((data as Payload<"output:cleanLogo">).id);
      return null;
    case "output:revealOriginal":
      extras.showItem(service.originalFile((data as Payload<"output:revealOriginal">).id));
      return null;
    case "output:favorite": {
      const d = data as Payload<"output:favorite">;
      return service.setOutputFavorite(d.id, d.favorite);
    }
    case "output:openInFlow":
      return service.openOutputInFlow((data as Payload<"output:openInFlow">).id);
    case "output:delete":
      return service.deleteOutputs((data as Payload<"output:delete">).ids);
    case "library:open": {
      const dir = service.libraryDir();
      await fs.mkdir(dir, { recursive: true });
      await extras.openPath(dir);
      return null;
    }
    case "library:pick": {
      const dir = await extras.pickDirectory();
      if (dir) await service.updateSettings({ libraryDir: dir });
      return dir;
    }
    case "assets:stageData": {
      const d = data as Payload<"assets:stageData">;
      return service.stageImageData(d.name, d.data);
    }
    case "assets:fromOutput":
      return service.outputAsAsset((data as Payload<"assets:fromOutput">).id);
    case "assets:pickVideo": {
      const file = await extras.pickVideo();
      return file ? service.stageVideo(file) : null;
    }
    case "assets:rights":
      return service.confirmAssetRights((data as Payload<"assets:rights">).token);
    case "output:redownload":
      return service.redownloadOutput((data as Payload<"output:redownload">).id);
    case "character:save": {
      const d = data as Payload<"character:save">;
      return service.saveCharacter(d.input, d.id);
    }
    case "character:delete":
      return service.deleteCharacter((data as Payload<"character:delete">).id);
    case "character:sync": {
      const d = data as Payload<"character:sync">;
      return service.syncCharacters(d.characterIds, d.profileIds);
    }
    case "voice:preview":
      return service.previewVoice((data as Payload<"voice:preview">).voiceId);
    case "api:server":
      return service.api.setServer(data as Payload<"api:server">);
    case "api:createKey":
      return service.api.createKey(data as Payload<"api:createKey">);
    case "api:revokeKey":
      return service.api.revokeKey((data as Payload<"api:revokeKey">).id);
    case "api:audit":
      return service.api.audit();
    case "api:guide":
      return service.api.guide();
    case "api:keyRemote": {
      const d = data as Payload<"api:keyRemote">;
      return service.api.setKeyRemote(d.id, d.remote);
    }
    case "api:remote":
      return service.api.setRemote(data as Payload<"api:remote">);
    case "api:remoteRetry":
      return service.api.retryRemote();
    case "api:revokeGrant":
      return service.api.revokeGrant((data as Payload<"api:revokeGrant">).id);
    case "api:saveGuide": {
      const file = await extras.pickSavePath("flow-studio-agent-guide.md");
      if (!file) return null;
      await fs.writeFile(file, service.api.guide(), "utf8");
      return file;
    }
    case "app:checkUpdate":
      return extras.checkUpdate ? extras.checkUpdate() : null;
  }
}

export function toErrorResult(e: unknown): IpcResult<never> {
  if (e instanceof StudioError) return { ok: false, error: { message: e.message, code: e.code, fields: e.fields } };
  return { ok: false, error: { message: "Có lỗi không mong muốn — xem nhật ký trong thư mục dữ liệu", code: "internal" } };
}

export async function handleInvoke(
  service: StudioService,
  extras: IpcExtras,
  channel: string,
  senderUrl: string | undefined | null,
  payload: unknown,
  devOrigin: string | null = null,
  onInternalError: (e: unknown, channel: string) => void = () => {},
): Promise<IpcResult<unknown>> {
  if (!isTrustedSender(senderUrl, devOrigin)) return { ok: false, error: { message: "Không được phép", code: "forbidden" } };
  if (!(INVOKE_CHANNELS as readonly string[]).includes(channel)) return { ok: false, error: { message: "Kênh không tồn tại", code: "invalid_request" } };
  const ch = channel as InvokeChannel;
  const parsed = SCHEMAS[ch].safeParse(payload);
  if (!parsed.success) return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Yêu cầu không hợp lệ", code: "invalid_request" } };
  try {
    const value = await dispatch(service, extras, ch, parsed.data);
    return { ok: true, value: value ?? null };
  } catch (e) {
    if (!(e instanceof StudioError)) onInternalError(e, ch);
    return toErrorResult(e);
  }
}
