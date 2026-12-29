/** Pure readers of Flow's UI used by the driver (docs/build-2.0/spec.md AC-UPS-02). */
import { describe, expect, it } from "vitest";
import { menuItemAspect, menuItemPrice, menuItemUpscale, type MenuItemState } from "../src/main/flow/ui";

const item = (label: string, text = label): MenuItemState => ({ x: 0, y: 0, w: 10, h: 10, inView: true, label, text, icons: [], disabled: false, checked: false });

describe("AC-UPS-02: a price on the upscale entry stops the driver", () => {
  it("the free entries Flow showed on 03/11/2026 state no price", () => {
    expect(menuItemPrice(item("1080p Upscaled"))).toBeNull();
    expect(menuItemPrice(item("720p Đã tăng độ phân giải"))).toBeNull();
  });

  it("a stated number of credits is read in English and Vietnamese", () => {
    expect(menuItemPrice(item("1080p Upscaled", "1080p Upscaled · 20 credits"))).toBe(20);
    expect(menuItemPrice(item("4K", "4K · 1.000 tín dụng"))).toBe(1000);
    expect(menuItemPrice(item("720p", "720p 1 credit"))).toBe(1);
  });

  it("the upscale entry is found by its size, not by the price text", () => {
    const menu = [item("270p GIF"), item("720p Original size"), item("1080p Upscaled · 20 credits")];
    expect(menuItemUpscale(menu, "1080p")?.label).toBe("1080p Upscaled · 20 credits");
    expect(menuItemPrice(menuItemUpscale(menu, "1080p")!)).toBe(20);
  });
});

describe("Flow 12/2026: image aspect is a menu", () => {
  const menu = ["16:9 Widescreen", "9:16 Stories", "1:1 Profile", "4:3 TV", "3:4 Portrait", "21:9", "1:8"].map((l) => item(l));
  it("finds the entry by its ratio, whatever name follows", () => {
    expect(menuItemAspect(menu, "9:16")?.label).toBe("9:16 Stories");
    expect(menuItemAspect(menu, "1:1")?.label).toBe("1:1 Profile");
    expect(menuItemAspect(menu, "21:9")?.label).toBe("21:9");
  });
  it("never takes a longer ratio for a shorter one", () => {
    expect(menuItemAspect(menu, "1:8")?.label).toBe("1:8");
    expect(menuItemAspect(menu, "2:3")).toBeNull();
  });
});

describe("prices are read without knowing the language of Flow", () => {
  it("reads the number next to any word for credits", () => {
    expect(menuItemPrice(item("4K", "4K · 50 クレジット"))).toBe(50);
    expect(menuItemPrice(item("1080p", "1080p · 20 créditos"))).toBe(20);
  });
  it("sizes alone are never a price (labels live 29/12/2026)", () => {
    for (const l of ["1K Original size (1K)", "2K Upscaled", "4K Upscaled", "270p Animated GIF", "360p Original size", "720p Upscaled", "720p 元のサイズ"]) expect(menuItemPrice(item(l))).toBeNull();
  });
});
