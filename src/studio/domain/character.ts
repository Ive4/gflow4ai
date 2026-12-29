/**
 * Local characters and voices — pure rules shared by the UI, demo, API and main process
 * (docs/build-2.0/spec.md §5.3, AC-CHR-01, AC-VOI-01/02). A character lives on this machine; Flow only ever
 * holds per-profile builds of it, recognised by the Flow ids the app recorded (never by name).
 */

export const CHAR_NAME_MAX = 40;
export const PERSONALITY_MAX = 500;
export const VOICE_DESC_MAX = 200;
export const VOICE_SAMPLE_MAX = 120;
export const PORTRAIT_MAX_BYTES = 20 * 1024 * 1024;

export type VoiceGender = "female" | "male" | "neutral";

export interface VoicePreset {
  /** Flow's voice name (same in every UI language). */
  id: string;
  gender: VoiceGender;
  /** Flow's English description, as shown in the picker. */
  en: string;
  /** Vietnamese description shown in the app. */
  vi: string;
}

const G: Record<VoiceGender, string> = { female: "Nữ", male: "Nam", neutral: "Trung tính" };
const STYLE: Record<string, string> = {
  soft: "mềm mại",
  friendly: "thân thiện",
  gravelly: "khàn",
  "easy-going": "thoải mái",
  firm: "chắc giọng",
  breezy: "nhẹ nhàng",
  bright: "tươi sáng",
  informative: "rõ ràng, mạch lạc",
  smooth: "mượt",
  breathy: "nhiều hơi",
  clear: "trong, rõ",
  excitable: "hào hứng",
  mature: "chín chắn",
  upbeat: "vui tươi",
  youthful: "trẻ trung",
  forward: "thẳng thắn",
  lively: "sôi nổi",
  knowledgeable: "am hiểu",
  even: "đều đặn",
  warm: "ấm áp",
  gentle: "dịu dàng",
  casual: "tự nhiên",
};
const PITCH: Record<string, string> = {
  high: "giọng cao",
  "mid-high": "hơi cao",
  mid: "trung",
  "mid-low": "hơi trầm",
  low: "trầm",
  lower: "trầm",
  younger: "trẻ",
};

/** The 30 preset voices of Flow's picker (live UI, 03/11/2026). */
const RAW: [string, VoiceGender, string, string][] = [
  ["Achernar", "female", "soft", "high"],
  ["Achird", "male", "friendly", "mid"],
  ["Algenib", "male", "gravelly", "low"],
  ["Algieba", "male", "easy-going", "mid-low"],
  ["Alnilam", "male", "firm", "mid-low"],
  ["Aoede", "female", "breezy", "mid"],
  ["Autonoe", "female", "bright", "mid"],
  ["Callirrhoe", "female", "easy-going", "mid"],
  ["Charon", "male", "informative", "lower"],
  ["Despina", "female", "smooth", "mid"],
  ["Enceladus", "male", "breathy", "lower"],
  ["Erinome", "female", "clear", "mid"],
  ["Fenrir", "male", "excitable", "younger"],
  ["Gacrux", "female", "mature", "mid"],
  ["Iapetus", "male", "clear", "mid-low"],
  ["Kore", "female", "firm", "mid"],
  ["Laomedeia", "female", "upbeat", "mid-high"],
  ["Leda", "female", "youthful", "mid-high"],
  ["Orus", "male", "firm", "mid-low"],
  ["Puck", "male", "upbeat", "mid"],
  ["Pulcherrima", "neutral", "forward", "mid-high"],
  ["Rasalgethi", "male", "informative", "mid"],
  ["Sadachbia", "male", "lively", "low"],
  ["Sadaltager", "male", "knowledgeable", "mid"],
  ["Schedar", "male", "even", "mid-low"],
  ["Sulafat", "female", "warm", "mid"],
  ["Umbriel", "male", "smooth", "lower"],
  ["Vindemiatrix", "female", "gentle", "mid"],
  ["Zephyr", "female", "bright", "mid-high"],
  ["Zubenelgenubi", "male", "casual", "mid-low"],
];

