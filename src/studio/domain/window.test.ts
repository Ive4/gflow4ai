import { describe, expect, it } from "vitest";
import { centeredRect, isOffScreen, parkPosition, parkRect, WORK_WINDOW } from "./window";

const PRIMARY = { x: 0, y: 0, width: 1024, height: 768 };
const LEFT = { x: -1920, y: 0, width: 1920, height: 1080 };

describe("parking a controlled Chrome window", () => {
  it("parks left of every display, so no monitor shows it", () => {
    expect(parkPosition([PRIMARY])).toEqual({ x: -1880, y: 40 });
    const p = parkRect([PRIMARY, LEFT]);
    expect(p.x + p.width).toBeLessThan(LEFT.x);
    expect(isOffScreen(p, [PRIMARY, LEFT])).toBe(true);
  });

  it("treats a window with a grabbable strip on a display as visible", () => {
    expect(isOffScreen({ x: -1100, y: 10, width: 1280, height: 860 }, [PRIMARY])).toBe(false);
    expect(isOffScreen({ x: -1270, y: 10, width: 1280, height: 860 }, [PRIMARY])).toBe(true);
    expect(isOffScreen({ x: 10, y: 900, width: 1280, height: 860 }, [PRIMARY])).toBe(true);
  });

  it("brings a window back centred in the work area, shrunk on small screens", () => {
    expect(centeredRect({ x: 0, y: 0, width: 1920, height: 1040 })).toEqual({ x: 320, y: 90, ...WORK_WINDOW });
    expect(centeredRect({ x: 0, y: 0, width: 1024, height: 728 })).toEqual({ x: 0, y: 0, width: 1024, height: 728 });
  });
});
