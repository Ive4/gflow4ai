import { describe, expect, it, vi } from "vitest";
import { handleInvoke, isTrustedSender, type IpcExtras } from "../src/main/ipc";
import type { StudioService } from "../src/main/service";
import { StudioError } from "../../src/studio/api";

const ID = "0c4f6a52-6f1e-4d1c-9d1e-2b1f1a0b9c11";
const extras: IpcExtras = { pickChromePath: async () => null, openDataDir: async () => {}, pickImages: async () => [], pickVideo: async () => null, pickDirectory: async () => null, openPath: async () => {}, showItem: () => {}, pickSavePath: async () => null };
const APP = "app://bundle/index.html";

function fakeService() {
  return {
    snapshot: vi.fn(() => ({ profiles: [] })),
    startChrome: vi.fn(async () => {}),
    openUrl: vi.fn(async () => {}),
    createProfile: vi.fn(async () => {
      throw new StudioError("Đã có hồ sơ cùng tên", "invalid", { name: "Đã có hồ sơ cùng tên" });
    }),
    deleteProfile: vi.fn(async () => {
      throw new Error("disk exploded at C:\\secret\\path");
    }),
  } as unknown as StudioService & Record<string, ReturnType<typeof vi.fn>>;
}

describe("IPC boundary (AC-IPC-01)", () => {
  it("trusts only the bundled renderer origin", () => {
    expect(isTrustedSender(APP)).toBe(true);
    expect(isTrustedSender("app://evil/index.html")).toBe(false);
    expect(isTrustedSender("https://labs.google/fx")).toBe(false);
    expect(isTrustedSender("file:///C:/x.html")).toBe(false);
    expect(isTrustedSender(undefined)).toBe(false);
    expect(isTrustedSender("http://localhost:5173/", "http://localhost:5173")).toBe(true);
  });

  it("rejects untrusted senders, unknown channels and malformed payloads before touching the service", async () => {
    const svc = fakeService();
    expect(await handleInvoke(svc, extras, "chrome:start", "https://evil.example/", { id: ID })).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await handleInvoke(svc, extras, "fs:readFile", APP, {})).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "chrome:start", APP, { id: "../../etc" })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "chrome:openUrl", APP, { id: ID, url: "javascript:alert(1)" })).toMatchObject({ ok: false });
    expect(await handleInvoke(svc, extras, "settings:update", APP, { evil: true })).toMatchObject({ ok: false });
    expect(svc.startChrome).not.toHaveBeenCalled();
    expect(svc.openUrl).not.toHaveBeenCalled();
  });

  it("passes valid calls through and keeps StudioError codes and field errors", async () => {
    const svc = fakeService();
    expect(await handleInvoke(svc, extras, "chrome:start", APP, { id: ID })).toEqual({ ok: true, value: null });
    expect(svc.startChrome).toHaveBeenCalledWith(ID, undefined);
    const r = await handleInvoke(svc, extras, "profile:create", APP, { name: "A", avatar: 0, note: "", proxy: { mode: "none" } });
    expect(r).toEqual({ ok: false, error: { message: "Đã có hồ sơ cùng tên", code: "invalid", fields: { name: "Đã có hồ sơ cùng tên" } } });
  });

  it("passes the plain sign-in mode through and refuses unknown modes", async () => {
    const svc = fakeService();
    expect(await handleInvoke(svc, extras, "chrome:start", APP, { id: ID, mode: "plain", url: "https://accounts.google.com/" })).toEqual({ ok: true, value: null });
    expect(svc.startChrome).toHaveBeenCalledWith(ID, { url: "https://accounts.google.com/", mode: "plain" });
    expect(await handleInvoke(svc, extras, "chrome:start", APP, { id: ID, mode: "stealth" })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "chrome:start", APP, { id: ID, args: ["--remote-debugging-port=9222"] })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(svc.startChrome).toHaveBeenCalledTimes(1);
  });

  it("hides unexpected internal errors behind a generic message", async () => {
    const svc = fakeService();
    const onErr = vi.fn();
    const r = await handleInvoke(svc, extras, "profile:delete", APP, { id: ID }, null, onErr);
    expect(r).toMatchObject({ ok: false, error: { code: "internal" } });
    expect(JSON.stringify(r)).not.toContain("secret");
    expect(onErr).toHaveBeenCalled();
  });

  it("P4 channels: frame bytes, characters and sync are validated before the service sees them", async () => {
    const svc = { ...fakeService(), stageImageData: vi.fn(async () => ({ token: "t" })), saveCharacter: vi.fn(async () => ({ id: "c-1" })), syncCharacters: vi.fn(async () => []), addJobs: vi.fn(async () => []) } as unknown as StudioService & Record<string, ReturnType<typeof vi.fn>>;
    expect(await handleInvoke(svc, extras, "assets:stageData", APP, { name: "khung.png", data: new Uint8Array([137, 80, 78, 71]) })).toEqual({ ok: true, value: { token: "t" } });
    expect(await handleInvoke(svc, extras, "assets:stageData", APP, { name: "khung.png", data: "not bytes" })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "assets:stageData", APP, { name: "x.png", data: new Uint8Array(0) })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    const input = { name: "Bà Tư", personality: "", portrait: "0".repeat(32), body: null, voice: { kind: "preset", preset: "Sulafat" } };
    expect(await handleInvoke(svc, extras, "character:save", APP, { input })).toMatchObject({ ok: true });
    expect(await handleInvoke(svc, extras, "character:save", APP, { input: { ...input, voice: { kind: "clone", file: "C:/x.wav" } } })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "character:save", APP, { input: { ...input, portrait: "../../etc/passwd" } })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "character:sync", APP, { characterIds: ["c-1"], profileIds: [ID] })).toMatchObject({ ok: true });
    expect(await handleInvoke(svc, extras, "character:sync", APP, { characterIds: [], profileIds: [ID] })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    // Studio sends characters and an uploaded video to edit; follow-up modes still only come from the library.
    const base = { mode: "video_edit", model: "omni-1.1-flash", aspect: "16:9", count: 1, editVideo: "a".repeat(32) };
    expect(await handleInvoke(svc, extras, "jobs:add", APP, { base, prompts: ["đổi nền"], profileIds: [ID], distribute: "spread", origin: "studio" })).toMatchObject({ ok: true });
    expect(await handleInvoke(svc, extras, "jobs:add", APP, { base: { ...base, mode: "video_extend" }, prompts: ["x"], profileIds: [ID], distribute: "spread" })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(await handleInvoke(svc, extras, "jobs:add", APP, { base: { ...base, mode: "character_sync" }, prompts: ["x"], profileIds: [ID], distribute: "spread" })).toMatchObject({ ok: false, error: { code: "invalid_request" } });
    expect(svc.saveCharacter).toHaveBeenCalledTimes(1);
    expect(svc.syncCharacters).toHaveBeenCalledWith(["c-1"], [ID]);
  });
});
