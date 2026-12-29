import { describe, expect, it } from "vitest";
import { probeExpression, type SettingsState } from "../../../desktop/src/main/flow/ui";

describe("Flow duration readback", () => {
  it("reads the visible slider even when its input is transparent", () => {
    document.body.innerHTML = '<div class="cdk-overlay-container"><div style="opacity:1"><div>Độ dài 15 giây<div style="opacity:1"><input type="range" min="0" max="12" step="1" value="12" style="opacity:0"></div></div></div></div>';
    const input = document.querySelector('input[type="range"]');
    if (!(input instanceof HTMLInputElement) || !input.parentElement?.parentElement) throw new Error("Missing test slider");
    Object.defineProperty(input.parentElement.parentElement, "innerText", { value: "Độ dài 15 giây" });
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 300, bottom: 40, width: 300, height: 40, toJSON() {} });
    try {
      const state = window.eval(probeExpression({ kind: "settings" })) as SettingsState;
      expect(state.duration).toMatchObject({ value: 12, seconds: 15, min: 0, max: 12, step: 1 });
    } finally {
      HTMLElement.prototype.getBoundingClientRect = original;
      document.body.innerHTML = "";
    }
  });
});