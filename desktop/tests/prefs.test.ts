import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { applyOwnedPrefs, prepareChromePrefs } from "../src/main/chrome/prefs";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "fs-prefs-"));
  dirs.push(d);
  return d;
};
const read = (d: string) => JSON.parse(fs.readFileSync(path.join(d, "Default", "Preferences"), "utf8"));

describe("Chrome preferences owned by Flow Studio", () => {
  it("first launch: writes web languages and the WebRTC policy into a new profile", async () => {
    const d = tmp();
    expect(await prepareChromePrefs(d, { languages: ["en-US", "en"], proxied: true })).toEqual({ hasWindowPlacement: false, windowPlacement: null });
    expect(read(d)).toEqual({ intl: { accept_languages: "en-US,en", selected_languages: "en-US,en" }, webrtc: { ip_handling_policy: "disable_non_proxied_udp" } });
  });

  it("keeps everything Chrome wrote and reports a remembered window", async () => {
    const d = tmp();
    fs.mkdirSync(path.join(d, "Default"));
    const chrome = { browser: { window_placement: { left: 10, top: 10, right: 900, bottom: 700 } }, intl: { app_locale: "vi", accept_languages: "vi-VN,vi" }, profile: { name: "x" } };
    fs.writeFileSync(path.join(d, "Default", "Preferences"), JSON.stringify(chrome));
    expect(await prepareChromePrefs(d, { languages: ["ja-JP", "ja"], proxied: false })).toEqual({ hasWindowPlacement: true, windowPlacement: { x: 10, y: 10, width: 890, height: 690 } });
    expect(read(d)).toEqual({ ...chrome, intl: { app_locale: "vi", accept_languages: "ja-JP,ja", selected_languages: "ja-JP,ja" } });
  });

  it("sets Chrome's display language in Local State, keeping the rest", async () => {
    const d = tmp();
    fs.writeFileSync(path.join(d, "Local State"), JSON.stringify({ browser: { enabled_labs_experiments: [] }, intl: { other: 1 } }));
    await prepareChromePrefs(d, { languages: ["en-US", "en"], uiLocale: "en-US", proxied: true });
    expect(JSON.parse(fs.readFileSync(path.join(d, "Local State"), "utf8"))).toEqual({ browser: { enabled_labs_experiments: [] }, intl: { other: 1, app_locale: "en-US" } });
  });

  it("'like Chrome' languages leave Chrome's own setting untouched", () => {
    const cur = { intl: { accept_languages: "vi-VN,vi" } };
    expect(applyOwnedPrefs(cur, { languages: null, proxied: false })).toEqual(cur);
  });

  it("a corrupt file is set aside rather than blocking the launch", async () => {
    const d = tmp();
    fs.mkdirSync(path.join(d, "Default"));
    fs.writeFileSync(path.join(d, "Default", "Preferences"), "{not json");
    await prepareChromePrefs(d, { languages: ["en-US", "en"], proxied: true });
    expect(read(d).intl.accept_languages).toBe("en-US,en");
    expect(fs.existsSync(path.join(d, "Default", "Preferences.corrupt"))).toBe(true);
  });
});
