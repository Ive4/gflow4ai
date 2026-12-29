import { useStudioText } from "./Locale";
import { Lock, MousePointerClick } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent, type WheelEvent } from "react";
import type { Profile, StudioApi } from "../api";
import { errorMessage, toast, useApi, useFrame, useNow, useSnapshot } from "../context";
import { keyFromEvent, modifiersOf, TEXT_MAX, type LiveInput } from "../domain/liveInput";
import { LiveFrame } from "./LiveFrame";
import { cx } from "./primitives";

/** Text/key inputs carry the tab id added at send time. */
type Pending = LiveInput extends infer T ? (T extends LiveInput ? Omit<T, "tabId"> : never) : never;

const unit = (v: number) => Math.max(0, Math.min(1, v));
const clicks = (detail: number) => Math.max(1, Math.min(3, detail || 1));

/**
 * Sends inputs one after another (order matters: an input method types Backspace then the accented letter) and
 * merges pointer moves that pile up while the previous input is still on its way.
 */
function useLiveSender(api: StudioApi, profileId: string) {
  const chain = useRef<Promise<void>>(Promise.resolve());
  const pendingMove = useRef<LiveInput | null>(null);
  const lastError = useRef(0);
  const t = useStudioText();
  const fail = useCallback((e: unknown) => {
    if (Date.now() - lastError.current < 4000) return;
    lastError.current = Date.now();
    toast({ tone: "bad", title: t("Chrome chưa nhận thao tác", "Chrome didn't take that input"), body: t(errorMessage(e)) }, 5000);
  }, [t]);
  return useCallback(
    (input: LiveInput) => {
      const send = api.sendInput?.bind(api);
      if (!send) return;
      if (input.kind === "mouse" && input.action === "move") {
        const queued = pendingMove.current !== null;
        pendingMove.current = input;
        if (queued) return;
        chain.current = chain.current.then(() => {
          const m = pendingMove.current;
          pendingMove.current = null;
          return m ? send(profileId, m) : undefined;
        }).catch(fail);
        return;
      }
      chain.current = chain.current.then(() => send(profileId, input)).catch(fail);
    },
    [api, profileId, fail],
  );
}

/**
 * The viewer's live picture of a controlled Chrome that the person can use directly: click, drag, scroll and type
 * into it while the real window stays parked inside the app (like Muse; "Lấy Chrome ra" is only for native menus
 * and dialogs). Keyboard input goes through a hidden text box so Vietnamese input methods and paste work.
 * Watch-only while a generation job drives the profile.
 */