const EN_GENDER: Record<VoiceGender, string> = { female: "Female", male: "Male", neutral: "Ungendered" };
const enPitch = (p: string) => (p === "younger" ? "younger pitch" : `${p} pitch`);

export const VOICES: readonly VoicePreset[] = RAW.map(([id, gender, style, pitch]) => ({
  id,
  gender,
  en: `${EN_GENDER[gender]}, ${style}, ${enPitch(pitch)}`,
  vi: `${G[gender]}, ${STYLE[style]}, ${PITCH[pitch]}`,
}));

export const voiceById = (id: string) => VOICES.find((v) => v.id === id);

// ——— voice preview (AC-VOI-04) ———

/** Flow's own sample of each preset voice: a public static WAV, no account or credit (`evidence/ui-map-p3.md`). */
export const VOICE_SAMPLE_HOST = "www.gstatic.com";
export const VOICE_PREVIEW_MAX_BYTES = 4 * 1024 * 1024;

/** The sample URL of a preset voice; null for anything that is not one of Flow's 30 voices (no free-form paths). */
export function voicePreviewUrl(voiceId: string): string | null {
  const v = voiceById(voiceId);
  return v ? `https://${VOICE_SAMPLE_HOST}/aitestkitchen/voices/samples/${v.id}.wav` : null;
}

/** Cache key in `voice_previews`: one entry per preset voice (custom voices are heard through their base voice). */
export const voicePreviewKey = (voiceId: string) => `preset:${voiceId}`;

/** A RIFF/WAVE file (Flow's samples are 24 kHz PCM); an HTML error page or anything else is refused. */
export function isWav(head: Uint8Array): boolean {
  const ascii = (from: number, len: number) => String.fromCharCode(...Array.from(head.subarray(from, from + len)));
  return head.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE";
}

export interface PreviewRouteProfile {
  id: string;
  hasProxy: boolean;
  /** Chrome is open, so its forwarder already runs. */
  forwarderUp: boolean;
}

/**
 * Which profile's network fetches a sample, in order of preference: a profile whose forwarder already runs, then
 * a proxied profile (a short-lived forwarder), then a profile without proxy (this machine's own connection).
 * The file is public and carries no account data — the profile only decides which exit IP asks for it.
 */
export function voicePreviewRoute(profiles: readonly PreviewRouteProfile[]): PreviewRouteProfile[] {
  const rank = (p: PreviewRouteProfile) => (p.hasProxy && p.forwarderUp ? 0 : p.hasProxy ? 1 : 2);
  return [...profiles].sort((a, b) => rank(a) - rank(b));
}

/** Lower-case, accents removed (đ → d): "Trầm" matches "tram". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}

/**
 * Vietnamese-friendly "contains": a query typed without accents matches any accents ("pho" finds "phở" and
 * "phố"), while a query typed with accents matches those accents only ("phở" does not find "phố").
 */
export function textMatches(text: string, query: string): boolean {
  const q = query.trim();
  if (!q) return true;
  if (fold(q) === q.toLowerCase()) return fold(text).includes(fold(q));
  return text.normalize("NFC").toLowerCase().includes(q.normalize("NFC").toLowerCase());
}

/** Voices where every query word starts a word of the name or description (Vietnamese or English). */
export function searchVoices(query: string): VoicePreset[] {
  const words = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return [...VOICES];
  return VOICES.filter((v) => {
    const hay = fold(`${v.id} ${v.vi} ${v.en}`).split(/[^a-z0-9]+/).filter(Boolean);
    return words.every((w) => hay.some((h) => h.startsWith(w)));
  });
}

export type VoiceChoice = { kind: "auto" } | { kind: "preset"; preset: string } | { kind: "custom"; base: string; description: string; sample: string };

export interface CharacterDraft {
  name: string;
  personality: string;
  /** Asset tokens of images on this machine. */
  portrait: string | null;
  body: string | null;
  voice: VoiceChoice;
}

