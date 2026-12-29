/**
 * The Studio composer's state, shared by every screen that can start a follow-up ("Kéo dài" in the library puts
 * the source into the Studio box). Settings persist in localStorage (AC-STU-12); the draft lives for the session.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_PREFS, EMPTY_DRAFT, parsePrefs, PREFS_KEY, type ComposerAsset, type ComposerContext, type ComposerDraft, type ComposerPrefs } from "../../domain/composer";
import { OMNI_MAX_INGREDIENTS } from "../../domain/flow";

interface State {
  prefs: ComposerPrefs;
  draft: ComposerDraft;
  /** Saved settings were read (client only, after hydration). */
  loaded: boolean;
  /** Bumps when another screen wants the box focused. */
  focusTick: number;
}

let state: State = { prefs: DEFAULT_PREFS, draft: EMPTY_DRAFT, loaded: false, focusTick: 0 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const save = (prefs: ComposerPrefs) => {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage full or disabled: settings simply do not persist.
  }
};

export const composer = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** Reads saved settings once on the client. */
  load() {
    if (state.loaded) return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(PREFS_KEY);
    } catch {
      raw = null;
    }
    state = { ...state, prefs: raw ? parsePrefs(raw) : DEFAULT_PREFS, loaded: true };
    emit();
  },
  setPrefs(patch: Partial<ComposerPrefs>) {
    const prefs = { ...state.prefs, ...patch };
    state = { ...state, prefs };
    save(prefs);
    emit();
  },
  setDraft(patch: Partial<ComposerDraft>) {
    state = { ...state, draft: { ...state.draft, ...patch } };
    emit();
  },
  focus() {
    state = { ...state, focusTick: state.focusTick + 1 };
    emit();
  },
  /** "Kéo dài" / "Sửa video" on a finished video: the box carries the source; settings stay as they were. */
  setContext(ctx: ComposerContext | null) {
    state = { ...state, draft: { ...state.draft, context: ctx, editVideo: ctx ? null : state.draft.editVideo } };
    emit();
    if (ctx) composer.focus();
  },
  /** "Dùng làm khung đầu": Video · Khung hình with this image as the start frame (AC-STU-09). */
  useAsStart(asset: ComposerAsset) {
    const prefs: ComposerPrefs = { ...state.prefs, kind: "video", way: "frames" };
    state = { ...state, prefs, draft: { ...state.draft, start: asset, context: null, editVideo: null } };
    save(prefs);
    emit();
    composer.focus();
  },
  /** "Dùng làm thành phần": Video · Thành phần with this image added (up to Omni's limit). */
  addIngredient(asset: ComposerAsset) {
    const prefs: ComposerPrefs = { ...state.prefs, kind: "video", way: "ingredients" };
    const refs = state.draft.refs.some((r) => r.token === asset.token) ? state.draft.refs : [...state.draft.refs, asset].slice(0, OMNI_MAX_INGREDIENTS);
    state = { ...state, prefs, draft: { ...state.draft, refs, context: null, editVideo: null } };
    save(prefs);
    emit();
    composer.focus();
  },
  /** Text filled from a suggestion (never sends anything, AC-STU-01). */
  fill(text: string, kind?: ComposerPrefs["kind"]) {
    if (kind && kind !== state.prefs.kind) composer.setPrefs({ kind });
    state = { ...state, draft: { ...state.draft, text } };
    emit();
    composer.focus();
  },
};

export function useComposer(): State {
  return useSyncExternalStore(composer.subscribe, composer.get, composer.get);
}
