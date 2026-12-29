/**
 * IPC channel names shared by the preload bridge and the main process.
 * Keep this file dependency-free: the sandboxed preload bundles it.
 */
export const INVOKE_CHANNELS = [
  "snapshot:get",
  "profile:create",
  "profile:update",
  "profile:delete",
  "proxy:check",
  "chrome:start",
  "chrome:stop",
  "chrome:focus",
  "chrome:park",
  "chrome:input",
  "chrome:identity",
  "chrome:openUrl",
  "chrome:activateTab",
  "chrome:closeTab",
  "chrome:tile",
  "session:refresh",
  "frames:focus",
  "settings:update",
  "settings:pickChrome",
  "app:openDataDir",
  "jobs:add",
  "jobs:cancel",
  "jobs:retry",
  "jobs:upscale",
  "jobs:followUp",
  "jobs:remove",
  "jobs:older",
  "queue:pause",
  "queue:release",
  "assets:pick",
  "output:open",
  "output:reveal",
  "output:cleanLogo",
  "output:revealOriginal",
  "output:favorite",
  "output:openInFlow",
  "output:delete",
  "library:open",
  "library:pick",
  "assets:stageData",
  "assets:fromOutput",
  "assets:pickVideo",
  "assets:rights",
  "output:redownload",
  "character:save",
  "character:delete",
  "character:sync",
  "voice:preview",
  "api:server",
  "api:createKey",
  "api:revokeKey",
  "api:audit",
  "api:guide",
  "api:saveGuide",
  "api:keyRemote",
  "api:remote",
  "api:remoteRetry",
  "api:revokeGrant",
  "app:checkUpdate",
] as const;

export type InvokeChannel = (typeof INVOKE_CHANNELS)[number];

export const EVENT_SNAPSHOT = "event:snapshot";
export const EVENT_FRAME = "event:frame";

/** Every invoke resolves to this envelope so error codes and field errors survive IPC. */
export type IpcResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: { message: string; code: string; fields?: Record<string, string> | undefined } };

export interface FlowStudioBridge {
  invoke<T = unknown>(channel: InvokeChannel, payload?: unknown): Promise<IpcResult<T>>;
  onSnapshot(cb: (snapshot: unknown) => void): () => void;
  onFrame(cb: (frame: unknown) => void): () => void;
}
