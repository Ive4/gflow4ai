import { describe, expect, it } from "vitest";
import { MIN_TILE, tileLayout } from "../src/main/chrome/layout";

const area = { x: 0, y: 0, width: 1920, height: 1040 };

describe("tileLayout", () => {
  it("fills the work area with one window", () => {
    expect(tileLayout(1, area, 8)).toEqual([{ x: 8, y: 8, width: 1904, height: 1024 }]);
  });

  it("puts 6 windows in a 3×2 grid without overlap and inside the screen", () => {
    const t = tileLayout(6, area);
    expect(new Set(t.map((r) => r.x)).size).toBe(3);
    expect(new Set(t.map((r) => r.y)).size).toBe(2);
    for (const r of t) {
      expect(r.x + r.width).toBeLessThanOrEqual(area.width);
      expect(r.y + r.height).toBeLessThanOrEqual(area.height);
    }
    for (let i = 0; i < t.length; i++)
      for (let j = i + 1; j < t.length; j++) {
        const a = t[i]!;
        const b = t[j]!;
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap).toBe(false);
      }
  });

  it("never shrinks windows below a usable size, respecting the area offset", () => {
    const t = tileLayout(24, { x: 100, y: 40, width: 1366, height: 728 });
    expect(t).toHaveLength(24);
    for (const r of t) {
      expect(r.width).toBeGreaterThanOrEqual(MIN_TILE.width);
      expect(r.height).toBeGreaterThanOrEqual(MIN_TILE.height);
      expect(r.x).toBeGreaterThanOrEqual(100);
    }
    expect(tileLayout(0, area)).toEqual([]);
  });
});