export function ControlFrame({ profile, rounded = "rounded-[18px]" }: { profile: Profile; rounded?: string }) {
  const t = useStudioText();
  const api = useApi();
  const frame = useFrame(profile.id);
  const snapshot = useSnapshot();
  const now = useNow(1000);
  const jobRunning = !!snapshot?.queue.active[profile.id];
  const tabId = frame?.tabId ?? null;
  const can = !!api.sendInput && !!tabId && !jobRunning;
  const send = useLiveSender(api, profile.id);
  const box = useRef<HTMLDivElement>(null);
  const keys = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const dragging = useRef(false);
  const [typing, setTyping] = useState(false);

  // A job that starts while the person is typing takes over: stop sending keys.
  useEffect(() => {
    if (!can) keys.current?.blur();
  }, [can]);

  const emit = useCallback((p: Pending) => {
    if (!tabId) return;
    send({ ...p, tabId } as LiveInput);
  }, [send, tabId]);

  const at = (e: { clientX: number; clientY: number }) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width < 1 || r.height < 1) return { x: 0, y: 0 };
    return { x: unit((e.clientX - r.left) / r.width), y: unit((e.clientY - r.top) / r.height) };
  };

  const typeText = (text: string) => {
    for (let i = 0; i < text.length; i += TEXT_MAX) emit({ kind: "text", text: text.slice(i, i + TEXT_MAX) });
  };
  const flush = () => {
    const el = keys.current;
    if (!el || !el.value) return;
    const v = el.value;
    el.value = "";
    typeText(v);
  };

  if (!frame) return <LiveFrame profile={profile} rounded={rounded} />;

  const age = Math.max(0, Math.round((now - frame.at) / 1000));
  const ratio = frame.width > 0 && frame.height > 0 ? frame.width / frame.height : 16 / 9;

  const onMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (!can) return;
    e.preventDefault();
    keys.current?.focus({ preventScroll: true });
    if (e.button !== 0) return; // right/middle would open Chrome's own menus off-screen
    dragging.current = true;
    emit({ kind: "mouse", action: "down", ...at(e), button: "left", buttons: 1, clicks: clicks(e.detail), modifiers: modifiersOf(e) });
  };
  const release = (e: MouseEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    emit({ kind: "mouse", action: "up", ...at(e), button: "left", buttons: 0, clicks: clicks(e.detail), modifiers: modifiersOf(e) });
  };
  const onMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!can) return;
    emit({ kind: "mouse", action: "move", ...at(e), button: "left", buttons: e.buttons & 1, clicks: 0, modifiers: modifiersOf(e) });
  };
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!can) return;
    const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1;
    emit({ kind: "wheel", ...at(e), dx: e.deltaX * k, dy: e.deltaY * k, modifiers: modifiersOf(e) });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation(); // Esc and arrows belong to Chrome while typing into it
    if (composing.current || e.nativeEvent.isComposing || e.key === "Process") return;
    const k = keyFromEvent(e);
    if (k) {
      e.preventDefault();
      flush();
      emit({ kind: "key", ...k });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() !== "v") {
      e.preventDefault(); // app shortcuts (reload, print…) must not fire from here
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    if (text) typeText(text);
  };

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: `calc((100vh - 240px) * ${ratio.toFixed(4)})` }}>
      <div
        ref={box}
        role="application"
        aria-label={can ? t(`Màn hình ${profile.name} — bấm để điều khiển`, `${profile.name} screen — click to control`) : t(`Màn hình ${profile.name}`, `${profile.name} screen`)}
        className={cx("relative w-full select-none overflow-hidden bg-ink/90 ring-1 ring-line transition-shadow", rounded, typing && "ring-2 ring-brand", can ? "cursor-default" : "cursor-not-allowed")}
        style={{ aspectRatio: `${frame.width} / ${frame.height}` }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={release}
        onMouseLeave={release}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <img src={frame.src} alt="" className="pointer-events-none absolute inset-0 size-full object-fill" draggable={false} />
        <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex h-6 items-center gap-1.5 rounded-full bg-ink/55 px-2 text-[11px] font-medium text-on-ink backdrop-blur-md">
          <span className="size-1.5 animate-pulse-dot rounded-full bg-live" aria-hidden />
          {t("Trực tiếp", "Live")}{age > 3 ? ` · ${age}s` : ""}
        </span>
        {api.sendInput && (
          <span className={cx("pointer-events-none absolute right-2.5 top-2.5 inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-[11px] font-medium backdrop-blur-md", jobRunning ? "bg-surface/90 text-warn-ink" : typing ? "bg-brand text-on-ink" : "bg-ink/55 text-on-ink")}>
            {jobRunning ? <Lock className="size-3" aria-hidden /> : <MousePointerClick className="size-3" aria-hidden />}
            {jobRunning ? t("Đang chạy việc — chỉ xem", "Running a job — view only") : typing ? t("Đang gõ vào Chrome", "Typing into Chrome") : t("Bấm để điều khiển", "Click to control")}
          </span>
        )}
        <textarea
          ref={keys}
          aria-label={t(`Gõ vào Chrome của ${profile.name}`, `Type into ${profile.name}'s Chrome`)}
          className="pointer-events-none absolute left-0 top-0 size-px resize-none opacity-0"
          tabIndex={can ? 0 : -1}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={!can}
          onFocus={() => setTyping(true)}
          onBlur={() => {
            flush();
            setTyping(false);
          }}
          onKeyDown={onKeyDown}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
            flush();
          }}
          onInput={() => {
            if (!composing.current) flush();
          }}
          onPaste={onPaste}
        />
      </div>
    </div>
  );
}
