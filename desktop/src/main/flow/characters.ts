/**
 * Flow characters the app builds and uses (docs/build-2.0/spec.md §5.3, UI read 03/11/2026 in
 * docs/build-2.0/evidence/ui-map-p3.md): each local character is built once per profile, in the profile's
 * store project, from its portrait (uploading a portrait creates the character at once, 0 credit), then named,
 * given its personality and voice. Jobs mention it by typing "@" in the composer and picking it from the store
 * project in Flow's asset picker; the inserted mention carries Flow's character id, which is checked.
 * Nothing here ever presses a generate button, and Flow resources are never deleted.
 */
import fs from "node:fs";
import path from "node:path";
import type { VoiceChoice } from "../../../../src/studio/domain/character";
import { normalizeName } from "../../../../src/studio/domain/character";
import { MOD, type TabControl } from "../chrome/tab";
import type { CharacterPageState, ComposerState, Ctl, FocusState, PageState, PickerOption, PickerState, Query, VoiceDialogState } from "./ui";
import { voiceShown } from "./ui";

/** What the driver lends this module: its tab, waits and error types. */
export interface Act {
  readonly tab: TabControl;
  readonly signal: AbortSignal;
  readonly uiMs: number;
  readonly pageMs: number;
  readonly uploadMs: number;
  check(): void;
  page(): Promise<PageState>;
  probe<T>(q: Query): Promise<T>;
  wait<T>(probe: () => Promise<T | null | undefined | false>, ms: number, what: string): Promise<T>;
  click(c: { x: number; y: number }, settleMs?: number): Promise<void>;
  assertAccount(s: PageState): void;
  fail(message: string, kind: "transient" | "content", code: string): Error;
  log(level: "info" | "warn", msg: string, meta?: Record<string, unknown>): void;
}

export interface CharacterBuild {
  name: string;
  personality: string;
  /** Portrait image on this machine. */
  portraitFile: string;
  voice: VoiceChoice;
}

