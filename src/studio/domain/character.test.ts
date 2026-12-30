import { describe, expect, it } from "vitest";
import { bindingState, characterHash, isWav, parseMentions, promptSegments, searchVoices, textMatches, validateCharacter, voicePreviewKey, voicePreviewRoute, voicePreviewUrl, VOICES, type CharacterDraft } from "./character";

const T1 = "a".repeat(32);
const T2 = "b".repeat(32);
const draft = (over: Partial<CharacterDraft> = {}): CharacterDraft => ({ name: "林阿姨", personality: "和蔼，爱笑", portrait: T1, body: null, voice: { kind: "preset", preset: "Sulafat" }, ...over });

describe("AC-CHR-01: saving a character", () => {
  const others = [{ id: "c1", name: "林阿姨", deletedAt: null }];
  it("empty name / 41 chars / duplicate name / no portrait are refused on the right field", () => {
    expect(validateCharacter(draft({ name: "  " }), [])).toEqual({ ok: false, errors: { name: "请输入角色名称" } });
    expect(validateCharacter(draft({ name: "x".repeat(41) }), [])).toEqual({ ok: false, errors: { name: "名称最多 40 个字符" } });
    expect(validateCharacter(draft({ name: "林阿姨" }), others)).toEqual({ ok: false, errors: { name: "已存在角色“林阿姨”" } });
    expect(validateCharacter(draft({ portrait: null }), [])).toEqual({ ok: false, errors: { portrait: "请选择肖像图" } });
  });
  it("40 chars is fine; the same character may keep its name; deleted names are free again", () => {
    expect(validateCharacter(draft({ name: "x".repeat(40) }), []).ok).toBe(true);
    expect(validateCharacter(draft(), others, "c1").ok).toBe(true);
    expect(validateCharacter(draft(), [{ id: "c1", name: "林阿姨", deletedAt: 5 }]).ok).toBe(true);
  });
  it("personality up to 500 characters", () => {
    expect(validateCharacter(draft({ personality: "a".repeat(501) }), [])).toEqual({ ok: false, errors: { personality: "性格描述最多 500 个字符" } });
  });
});

describe("AC-VOI-01: the 30 Flow voices", () => {
  it("lists exactly the 30 names of the live picker with Simplified Chinese descriptions", () => {
    expect(VOICES.map((v) => v.id)).toEqual([
      "Achernar", "Achird", "Algenib", "Algieba", "Alnilam", "Aoede", "Autonoe", "Callirrhoe", "Charon", "Despina",
      "Enceladus", "Erinome", "Fenrir", "Gacrux", "Iapetus", "Kore", "Laomedeia", "Leda", "Orus", "Puck",
      "Pulcherrima", "Rasalgethi", "Sadachbia", "Sadaltager", "Schedar", "Sulafat", "Umbriel", "Vindemiatrix", "Zephyr", "Zubenelgenubi",
    ]);
    expect(VOICES.find((v) => v.id === "Sulafat")).toMatchObject({ en: "Female, warm, mid pitch", zh: "女，温暖，中音" });
    expect(VOICES.every((v) => v.zh && !v.zh.includes("undefined"))).toBe(true);
  });
  it("search matches name or description in Chinese or English", () => {
    expect(searchVoices("温暖").map((v) => v.id)).toEqual(["Sulafat"]);
    expect(searchVoices("kore").map((v) => v.id)).toEqual(["Kore"]);
    expect(searchVoices("女 低")).toEqual([]);
    expect(searchVoices("男 低").map((v) => v.id)).toEqual(["Algenib", "Algieba", "Alnilam", "Charon", "Enceladus", "Iapetus", "Orus", "Sadachbia", "Schedar", "Umbriel", "Zubenelgenubi"]);
    expect(searchVoices("")).toHaveLength(30);
  });
});

describe("AC-VOI-02: custom voice sample line", () => {
  const custom = (sample: string) => validateCharacter(draft({ voice: { kind: "custom", base: "Sulafat", description: "南方口音，亲切自然", sample } }), []);
  it("0 or 121 characters are refused; 1–120 are fine", () => {
    expect(custom("")).toEqual({ ok: false, errors: { voiceSample: "请输入示例台词" } });
    expect(custom("a".repeat(121))).toEqual({ ok: false, errors: { voiceSample: "示例台词最多 120 个字符" } });
    expect(custom("a").ok).toBe(true);
    expect(custom("a".repeat(120)).ok).toBe(true);
  });
  it("an unknown preset is refused", () => {
    expect(validateCharacter(draft({ voice: { kind: "preset", preset: "Nova" } }), [])).toEqual({ ok: false, errors: { voice: "请选择一个预设音色" } });
  });
});

