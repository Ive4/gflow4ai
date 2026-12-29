import { describe, expect, it } from "vitest";
import { editCommand, keyFromEvent, MOD, parseLiveInput, toViewport } from "./liveInput";

const ev = (key: string, m: Partial<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }> = {}) => ({ key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...m });
const mouse = (over: Record<string, unknown> = {}) => ({ kind: "mouse", tabId: "T1", action: "down", x: 0.5, y: 0.25, button: "left", buttons: 1, clicks: 1, modifiers: 0, ...over });

describe("controlling Chrome from the app's live view", () => {
  it("maps a point of the picture onto the page, whatever size the picture is shown at", () => {
    expect(toViewport(0.5, 0.25, { width: 1280, height: 860 })).toEqual({ x: 640, y: 215 });
    expect(toViewport(1, 1, { width: 1280, height: 860 })).toEqual({ x: 1280, y: 860 });
  });

  it("forwards special keys and editing shortcuts; plain characters arrive as typed text", () => {
    expect(keyFromEvent(ev("Enter"))).toEqual({ key: "Enter", modifiers: 0 });
    expect(keyFromEvent(ev("Backspace"))).toEqual({ key: "Backspace", modifiers: 0 });
    expect(keyFromEvent(ev("a", { ctrlKey: true }))).toEqual({ key: "a", modifiers: MOD.ctrl });
    expect(keyFromEvent(ev("a"))).toBeNull();
    expect(keyFromEvent(ev("ă"))).toBeNull();
    expect(keyFromEvent(ev("v", { ctrlKey: true }))).toBeNull(); // pasted as text from the app's clipboard
  });

  it("names the editing command Chrome needs for copy, cut, undo and redo", () => {
    expect(editCommand("c", MOD.ctrl)).toBe("copy");
    expect(editCommand("z", MOD.ctrl | MOD.shift)).toBe("redo");
    expect(editCommand("c", 0)).toBeNull();
  });

  it("refuses anything outside the picture or the key allowlist", () => {
    expect(parseLiveInput(mouse())).toMatchObject({ kind: "mouse", x: 0.5 });
    expect(parseLiveInput(mouse({ x: 1.2 }))).toBeNull();
    expect(parseLiveInput(mouse({ tabId: "../x" }))).toBeNull();
    expect(parseLiveInput({ kind: "key", tabId: "T1", key: "F12", modifiers: 0 })).toBeNull();
    expect(parseLiveInput({ kind: "key", tabId: "T1", key: "a", modifiers: 0 })).toBeNull();
    expect(parseLiveInput({ kind: "text", tabId: "T1", text: "x".repeat(2001) })).toBeNull();
    expect(parseLiveInput({ kind: "eval", tabId: "T1" })).toBeNull();
  });

  it("clamps scroll steps", () => {
    expect(parseLiveInput({ kind: "wheel", tabId: "T1", x: 0.1, y: 0.1, dx: 0, dy: 99999, modifiers: 0 })).toMatchObject({ dy: 2000 });
  });
});