export type CharacterField = "name" | "personality" | "portrait" | "body" | "voice" | "voiceDescription" | "voiceSample";
export type CharacterValidation = { ok: true; value: CharacterDraft } | { ok: false; errors: Partial<Record<CharacterField, string>> };

const TOKEN = /^[0-9a-f]{32}$/;

/** NFC, trimmed, inner whitespace collapsed. */
export const normalizeName = (name: string) => name.normalize("NFC").trim().replace(/\s+/g, " ");
/** Names compare without case ("Bà Tư" = "bà tư"). */
export const nameKey = (name: string) => normalizeName(name).toLocaleLowerCase("vi");

export function validateCharacter(draft: CharacterDraft, others: readonly { id: string; name: string; deletedAt?: number | null | undefined }[], selfId?: string): CharacterValidation {
  const errors: Partial<Record<CharacterField, string>> = {};
  const name = normalizeName(typeof draft.name === "string" ? draft.name : "");
  const personality = (typeof draft.personality === "string" ? draft.personality : "").trim();
  if (!name) errors.name = "Nhập tên nhân vật";
  else if ([...name].length > CHAR_NAME_MAX) errors.name = `Tên tối đa ${CHAR_NAME_MAX} ký tự`;
  else if (others.some((o) => o.id !== selfId && !o.deletedAt && nameKey(o.name) === nameKey(name))) errors.name = `Đã có nhân vật “${name}”`;
  if ([...personality].length > PERSONALITY_MAX) errors.personality = `Tính cách tối đa ${PERSONALITY_MAX} ký tự`;
  if (!draft.portrait) errors.portrait = "Chọn ảnh chân dung";
  else if (!TOKEN.test(draft.portrait)) errors.portrait = "Ảnh chân dung không hợp lệ";
  if (draft.body !== null && draft.body !== undefined && !TOKEN.test(draft.body)) errors.body = "Ảnh toàn thân không hợp lệ";
  let voice: VoiceChoice = { kind: "auto" };
  const v = draft.voice;
  if (!v || v.kind === "auto") voice = { kind: "auto" };
  else if (v.kind === "preset") {
    if (!voiceById(v.preset)) errors.voice = "Chọn một giọng có sẵn";
    else voice = { kind: "preset", preset: v.preset };
  } else if (v.kind === "custom") {
    const description = (v.description ?? "").trim();
    const sample = (v.sample ?? "").trim();
    if (!voiceById(v.base)) errors.voice = "Chọn giọng gốc";
    if ([...description].length > VOICE_DESC_MAX) errors.voiceDescription = `Mô tả giọng tối đa ${VOICE_DESC_MAX} ký tự`;
    if (!sample) errors.voiceSample = "Nhập câu thoại mẫu";
    else if ([...sample].length > VOICE_SAMPLE_MAX) errors.voiceSample = `Câu thoại mẫu tối đa ${VOICE_SAMPLE_MAX} ký tự`;
    voice = { kind: "custom", base: v.base, description, sample };
  } else errors.voice = "Chọn giọng";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, personality, portrait: draft.portrait, body: draft.body ?? null, voice } };
}

/** Title the app gives a custom voice in Flow. */
export const customVoiceTitle = (characterName: string) => `Giọng ${normalizeName(characterName)}`;

export function voiceLabel(v: VoiceChoice): string {
  if (v.kind === "auto") return "Flow tự chọn";
  if (v.kind === "preset") return v.preset;
  return `${v.base} · tuỳ chỉnh`;
}

