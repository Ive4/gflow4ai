import { GOOGLE_SIGNIN_URL, type ChromeMode, type Profile } from "../api";
import { useApi, useSnapshot } from "../context";
import { isControllable, signInMode } from "../domain/profile";

type Run = <T>(key: string, fn: () => Promise<T>, okMessage?: string) => Promise<T | undefined>;

/**
 * The Google sign-in actions shared by the profile card and the viewer.
 * - signIn: opens the sign-in page in the Chrome the setting chooses (plain = no control connection);
 *   a working Chrome is closed first, because a profile's folder can only be open in one Chrome.
 * - finish: closes the plain Chrome (cookies are written on close); the app reads the session from disk and
 *   Chrome stays closed until a job or the person needs it (AC-RES-01).
 */
export function useSignIn(p: Profile, run: Run): { mode: ChromeMode; signIn: () => Promise<unknown>; finish: () => Promise<unknown> } {
  const api = useApi();
  const mode = signInMode({ signInPlain: useSnapshot()?.settings.signInPlain ?? true });
  const signIn = () =>
    run("signin", async () => {
      if (p.chrome.state === "running" && p.chrome.mode === "plain") return api.focusChrome(p.id);
      if (isControllable(p)) {
        if (mode === "control") return api.openUrl(p.id, GOOGLE_SIGNIN_URL, { newTab: true });
        await api.stopChrome(p.id);
      }
      await api.startChrome(p.id, { url: GOOGLE_SIGNIN_URL, mode });
    });
  const finish = () =>
    run("finish", async () => {
      await api.stopChrome(p.id);
    });
  return { mode, signIn, finish };
}