const CHARACTER_IN_URL = /\/project\/[0-9a-f-]{36}\/character\/([0-9a-f-]{36})(?:[/?#]|$)/;
export const characterUrl = (projectUrl: string, ref?: string) => `${projectUrl}/character${ref ? `/${ref}` : ""}`;

const character = (a: Act) => a.probe<CharacterPageState>({ kind: "character" });
const voiceDialog = (a: Act) => a.probe<VoiceDialogState>({ kind: "voice" });
const picker = (a: Act) => a.probe<PickerState>({ kind: "picker" });

/**
 * Replaces the text of a field: click it, wait until it has the keyboard focus, clear it (select all, and
 * Backspace from the end when Flow ignores select all — seen on the character name 03/11/2026), check it is
 * empty, type, and commit with Enter / leave with Tab. Never types into a field that still holds old text.
 */
async function replaceText(a: Act, field: Ctl, text: string, commit: "Enter" | "Tab") {
  await a.click(field, 250);
  await a.wait(async () => ((await a.probe<FocusState>({ kind: "focus" })).editable ? true : null), a.uiMs, "đưa con trỏ vào ô nhập");
  await a.tab.key("a", MOD.ctrl);
  await a.tab.key("Backspace");
  let f = await a.probe<FocusState>({ kind: "focus" });
  for (let round = 0; f.value && round < 2; round++) {
    await a.tab.key("End");
    for (let i = [...f.value].length; i > 0; i--) await a.tab.key("Backspace");
    f = await a.probe<FocusState>({ kind: "focus" });
  }
  if (!f.editable || f.value) throw a.fail("Không xoá được chữ cũ trong ô nhập của Flow", "transient", "ui_changed");
  if (text) await a.tab.insertText(text);
  await a.tab.key(commit);
  await a.tab.sleep(400, a.signal);
}

/**
 * Makes one character in the store project from its portrait and returns Flow's id for it (Flow creates the
 * character the moment the portrait is uploaded). The portrait copy gets a unique name so the upload never
 * collides with another file. `finishCharacter` then names it and sets personality and voice.
 */
export async function createCharacter(a: Act, storeProjectUrl: string, c: CharacterBuild, uploadDir: string): Promise<string> {
  if (!fs.existsSync(c.portraitFile)) throw a.fail(`Ảnh chân dung của ${c.name} không còn trên máy — chọn lại ảnh trong Nhân vật`, "content", "portrait_missing");
  await a.tab.navigate(characterUrl(storeProjectUrl));
  const start = await a
    .wait(
      async () => {
        const s = await a.page();
        a.assertAccount(s);
        if (!/\/character/.test(s.url) && (s.home || s.newProject)) return "gone" as const;
        const ch = await character(a);
        return ch.upload && !ch.upload.disabled ? ch : null;
      },
      a.pageMs,
      "trang Nhân vật mới",
    )
    .catch((e: unknown) => {
      throw e instanceof Error && /Hết thời gian/.test(e.message) ? a.fail("Giao diện Flow khác dự kiến: không thấy nút Tải lên của Nhân vật mới", "transient", "ui_changed") : e;
    });
  if (start === "gone") throw a.fail("Dự án kho của hồ sơ không còn trong Flow", "transient", "store_missing");

  fs.mkdirSync(uploadDir, { recursive: true });
  const ext = path.extname(c.portraitFile).slice(1).toLowerCase() || "jpg";
  const upload = path.join(uploadDir, `fs-char-${Date.now().toString(36)}.${ext}`);
  fs.copyFileSync(c.portraitFile, upload);
  try {
    await a.tab.withFileChooser([upload], () => a.click(start.upload!, 200));
    const made = await a.wait(
      async () => {
        const s = await a.page();
        a.assertAccount(s);
        const m = CHARACTER_IN_URL.exec(s.url);
        if (!m) return null;
        const ch = await character(a);
        return ch.name && !ch.busy ? { ref: m[1]!, ch } : null;
      },
      a.uploadMs,
      "tải chân dung lên Flow",
    );
    a.log("info", "flow character created", { ref: made.ref });
    return made.ref;
  } finally {
    fs.rmSync(upload, { force: true });
  }
}

/** Names an app-made character and sets its personality and voice, then checks Flow kept them. */
export async function finishCharacter(a: Act, storeProjectUrl: string, ref: string, c: CharacterBuild): Promise<void> {
  const url = characterUrl(storeProjectUrl, ref);
  const now = await a.page();
  if (!now.url.startsWith(url)) await a.tab.navigate(url);
  await settled(a, ref, "mở nhân vật", true);
  await applyCharacter(a, c);
  await verifyCharacter(a, url, c);
}

/** Gives an app-built Flow character a new name (used to retire an outdated build: "<name> · cũ"). */
export async function renameCharacter(a: Act, storeProjectUrl: string, ref: string, name: string): Promise<void> {
  await a.tab.navigate(characterUrl(storeProjectUrl, ref));
  const ch = await settled(a, ref, "mở nhân vật cũ", false);
  if (ch.name!.value === name) return;
  await replaceText(a, ch.editName ?? ch.name!, name, "Enter");
  await a.wait(async () => ((await character(a)).name?.value === name ? true : null), a.uiMs, "đổi tên nhân vật cũ");
}

/**
 * Waits until an opened character page has loaded its saved data: Flow fills the name box a moment after the
 * box appears, and text typed before that is lost or merged (seen live 03/11/2026), so the name must read the
 * same on two polls in a row.
 */
async function settled(a: Act, ref: string, what: string, missingIsTransient: boolean): Promise<CharacterPageState> {
  let last: string | null = null;
  return a.wait(async () => {
    const s = await a.page();
    a.assertAccount(s);
    if (missingIsTransient && !/\/character\//.test(s.url) && (s.home || s.newProject)) throw a.fail("Nhân vật dựng dở không còn trong Flow", "transient", "character_missing");
    const x = await character(a);
    if (x.characterId !== ref || !x.name || x.busy) return null;
    const same = last !== null && x.name.value === last;
    last = x.name.value;
    if (!same) await a.tab.sleep(600, a.signal);
    return same ? x : null;
  }, a.pageMs, what);
}

async function applyCharacter(a: Act, c: CharacterBuild) {
  const name = normalizeName(c.name);
  let ch = await character(a);
  for (let tries = 0; ch.name && ch.name.value !== name; tries++) {
    if (tries === 2) throw a.fail("Flow không giữ tên nhân vật", "transient", "ui_changed");
    await replaceText(a, ch.editName ?? ch.name, name, "Enter");
    await a.wait(async () => ((await character(a)).name?.value === name ? true : null), a.uiMs, "đặt tên nhân vật").catch(() => null);
    ch = await character(a);
  }
  const personality = c.personality.trim();
  ch = await character(a);
  if (ch.personality && ch.personality.value.trim() !== personality) {
    await replaceText(a, ch.personality, personality, "Tab");
    await a.wait(async () => ((await character(a)).personality?.value.trim() === personality ? true : null), a.uiMs, "ghi tính cách");
  }
  await applyVoice(a, c.voice);
}

async function applyVoice(a: Act, v: VoiceChoice) {
  let ch = await character(a);
  if (v.kind === "auto") return;
  const base = v.kind === "preset" ? v.preset : v.base;
  if (v.kind === "preset" && voiceShown(ch.voice, base)) return;
  if (ch.voice && ch.voiceRemove) {
    await a.click(ch.voiceRemove, 500);
    ch = await a.wait(async () => {
      const x = await character(a);
      return x.voiceEmpty ? x : null;
    }, a.uiMs, "bỏ giọng cũ");
  }
  if (!ch.voiceEmpty) throw a.fail("Giao diện Flow khác dự kiến: không thấy nút Chọn giọng nói", "transient", "ui_changed");
  await a.click(ch.voiceEmpty, 700);
  let d = await a.wait(async () => {
    const x = await voiceDialog(a);
    return x.open ? x : null;
  }, a.uiMs, "hộp chọn giọng");
  if (d.search) {
    await a.click(d.search, 200);
    await a.tab.insertText(base);
    await a.tab.sleep(800, a.signal);
  }
  const want = base.toLowerCase();
  const item = await a
    .wait(async () => (await voiceDialog(a)).items.find((i) => i.title.toLowerCase() === want) ?? null, a.uiMs, `giọng ${base}`)
    .catch(() => {
      throw a.fail(`Flow không còn giọng ${base} cho tài khoản này`, "content", "voice_missing");
    });
  await a.click(item, 500);
  // Flow may take a preset at once (the dialog closes) or wait for "Add to character".
  const after = await a.wait(
    async () => {
      const x = await voiceDialog(a);
      if (!x.open) return "closed" as const;
      return x.add && !x.add.disabled && (v.kind !== "custom" || (x.sample && x.performance)) ? x : null;
    },
    a.uiMs,
    "chọn giọng",
  );
  if (after !== "closed") {
    d = after;
    if (v.kind === "custom") {
      if (v.sample.trim()) await replaceText(a, d.sample!, v.sample.trim(), "Tab");
      d = await voiceDialog(a);
      if (v.description.trim()) await replaceText(a, d.performance!, v.description.trim(), "Tab");
      d = await voiceDialog(a);
    }
    if (!d.add || d.add.disabled) throw a.fail("Nút Thêm vào nhân vật đang khoá", "transient", "ui_changed");
    await a.click(d.add, 800);
  } else if (v.kind === "custom") throw a.fail("Flow đóng hộp giọng trước khi tuỳ chỉnh được", "transient", "ui_changed");
  await a.wait(
    async () => {
      if ((await voiceDialog(a)).open) return null;
      const x = await character(a);
      return x.voice && (v.kind === "custom" || voiceShown(x.voice, base)) ? true : null;
    },
    a.uiMs * 2,
    "gắn giọng cho nhân vật",
  );
}

/** Reopens the character and checks Flow kept what was set (Flow saves each field when it loses focus). */
async function verifyCharacter(a: Act, url: string, c: CharacterBuild) {
  const ref = CHARACTER_IN_URL.exec(url)?.[1] ?? "";
  await a.tab.sleep(1200, a.signal);
  await a.tab.navigate(url);
  const ch = await settled(a, ref, "mở lại nhân vật", false);
  const bad: string[] = [];
  if (ch.name!.value !== normalizeName(c.name)) bad.push("tên");
  if (ch.personality && ch.personality.value.trim() !== c.personality.trim()) bad.push("tính cách");
  if (c.voice.kind === "preset" && !voiceShown(ch.voice, c.voice.preset)) bad.push("giọng");
  if (c.voice.kind === "custom" && !ch.voice) bad.push("giọng");
  if (!bad.length) return;
  // One more pass: Flow sometimes drops a save made right before navigating.
  await applyCharacter(a, c);
  await a.tab.sleep(1200, a.signal);
  await a.tab.navigate(url);
  const again = await settled(a, ref, "mở lại nhân vật", false);
  const ok = again.name!.value === normalizeName(c.name) && (!again.personality || again.personality.value.trim() === c.personality.trim()) && (c.voice.kind === "auto" || !!again.voice);
  if (!ok) throw a.fail(`Flow chưa lưu ${bad.join(", ")} của nhân vật ${c.name}`, "transient", "character_unsaved");
}

function pickerMiss(a: Act, p: PickerState) {
  a.log("warn", "character not listed yet", { project: p.project?.value ?? null, options: p.options.slice(0, 8).map((o) => o.title) });
}

/**
 * Inserts Flow's mention of an app-built character at the caret: "@" opens the picker, the store project is
 * selected, the name searched, and the inserted mention must carry `ref`.
 */
export async function insertMention(a: Act, storeTitle: string, name: string, ref: string): Promise<void> {
  const before = (await a.page()).composer?.mentions.length ?? 0;
  await a.tab.insertText("@");
  let p = await a
    .wait(async () => {
      const x = await picker(a);
      return x.open ? x : null;
    }, a.uiMs, "bộ chọn khi gõ @")
    .catch(() => {
      throw a.fail("Giao diện Flow khác dự kiến: gõ @ không mở bộ chọn", "transient", "ui_changed");
    });
  // Live logs 06/11/2026: misses happened with the picker still on the work project, so the store project is
  // re-checked before every search instead of trusting the first reading.
  const onStore = async (cur: PickerState): Promise<PickerState> => {
    if (!cur.project) {
      const later = await a.wait(async () => {
        const x = await picker(a);
        return x.open && x.project ? x : null;
      }, a.uiMs, "dự án trong bộ chọn").catch(() => null);
      if (!later) return cur;
      cur = later;
    }
    if (cur.project!.value === storeTitle) return cur;
    await a.click(cur.project!, 500);
    const opt = await a.wait(() => a.probe<{ x: number; y: number } | null>({ kind: "projectOption", title: storeTitle }), a.uiMs, "dự án kho trong bộ chọn").catch(() => null);
    if (!opt) {
      await a.tab.key("Escape");
      throw a.fail("Không thấy dự án kho trong bộ chọn của Flow", "transient", "store_missing");
    }
    await a.click(opt, 700);
    return a.wait(async () => {
      const x = await picker(a);
      return x.open && x.project?.value === storeTitle ? x : null;
    }, a.uiMs, "chọn dự án kho");
  };
  p = await onStore(p);
  const want = normalizeName(name);
  const search = async (box: PickerState["search"]) => {
    if (!box) return;
    await a.click(box, 200);
    await a.tab.key("a", MOD.ctrl);
    await a.tab.key("Backspace");
    await a.tab.insertText(name);
  };
  const find = (ms: number) =>
    a
      .wait(async () => {
        const list = (await picker(a)).options.filter((o: PickerOption) => normalizeName(o.title) === want);
        return list.length ? list : null;
      }, ms, `nhân vật ${name}`)
      .catch(() => null);
  await search(p.search);
  let options = await find(a.uiMs * 2);
  if (!options) {
    // Flow loads the store project's list after the switch; a search typed too early can be lost (seen live
    // 03/11/2026, the next try found it). Search once more and give the list longer.
    const now = await picker(a);
    pickerMiss(a, now);
    if (now.open) {
      const fixed = await onStore(now);
      await search(fixed.search);
      options = await find(a.pageMs);
    }
  }
  if (!options) {
    await a.tab.key("Escape");
    throw a.fail(`Không thấy nhân vật ${name} trong dự án kho của Flow`, "transient", "character_missing");
  }
  await a.click(options[0]!, 700);
  const c = await a.wait(async () => {
    const s = await a.page();
    const comp: ComposerState | null = s.composer;
    return comp && !s.picker && comp.mentions.length > before ? comp : null;
  }, a.uiMs * 2, `gắn nhân vật ${name}`);
  const got = c.mentions[c.mentions.length - 1]!;
  if (got.id !== ref) {
    throw a.fail(options.length > 1 ? `Dự án kho có nhiều nhân vật tên ${name} — Flow chọn nhầm bản` : `Flow gắn nhân vật ${name} khác với bản app đã dựng`, "transient", "character_mismatch");
  }
}
