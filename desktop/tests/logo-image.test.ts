import { describe, expect, it } from "vitest";
import { WatermarkEngine } from "@pilio/gemini-watermark-remover/browser";
import { removeWatermarkFromImageDataSync } from "@pilio/gemini-watermark-remover/image-data";

describe("pinned image engine detection gate", () => {
  for (const marked of [false, true]) {
    it(marked ? "accepts a known Gemini alpha logo" : "rejects an unmarked image", async () => {
      const width = 1024, height = 1024;
      const data = new Uint8ClampedArray(width * height * 4);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const v = 70 + Math.round(25 * Math.sin(x / 70) + 15 * Math.cos(y / 61));
        data.set([v, v + 10, v + 20, 255], i);
      }
      if (marked) {
        const engine = await WatermarkEngine.create();
        const alpha = await engine.getAlphaMap(48);
        for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
          const i = ((height - 80 + y) * width + width - 80 + x) * 4;
          const a = alpha[y * 48 + x] ?? 0;
          for (let c = 0; c < 3; c++) data[i + c] = Math.round((data[i + c] ?? 0) * (1 - a) + 255 * a);
        }
      }
      const before = data.slice();
      const result = removeWatermarkFromImageDataSync({ width, height, data });
      const meta = result.meta;
      const decision = meta.decisionPath as { decision?: string; detectionCandidate?: { evidence?: { productionEvidence?: boolean } } } | undefined;
      const accepted = Boolean(meta.applied && !meta.selectionDebug?.hardReject && decision?.decision === "accept" && decision.detectionCandidate?.evidence?.productionEvidence === true);
      expect(accepted).toBe(marked);
      const changed = result.imageData.data.some((v, i) => v !== before[i]);
      expect(changed).toBe(marked);
    });
  }
});