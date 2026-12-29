import { useStudioText } from "../../ui/Locale";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, toast, useApi } from "../../context";

export type VoicePreviewState = { voiceId: string; phase: "loading" | "playing" } | null;

/**
 * One shared player for "Nghe thử" (AC-VOI-04): a click plays a preset voice's sample, a second click on the same
 * voice stops it, another voice replaces it. Late answers of an earlier click are ignored.
 */
export function useVoicePreview() {
  const t = useStudioText();
  const api = useApi();
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const current = useRef<string | null>(null);
  const [state, setState] = useState<VoicePreviewState>(null);

  const show = (s: VoicePreviewState) => {
    current.current = s?.voiceId ?? null;
    setState(s);
  };

  const stop = useCallback(() => {
    turn.current++;
    audio.current?.pause();
    show(null);
  }, []);

  useEffect(
    () => () => {
      turn.current++;
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  const toggle = useCallback(
    async (voiceId: string) => {
      if (current.current === voiceId) {
        stop();
        return;
      }
      const mine = ++turn.current;
      audio.current?.pause();
      show({ voiceId, phase: "loading" });
      try {
        const p = await api.previewVoice(voiceId);
        if (mine !== turn.current) return;
        const el = audio.current ?? (audio.current = new Audio());
        el.onended = () => {
          if (mine === turn.current) show(null);
        };
        el.src = p.url;
        await el.play();
        if (mine === turn.current) show({ voiceId, phase: "playing" });
      } catch (e) {
        if (mine !== turn.current) return;
        show(null);
        toast({ tone: "bad", title: t("Chưa nghe thử được", "Couldn't preview voice"), body: t(errorMessage(e)) }, 6000);
      }
    },
    [api, stop, t],
  );

  return { state, toggle, stop };
}