/** 64-bit FNV-1a of a string, hex — change detection only, not a security hash. */
export function fnv64(text: string): string {
  let h = 0xcbf29ce484222325n;
  const bytes = new TextEncoder().encode(text);
  for (const b of bytes) {
    h ^= BigInt(b);
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString(16).padStart(16, "0");
}

/** Hash of everything Flow's copy is built from; any change makes every build `stale` (spec §5.3). */
export function characterHash(c: Pick<CharacterDraft, "name" | "personality" | "portrait" | "body" | "voice">): string {
  const voice = c.voice.kind === "auto" ? ["auto"] : c.voice.kind === "preset" ? ["preset", c.voice.preset] : ["custom", c.voice.base, c.voice.description, c.voice.sample];
  return fnv64(JSON.stringify([normalizeName(c.name), c.personality.trim(), c.portrait, c.body ?? null, voice]));
}

/** Hash of a voice configuration, for the local preview cache. */
export const voiceHash = (v: VoiceChoice) => fnv64(JSON.stringify(v));

export type BindingState = "missing" | "ready" | "stale" | "failed";

/** State of a character's build in one profile. */
export function bindingState(binding: { state: "ready" | "stale" | "failed"; contentHash: string } | null | undefined, hash: string): BindingState {
  if (!binding) return "missing";
  if (binding.state === "failed") return "failed";
  return binding.state === "ready" && binding.contentHash === hash ? "ready" : "stale";
}

export const BINDING_LABEL: Record<BindingState, string> = { missing: "Chưa dựng", ready: "Sẵn sàng", stale: "Cần cập nhật", failed: "Dựng lỗi" };

/**
 * `@Tên` in a prompt attaches that character. Longest names win ("@Bà Tư Hai" before "@Bà Tư"); the text sent
 * to Flow keeps the name without "@". Unknown mentions are left as typed.
 */
export function parseMentions(prompt: string, characters: readonly { id: string; name: string }[]): { text: string; ids: string[] } {
  const sorted = [...characters].filter((c) => normalizeName(c.name)).sort((a, b) => normalizeName(b.name).length - normalizeName(a.name).length);
  const ids: string[] = [];
  let text = "";
  let i = 0;
  while (i < prompt.length) {
    if (prompt[i] === "@" && (i === 0 || /\s|[(“"']/.test(prompt[i - 1]!))) {
      const rest = prompt.slice(i + 1);
      const hit = sorted.find((c) => {
        const n = normalizeName(c.name);
        if (rest.length < n.length || nameKey(rest.slice(0, n.length)) !== nameKey(n)) return false;
        const after = rest[n.length];
        return after === undefined || !/[\p{L}\p{N}_]/u.test(after);
      });
      if (hit) {
        const n = normalizeName(hit.name);
        text += rest.slice(0, n.length);
        if (!ids.includes(hit.id)) ids.push(hit.id);
        i += 1 + n.length;
        continue;
      }
    }
    text += prompt[i];
    i++;
  }
  return { text, ids };
}

export type PromptSegment = { kind: "text"; text: string } | { kind: "character"; id: string; name: string };

/**
 * The prompt as Flow gets it: text runs and the characters mentioned with `@Tên` (same matching as
 * `parseMentions`), so the driver can type text and insert Flow's own mention for each character in place.
 */
export function promptSegments(prompt: string, characters: readonly { id: string; name: string }[]): PromptSegment[] {
  const sorted = [...characters].filter((c) => normalizeName(c.name)).sort((a, b) => normalizeName(b.name).length - normalizeName(a.name).length);
  const out: PromptSegment[] = [];
  let text = "";
  let i = 0;
  const flush = () => {
    if (text) out.push({ kind: "text", text });
    text = "";
  };
  while (i < prompt.length) {
    if (prompt[i] === "@" && (i === 0 || /\s|[(“"']/.test(prompt[i - 1]!))) {
      const rest = prompt.slice(i + 1);
      const hit = sorted.find((c) => {
        const n = normalizeName(c.name);
        if (rest.length < n.length || nameKey(rest.slice(0, n.length)) !== nameKey(n)) return false;
        const after = rest[n.length];
        return after === undefined || !/[\p{L}\p{N}_]/u.test(after);
      });
      if (hit) {
        flush();
        out.push({ kind: "character", id: hit.id, name: normalizeName(hit.name) });
        i += 1 + normalizeName(hit.name).length;
        continue;
      }
    }
    text += prompt[i];
    i++;
  }
  flush();
  return out;
}
