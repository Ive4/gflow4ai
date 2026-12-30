import { describe, expect, it } from "vitest";
import { chromeCandidates, locateChrome, resolveDarwinAppBinary } from "../src/main/chrome/locate";

describe("locateChrome (macOS / cross-platform)", () => {
  it("lists both /Applications and ~/Applications on darwin", () => {
    expect(chromeCandidates({ HOME: "/Users/alex" }, "darwin")).toEqual([
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Users/alex/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]);
    expect(chromeCandidates({}, "darwin")).toEqual(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]);
  });

  it("finds Chrome in ~/Applications when /Applications does not have it", () => {
    const userBin = "/Users/alex/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    const res = locateChrome(null, { HOME: "/Users/alex" }, "darwin", (p) => p === userBin);
    expect(res).toEqual({ found: true, path: userBin, version: null });
  });

  it("resolves a macOS .app bundle override to its inner Google Chrome binary", () => {
    const expected = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    expect(resolveDarwinAppBinary("/Applications/Google Chrome.app")).toBe(expected);
    expect(resolveDarwinAppBinary("/Applications/Google Chrome.app/")).toBe(expected);
    expect(resolveDarwinAppBinary(expected)).toBe(expected);

    const found = locateChrome("/Applications/Google Chrome.app", {}, "darwin", (p) => p === expected);
    expect(found).toEqual({ found: true, path: expected, version: null });

    const missing = locateChrome("/Applications/Empty.app", {}, "darwin", (p) => p === "/Applications/Empty.app");
    expect(missing).toEqual({ found: false, path: "/Applications/Empty.app", version: null });
  });
});
