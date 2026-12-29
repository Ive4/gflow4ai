/** StudioApi over the preload bridge. Holds the latest snapshot/frames pushed by the main process. */
import { StudioError, type Frame, type Snapshot, type StudioApi } from "../../../src/studio/api";
import type { FlowStudioBridge, InvokeChannel, IpcResult } from "../shared/channels";

declare global {
  interface Window {
    flowStudio?: FlowStudioBridge;
  }
}

export function createIpcApi(bridge: FlowStudioBridge): StudioApi {
  let snap: Snapshot | null = null;
  const listeners = new Set<() => void>();
  const frameListeners = new Set<(f: Frame) => void>();
  const frames = new Map<string, Frame>();

  const setSnap = (s: Snapshot) => {
    snap = s;
    const ids = new Set(s.profiles.filter((p) => p.chrome.state === "running").map((p) => p.id));
    for (const id of frames.keys()) if (!ids.has(id)) frames.delete(id);
    listeners.forEach((l) => l());
  };

  bridge.onSnapshot((s) => setSnap(s as Snapshot));
  bridge.onFrame((f) => {
    const frame = f as Frame;
    frames.set(frame.profileId, frame);
    frameListeners.forEach((l) => l(frame));
  });

  async function call<T>(channel: InvokeChannel, payload?: unknown): Promise<T> {
    const r = (await bridge.invoke<T>(channel, payload)) as IpcResult<T>;
    if (!r.ok) throw new StudioError(r.error.message, r.error.code, r.error.fields);
    return r.value;
  }

  return {
    getSnapshot: () => snap,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async load() {
      const s = await call<Snapshot>("snapshot:get");
      setSnap(s);
      return s;
    },
    createProfile: (input) => call("profile:create", input),
    updateProfile: (id, input) => call("profile:update", { id, input }),
    deleteProfile: (id) => call("profile:delete", { id }),
    checkProxy: (target) => call("proxy:check", target),
    startChrome: (id, opts) => call("chrome:start", { id, ...(opts?.url ? { url: opts.url } : {}), ...(opts?.mode ? { mode: opts.mode } : {}) }),
    stopChrome: (id) => call("chrome:stop", { id }),
    focusChrome: (id) => call("chrome:focus", { id }),
    parkChrome: (id) => call("chrome:park", { id }),
    sendInput: (id, input) => call("chrome:input", { id, input }),
    checkIdentity: (id) => call("chrome:identity", { id }),
    openUrl: (id, url, opts) => call("chrome:openUrl", { id, url, newTab: !!opts?.newTab }),
    activateTab: (id, tabId) => call("chrome:activateTab", { id, tabId }),
    closeTab: (id, tabId) => call("chrome:closeTab", { id, tabId }),
    refreshSession: (id) => call("session:refresh", { id }),
    subscribeFrames(l) {
      frameListeners.add(l);
      return () => frameListeners.delete(l);
    },
    getFrame: (id) => frames.get(id) ?? null,
    setLiveFocus(id) {
      void call("frames:focus", { id }).catch(() => {});
    },
    tileWindows: () => call("chrome:tile"),
    updateSettings: (patch) => call("settings:update", patch),
    pickChromePath: () => call("settings:pickChrome"),
    openDataDir: () => call("app:openDataDir"),
    addJobs: (input) => call("jobs:add", input),
    cancelJob: (id) => call("jobs:cancel", { id }),
    retryJob: (id, opts) => call("jobs:retry", { id, ...(opts?.force ? { force: true } : {}) }),
    upscaleOutput: (jobId, index) => call("jobs:upscale", { id: jobId, index }),
    followUpOutput: (jobId, index, input) => call("jobs:followUp", { id: jobId, index, kind: input.kind, prompt: input.prompt }),
    removeJobs: (ids) => call("jobs:remove", { ids }),
    loadOlderJobs: () => call("jobs:older"),
    setQueuePaused: (paused) => call("queue:pause", { paused }),
    releaseHold: (id) => call("queue:release", { id }),
    pickImages: (opts) => call("assets:pick", { multiple: opts?.multiple ?? true }),
    assetUrl: (token) => `fsmedia://asset/${token}`,
    openOutput: (id) => call("output:open", { id }),
    revealOutput: (id) => call("output:reveal", { id }),
    cleanOutputLogo: (id) => call("output:cleanLogo", { id }),
    revealOriginal: (id) => call("output:revealOriginal", { id }),
    setOutputFavorite: (id, favorite) => call("output:favorite", { id, favorite }),
    openOutputInFlow: (id) => call("output:openInFlow", { id }),
    deleteOutputs: (ids) => call("output:delete", { ids }),
    openLibrary: () => call("library:open"),
    pickLibraryDir: () => call("library:pick"),
    stageImageData: (name, data) => call("assets:stageData", { name, data }),
    outputAsAsset: (id) => call("assets:fromOutput", { id }),
    pickEditVideo: () => call("assets:pickVideo"),
    confirmAssetRights: (token) => call("assets:rights", { token }),
    redownloadOutput: (id) => call("output:redownload", { id }),
    saveCharacter: (input, id) => call("character:save", { input, ...(id ? { id } : {}) }),
    deleteCharacter: (id) => call("character:delete", { id }),
    previewVoice: (voiceId) => call("voice:preview", { voiceId }),
    syncCharacters: (characterIds, profileIds) => call("character:sync", { characterIds, profileIds }),
    setApiServer: (input) => call("api:server", input),
    createApiKey: (input) => call("api:createKey", input),
    revokeApiKey: (id) => call("api:revokeKey", { id }),
    listApiAudit: () => call("api:audit"),
    agentGuide: () => call("api:guide"),
    saveAgentGuide: () => call("api:saveGuide"),
    setApiKeyRemote: (id, remote) => call("api:keyRemote", { id, remote }),
    setRemoteAccess: (input) => call("api:remote", input),
    retryRemote: () => call("api:remoteRetry"),
    revokeOAuthGrant: (id) => call("api:revokeGrant", { id }),
    checkUpdate: () => call("app:checkUpdate"),
  };
}
