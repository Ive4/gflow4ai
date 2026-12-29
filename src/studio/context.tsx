import { useStudioText } from "./ui/Locale";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { StudioError, type Frame, type Snapshot, type StudioApi } from "./api";

const ApiContext = createContext<StudioApi | null>(null);

export function StudioProvider({ api, children }: { api: StudioApi; children: ReactNode }) {
  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi(): StudioApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error("useApi outside StudioProvider");
  return api;
}

export function useSnapshot(): Snapshot | null {
  const api = useApi();
  return useSyncExternalStore(
    api.subscribe,
    () => api.getSnapshot(),
    () => null,
  );
}

/** Latest live frame of one profile (null when Chrome is off or no capture yet). */
export function useFrame(profileId: string | null): Frame | null {
  const api = useApi();
  const [frame, setFrame] = useState<Frame | null>(() => (profileId ? api.getFrame(profileId) : null));
  useEffect(() => {
    if (!profileId) {
      setFrame(null);
      return;
    }
    setFrame(api.getFrame(profileId));
    return api.subscribeFrames((f) => {
      if (f.profileId === profileId) setFrame(f);
    });
  }, [api, profileId]);
  return frame;
}

/** A clock that ticks for relative times ("12 giây trước"). */
export function useNow(intervalMs = 5000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

// ——— toasts ———

export interface Toast {
  id: number;
  tone: "ok" | "bad" | "info";
  title: string;
  body?: string | undefined;
}

let toasts: Toast[] = [];
let seq = 0;
const toastListeners = new Set<() => void>();
const emitToasts = () => toastListeners.forEach((l) => l());

export function toast(t: Omit<Toast, "id">, ms = 4200) {
  const id = ++seq;
  toasts = [...toasts.slice(-3), { ...t, id }];
  emitToasts();
  setTimeout(() => dismissToast(id), ms);
}
export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emitToasts();
}
export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toasts,
    () => toasts,
  );
}

export function errorMessage(e: unknown): string {
  if (e instanceof StudioError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return "Có lỗi không rõ — thử lại sau";
}

/** Runs an API action with a busy flag and an error toast. */
export function useAction() {
  const t = useStudioText();
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(async <T,>(key: string, fn: () => Promise<T>, okMessage?: string): Promise<T | undefined> => {
    setBusy(key);
    try {
      const r = await fn();
      if (okMessage) toast({ tone: "ok", title: okMessage });
      return r;
    } catch (e) {
      toast({ tone: "bad", title: t("Chưa làm được", "Couldn't do that"), body: errorMessage(e) }, 6000);
      return undefined;
    } finally {
      setBusy((b) => (b === key ? null : b));
    }
  }, []);
  return { busy, run };
}
