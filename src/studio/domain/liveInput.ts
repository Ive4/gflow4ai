/**
 * Controlling a parked Chrome from the app's live view (user request 03/11: Chrome stays inside Flow Studio, like
 * Muse; take it out only when really needed). The view sends pointer positions as fractions of the picture, so
 * they map onto the page whatever size the picture is shown at; keys are an allowlist, text goes in as text.
 * Shared by the viewer (building inputs) and the main process (validating them before they reach Chrome).
 */

export type LiveButton = "left" | "middle" | "right";

/** CDP modifier bits: Alt 1, Ctrl 2, Meta 4, Shift 8. */
export type LiveModifiers = number;

export type LiveInput =
  | { kind: "mouse"; tabId: string; action: "move" | "down" | "up"; x: number; y: number; button: LiveButton; buttons: number; clicks: number; modifiers: LiveModifiers }
  | { kind: "wheel"; tabId: string; x: number; y: number; dx: number; dy: number; modifiers: LiveModifiers }
  | { kind: "key"; tabId: string; key: LiveKey; modifiers: LiveModifiers }
  | { kind: "text"; tabId: string; text: string };

/** Keys the view forwards as key presses: [code, Windows virtual key, text typed by the key]. */
export const LIVE_KEYS = {
  Enter: ["Enter", 13, "\r"],
  Backspace: ["Backspace", 8, ""],
  Delete: ["Delete", 46, ""],
  Tab: ["Tab", 9, ""],
  Escape: ["Escape", 27, ""],
  ArrowUp: ["ArrowUp", 38, ""],
  ArrowDown: ["ArrowDown", 40, ""],
  ArrowLeft: ["ArrowLeft", 37, ""],
  ArrowRight: ["ArrowRight", 39, ""],
  Home: ["Home", 36, ""],
  End: ["End", 35, ""],
  PageUp: ["PageUp", 33, ""],
  PageDown: ["PageDown", 34, ""],
  a: ["KeyA", 65, ""],
  c: ["KeyC", 67, ""],
  x: ["KeyX", 88, ""],
  v: ["KeyV", 86, ""],
  z: ["KeyZ", 90, ""],
  y: ["KeyY", 89, ""],
} as const satisfies Record<string, readonly [string, number, string]>;
export type LiveKey = keyof typeof LIVE_KEYS;

const LETTERS = new Set<LiveKey>(["a", "c", "x", "v", "z", "y"]);
export const MOD = { alt: 1, ctrl: 2, meta: 4, shift: 8 } as const;
export const TEXT_MAX = 2000;

/**
 * Editing shortcuts Chrome only performs when the command is named (a synthetic Ctrl+C alone does not copy).
 * Ctrl+V is not here: the view pastes the app's clipboard as text instead.
 */
export function editCommand(key: LiveKey, modifiers: LiveModifiers): string | null {
  const ctrl = (modifiers & (MOD.ctrl | MOD.meta)) !== 0;
  if (!ctrl) return null;
  const shift = (modifiers & MOD.shift) !== 0;
  switch (key) {
    case "a":
      return "selectAll";
    case "c":
      return "copy";
    case "x":
      return "cut";
    case "z":
      return shift ? "redo" : "undo";
    case "y":
      return "redo";
    default:
      return null;
  }
}

export const modifiersOf = (e: { altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }): LiveModifiers =>
  (e.altKey ? MOD.alt : 0) | (e.ctrlKey ? MOD.ctrl : 0) | (e.metaKey ? MOD.meta : 0) | (e.shiftKey ? MOD.shift : 0);

/**
 * What a key press in the view becomes: a forwarded key (special keys, editing shortcuts) or null when the
 * character should arrive as typed text instead (so Vietnamese input methods work).
 */
export function keyFromEvent(e: { key: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }): { key: LiveKey; modifiers: LiveModifiers } | null {
  const modifiers = modifiersOf(e);
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!(k in LIVE_KEYS)) return null;
  const key = k as LiveKey;
  if (LETTERS.has(key)) return editCommand(key, modifiers) ? { key, modifiers } : null;
  return { key, modifiers };
}

const unit = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;
const mods = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 15;
const TAB_ID = /^[A-Za-z0-9._-]{1,64}$/;

interface RawInput {
  kind?: unknown;
  tabId?: unknown;
  action?: unknown;
  x?: unknown;
  y?: unknown;
  button?: unknown;
  buttons?: unknown;
  clicks?: unknown;
  modifiers?: unknown;
  dx?: unknown;
  dy?: unknown;
  key?: unknown;
  text?: unknown;
}

/** Validates an input from the renderer; null = refused. Wheel deltas are clamped. */
export function parseLiveInput(raw: unknown): LiveInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as RawInput;
  if (typeof r.tabId !== "string" || !TAB_ID.test(r.tabId)) return null;
  const tabId = r.tabId;
  switch (r.kind) {
    case "mouse": {
      if (r.action !== "move" && r.action !== "down" && r.action !== "up") return null;
      if (!unit(r.x) || !unit(r.y) || !mods(r.modifiers)) return null;
      if (r.button !== "left" && r.button !== "middle" && r.button !== "right") return null;
      if (!Number.isInteger(r.buttons) || (r.buttons as number) < 0 || (r.buttons as number) > 7) return null;
      if (!Number.isInteger(r.clicks) || (r.clicks as number) < 0 || (r.clicks as number) > 3) return null;
      return { kind: "mouse", tabId, action: r.action, x: r.x, y: r.y, button: r.button, buttons: r.buttons as number, clicks: r.clicks as number, modifiers: r.modifiers as number };
    }
    case "wheel": {
      if (!unit(r.x) || !unit(r.y) || !mods(r.modifiers)) return null;
      if (typeof r.dx !== "number" || typeof r.dy !== "number" || !Number.isFinite(r.dx) || !Number.isFinite(r.dy)) return null;
      const clamp = (v: number) => Math.max(-2000, Math.min(2000, v));
      return { kind: "wheel", tabId, x: r.x, y: r.y, dx: clamp(r.dx), dy: clamp(r.dy), modifiers: r.modifiers as number };
    }
    case "key": {
      if (typeof r.key !== "string" || !Object.hasOwn(LIVE_KEYS, r.key) || !mods(r.modifiers)) return null;
      const key = r.key as LiveKey;
      if (LETTERS.has(key) && !editCommand(key, r.modifiers as number)) return null;
      return { kind: "key", tabId, key, modifiers: r.modifiers as number };
    }
    case "text": {
      if (typeof r.text !== "string" || !r.text || r.text.length > TEXT_MAX) return null;
      return { kind: "text", tabId, text: r.text };
    }
    default:
      return null;
  }
}

/** Fraction of the picture → CSS pixel in the page's viewport. */
export const toViewport = (x: number, y: number, viewport: { width: number; height: number }) => ({
  x: Math.round(x * viewport.width * 100) / 100,
  y: Math.round(y * viewport.height * 100) / 100,
});
