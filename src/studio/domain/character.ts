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
  /** Simplified Chinese description shown in the app. */
  zh: string;
}

const G: Record<VoiceGender, string> = { female: "女", male: "男", neutral: "中性" };
const STYLE: Record<string, string> = {
  soft: "柔和",
  friendly: "亲切",
  gravelly: "沙哑",
  "easy-going": "随和",
  firm: "坚定",
  breezy: "轻快",
  bright: "明亮",
  informative: "清晰知性",
  smooth: "顺滑",
  breathy: "气声感",
  clear: "清澈清晰",
  excitable: "热情饱满",
  mature: "成熟稳重",
  upbeat: "欢快",
  youthful: "年轻活力",
  forward: "直率",
  lively: "活泼",
  knowledgeable: "博学沉稳",
  even: "平稳",
  warm: "温暖",
  gentle: "温柔",
  casual: "自然随意",
};
const PITCH: Record<string, string> = {
  high: "高音",
  "mid-high": "中高音",
  mid: "中音",
  "mid-low": "中低音",
  low: "低音",
  lower: "低沉",
  younger: "偏年轻",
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
  zh: `${G[gender]}，${STYLE[style]}，${PITCH[pitch]}`,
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

/** Lower-case with combining diacritics stripped (for accent-insensitive Latin search). */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0111/g, "d").replace(/\u0110/g, "D").toLowerCase();
}

/**
 * Unicode-friendly "contains": matches Chinese/CJK directly, is case-insensitive, and allows plain Latin
 * queries without diacritics to match accented Latin characters while keeping accented queries exact.
 */
export function textMatches(text: string, query: string): boolean {
  const q = query.trim();
  if (!q) return true;
  if (fold(q) === q.toLowerCase()) return fold(text).includes(fold(q));
  return text.normalize("NFC").toLowerCase().includes(q.normalize("NFC").toLowerCase());
}

/** Voices where every query token matches the name or description (Simplified Chinese or English). */
export function searchVoices(query: string): VoicePreset[] {
  const words = fold(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return [...VOICES];
  return VOICES.filter((v) => {
    const hay = fold(`${v.id} ${v.zh} ${v.en}`).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return words.every((w) => (/\p{Script=Han}/u.test(w) ? hay.some((h) => h.includes(w)) : hay.some((h) => h.startsWith(w))));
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
/** Names compare without case ("Alex" = "alex"). */
export const nameKey = (name: string) => normalizeName(name).toLocaleLowerCase("zh-CN");

export function validateCharacter(draft: CharacterDraft, others: readonly { id: string; name: string; deletedAt?: number | null | undefined }[], selfId?: string): CharacterValidation {
  const errors: Partial<Record<CharacterField, string>> = {};
  const name = normalizeName(typeof draft.name === "string" ? draft.name : "");
  const personality = (typeof draft.personality === "string" ? draft.personality : "").trim();
  if (!name) errors.name = "请输入角色名称";
  else if ([...name].length > CHAR_NAME_MAX) errors.name = `名称最多 ${CHAR_NAME_MAX} 个字符`;
  else if (others.some((o) => o.id !== selfId && !o.deletedAt && nameKey(o.name) === nameKey(name))) errors.name = `已存在角色“${name}”`;
  if ([...personality].length > PERSONALITY_MAX) errors.personality = `性格描述最多 ${PERSONALITY_MAX} 个字符`;
  if (!draft.portrait) errors.portrait = "请选择肖像图";
  else if (!TOKEN.test(draft.portrait)) errors.portrait = "肖像图无效";
  if (draft.body !== null && draft.body !== undefined && !TOKEN.test(draft.body)) errors.body = "全身图无效";
  let voice: VoiceChoice = { kind: "auto" };
  const v = draft.voice;
  if (!v || v.kind === "auto") voice = { kind: "auto" };
  else if (v.kind === "preset") {
    if (!voiceById(v.preset)) errors.voice = "请选择一个预设音色";
    else voice = { kind: "preset", preset: v.preset };
  } else if (v.kind === "custom") {
    const description = (v.description ?? "").trim();
    const sample = (v.sample ?? "").trim();
    if (!voiceById(v.base)) errors.voice = "请选择基础音色";
    if ([...description].length > VOICE_DESC_MAX) errors.voiceDescription = `音色描述最多 ${VOICE_DESC_MAX} 个字符`;
    if (!sample) errors.voiceSample = "请输入示例台词";
    else if ([...sample].length > VOICE_SAMPLE_MAX) errors.voiceSample = `示例台词最多 ${VOICE_SAMPLE_MAX} 个字符`;
    voice = { kind: "custom", base: v.base, description, sample };
  } else errors.voice = "请选择音色";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, personality, portrait: draft.portrait, body: draft.body ?? null, voice } };
}

/** Title the app gives a custom voice in Flow. */
export const customVoiceTitle = (characterName: string) => `${normalizeName(characterName)} 的音色`;

export function voiceLabel(v: VoiceChoice): string {
  if (v.kind === "auto") return "Flow 自动选择";
  if (v.kind === "preset") return v.preset;
  return `${v.base} · 自定义`;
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

export const BINDING_LABEL: Record<BindingState, string> = { missing: "未创建", ready: "就绪", stale: "需要更新", failed: "创建失败" };

/**
 * `@名称` in a prompt attaches that character. Longest names win ("@林阿姨家" before "@林阿姨"); the text sent
 * to Flow keeps the name without "@". Unknown mentions are left as typed.
 */
export function parseMentions(prompt: string, characters: readonly { id: string; name: string }[]): { text: string; ids: string[] } {
  const sorted = [...characters].filter((c) => normalizeName(c.name)).sort((a, b) => normalizeName(b.name).length - normalizeName(a.name).length);
  const ids: string[] = [];
  let text = "";
  let i = 0;
  while (i < prompt.length) {
    if (prompt[i] === "@" && (i === 0 || /\s|[(（“"']/.test(prompt[i - 1]!))) {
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
 * The prompt as Flow gets it: text runs and the characters mentioned with `@名称` (same matching as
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
    if (prompt[i] === "@" && (i === 0 || /\s|[(（“"']/.test(prompt[i - 1]!))) {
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