describe("builds in Flow follow the character's content", () => {
  it("any change of name/personality/images/voice changes the hash → build is stale", () => {
    const h = characterHash(draft());
    expect(characterHash(draft())).toBe(h);
    for (const over of [{ name: "王阿姨" }, { personality: "严肃" }, { body: T2 }, { voice: { kind: "preset" as const, preset: "Kore" } }]) expect(characterHash(draft(over))).not.toBe(h);
    expect(bindingState({ state: "ready", contentHash: h }, h)).toBe("ready");
    expect(bindingState({ state: "ready", contentHash: "old" }, h)).toBe("stale");
    expect(bindingState(null, h)).toBe("missing");
    expect(bindingState({ state: "failed", contentHash: h }, h)).toBe("failed");
  });
});

describe("@mentions in the prompt", () => {
  const chars = [
    { id: "c1", name: "林阿姨" },
    { id: "c2", name: "林阿姨家" },
    { id: "c3", name: "Alex" },
  ];
  it("attaches the character and sends the name without @, longest name first", () => {
    expect(parseMentions("@林阿姨家 给 @alex 端面。", chars)).toEqual({ text: "林阿姨家 给 alex 端面。", ids: ["c2", "c3"] });
    expect(parseMentions("@林阿姨 微笑着", chars)).toEqual({ text: "林阿姨 微笑着", ids: ["c1"] });
  });
  it("leaves e-mails, unknown names and partial words alone", () => {
    expect(parseMentions("mail a@Alex.cn 和 @小兰, @Alexx", chars)).toEqual({ text: "mail a@Alex.cn 和 @小兰, @Alexx", ids: [] });
  });
  it("splits the prompt into text and Flow mentions in place (the driver types them in this order)", () => {
    expect(promptSegments("@林阿姨家 给 @alex 端面。", chars)).toEqual([
      { kind: "character", id: "c2", name: "林阿姨家" },
      { kind: "text", text: " 给 " },
      { kind: "character", id: "c3", name: "Alex" },
      { kind: "text", text: " 端面。" },
    ]);
    expect(promptSegments("mail a@Alex.cn", chars)).toEqual([{ kind: "text", text: "mail a@Alex.cn" }]);
  });
});

describe("AC-LIB-01: searching prompts in Chinese and English", () => {
  const noodleBowl = "@林阿姨 端着热腾腾的拉面";
  const rainyStreet = "纸船顺着雨夜江南古镇漂流";
  it("matches Chinese substrings accurately", () => {
    expect(textMatches(noodleBowl, "拉面")).toBe(true);
    expect(textMatches(rainyStreet, "拉面")).toBe(false);
    expect(textMatches(rainyStreet, "江南古镇")).toBe(true);
  });
  it("supports accent-insensitive Latin matching and case-insensitivity", () => {
    expect(textMatches("Caf\u00e9 Latte in Paris", "cafe")).toBe(true);
    expect(textMatches("Caf\u00e9 Latte in Paris", "LATTE")).toBe(true);
    expect(textMatches(noodleBowl, "  ")).toBe(true);
  });
});

describe("AC-VOI-04: voice preview", () => {
  it("only Flow's 30 preset voices have a sample URL, on Google's static host", () => {
    expect(voicePreviewUrl("Sulafat")).toBe("https://www.gstatic.com/aitestkitchen/voices/samples/Sulafat.wav");
    expect(VOICES.every((v) => voicePreviewUrl(v.id)?.endsWith(`/${v.id}.wav`))).toBe(true);
    expect(voicePreviewUrl("sulafat")).toBeNull();
    expect(voicePreviewUrl("../../evil")).toBeNull();
    expect(voicePreviewUrl("Sulafat.wav?x=1")).toBeNull();
    expect(voicePreviewKey("Sulafat")).toBe("preset:Sulafat");
  });

  it("accepts a RIFF/WAVE file and refuses an HTML page or a WebP image", () => {
    const bytes = (t: string) => new TextEncoder().encode(t);
    expect(isWav(bytes("RIFF\x24\x10\x00\x00WAVEfmt "))).toBe(true);
    expect(isWav(bytes("<!DOCTYPE html><html>"))).toBe(false);
    expect(isWav(bytes("RIFF\x24\x10\x00\x00WEBPVP8 "))).toBe(false);
    expect(isWav(bytes("RIFF"))).toBe(false);
  });

  it("fetches through a running forwarder first, then a proxied profile, then a profile without proxy", () => {
    const order = voicePreviewRoute([
      { id: "direct", hasProxy: false, forwarderUp: false },
      { id: "proxied", hasProxy: true, forwarderUp: false },
      { id: "open", hasProxy: true, forwarderUp: true },
    ]).map((p) => p.id);
    expect(order).toEqual(["open", "proxied", "direct"]);
    expect(voicePreviewRoute([])).toEqual([]);
  });
});
