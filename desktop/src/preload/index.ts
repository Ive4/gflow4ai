/**
 * Sandboxed preload: exposes a tiny, fixed bridge. No Node APIs, no arbitrary channels.
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import { EVENT_FRAME, EVENT_SNAPSHOT, INVOKE_CHANNELS, type FlowStudioBridge, type InvokeChannel } from "../shared/channels";

const allowed = new Set<string>(INVOKE_CHANNELS);

const bridge: FlowStudioBridge = {
  invoke(channel: InvokeChannel, payload?: unknown) {
    if (!allowed.has(channel)) return Promise.reject(new Error("blocked channel"));
    return ipcRenderer.invoke(channel, payload);
  },
  onSnapshot(cb) {
    const h = (_e: IpcRendererEvent, s: unknown) => cb(s);
    ipcRenderer.on(EVENT_SNAPSHOT, h);
    return () => {
      ipcRenderer.removeListener(EVENT_SNAPSHOT, h);
    };
  },
  onFrame(cb) {
    const h = (_e: IpcRendererEvent, f: unknown) => cb(f);
    ipcRenderer.on(EVENT_FRAME, h);
    return () => {
      ipcRenderer.removeListener(EVENT_FRAME, h);
    };
  },
};

contextBridge.exposeInMainWorld("flowStudio", bridge);
