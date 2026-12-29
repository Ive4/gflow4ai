import { describe, expect, it } from "vitest";
import { bindingState, characterHash, isWav, parseMentions, promptSegments, searchVoices, textMatches, validateCharacter, voicePreviewKey, voicePreviewRoute, voicePreviewUrl, VOICES, type CharacterDraft } from "./character";

const T1 = "a".repeat(32);
const T2 = "b".repeat(32);
const draft = (over: Partial<CharacterDraft> = {}): CharacterDraft => ({ name: "Bà Tư", personality: "Hiền, hay cười", portrait: T1, body: null, voice: { kind: "preset", preset: "Sulafat" }, ...over });

describe("AC-CHR-01: saving a character", () => {
  const others = [{ id: "c1", name: "Bà Tư", deletedAt: null }];
  it("empty name / 41 chars / duplicate 'bà tư' / no portrait are refused on the right field", () => {
    expect(validateCharacter(draft({ name: "  " }), [])).toEqual({ ok: false, errors: { name: "Nhập tên nhân vật" } });
    expect(validateCharacter(draft({ name: "x".repeat(41) }), [])).toEqual({ ok: false, errors: { name: "Tên tối đa 40 ký tự" } });
    expect(validateCharacter(draft({ name: "bà tư" }), others)).toEqual({ ok: false, errors: { name: "Đã có nhân vật “bà tư”" } });
    expect(validateCharacter(draft({ portrait: null }), [])).toEqual({ ok: false, errors: { portrait: "Chọn ảnh chân dung" } });
  });
  it("40 chars is fine; the same character may keep its name; deleted names are free again", () => {
    expect(validateCharacter(draft({ name: "x".repeat(40) }), []).ok).toBe(true);
    expect(validateCharacter(draft(), others, "c1").ok).toBe(true);
    expect(validateCharacter(draft(), [{ id: "c1", name: "Bà Tư", deletedAt: 5 }]).ok).toBe(true);
  });
  it("personality up to 500 characters", () => {
    expect(validateCharacter(draft({ personality: "a".repeat(501) }), [])).toEqual({ ok: false, errors: { personality: "Tính cách tối đa 500 ký tự" } });
  });
});

describe("AC-VOI-01: the 30 Flow voices", () => {
  it("lists exactly the 30 names of the live picker with Vietnamese descriptions", () => {
    expect(VOICES.map((v) => v.id)).toEqual([
      "Achernar", "Achird", "Algenib", "Algieba", "Alnilam", "Aoede", "Autonoe", "Callirrhoe", "Charon", "Despina",
      "Enceladus", "Erinome", "Fenrir", "Gacrux", "Iapetus", "Kore", "Laomedeia", "Leda", "Orus", "Puck",
      "Pulcherrima", "Rasalgethi", "Sadachbia", "Sadaltager", "Schedar", "Sulafat", "Umbriel", "Vindemiatrix", "Zephyr", "Zubenelgenubi",
    ]);
    expect(VOICES.find((v) => v.id === "Sulafat")).toMatchObject({ en: "Female, warm, mid pitch", vi: "Nữ, ấm áp, trung" });
    expect(VOICES.every((v) => v.vi && !v.vi.includes("undefined"))).toBe(true);
  });
  it("search matches name or description, without accents", () => {
    expect(searchVoices("am ap").map((v) => v.id)).toEqual(["Sulafat"]);
    expect(searchVoices("kore").map((v) => v.id)).toEqual(["Kore"]);
    expect(searchVoices("nữ trầm")).toEqual([]);
    expect(searchVoices("nam tram").map((v) => v.id)).toEqual(["Algenib", "Algieba", "Alnilam", "Charon", "Enceladus", "Iapetus", "Orus", "Sadachbia", "Schedar", "Umbriel", "Zubenelgenubi"]);
    expect(searchVoices("")).toHaveLength(30);
  });
});

describe("AC-VOI-02: custom voice sample line", () => {
  const custom = (sample: string) => validateCharacter(draft({ voice: { kind: "custom", base: "Sulafat", description: "giọng miền Tây", sample } }), []);
  it("0 or 121 characters are refused; 1–120 are fine", () => {
    expect(custom("")).toEqual({ ok: false, errors: { voiceSample: "Nhập câu thoại mẫu" } });
    expect(custom("a".repeat(121))).toEqual({ ok: false, errors: { voiceSample: "Câu thoại mẫu tối đa 120 ký tự" } });
    expect(custom("a").ok).toBe(true);
    expect(custom("a".repeat(120)).ok).toBe(true);
  });
  it("an unknown preset is refused", () => {
    expect(validateCharacter(draft({ voice: { kind: "preset", preset: "Nova" } }), [])).toEqual({ ok: false, errors: { voice: "Chọn một giọng có sẵn" } });
  });
});

describe("builds in Flow follow the character's content", () => {
  it("any change of name/personality/images/voice changes the hash → build is stale", () => {
    const h = characterHash(draft());
    expect(characterHash(draft())).toBe(h);
    for (const over of [{ name: "Bà Năm" }, { personality: "Nghiêm" }, { body: T2 }, { voice: { kind: "preset" as const, preset: "Kore" } }]) expect(characterHash(draft(over))).not.toBe(h);
    expect(bindingState({ state: "ready", contentHash: h }, h)).toBe("ready");
    expect(bindingState({ state: "ready", contentHash: "old" }, h)).toBe("stale");
    expect(bindingState(null, h)).toBe("missing");
    expect(bindingState({ state: "failed", contentHash: h }, h)).toBe("failed");
  });
});

describe("@mentions in the prompt", () => {
  const chars = [
    { id: "c1", name: "Bà Tư" },
    { id: "c2", name: "Bà Tư Hai" },
    { id: "c3", name: "Minh" },
  ];
  it("attaches the character and sends the name without @, longest name first", () => {
    expect(parseMentions("@Bà Tư Hai bưng phở cho @minh.", chars)).toEqual({ text: "Bà Tư Hai bưng phở cho minh.", ids: ["c2", "c3"] });
    expect(parseMentions("@bà tư cười", chars)).toEqual({ text: "bà tư cười", ids: ["c1"] });
  });
  it("leaves e-mails, unknown names and partial words alone", () => {
    expect(parseMentions("mail a@Minh.vn và @Lan, @Minhh", chars)).toEqual({ text: "mail a@Minh.vn và @Lan, @Minhh", ids: [] });
  });
  it("splits the prompt into text and Flow mentions in place (the driver types them in this order)", () => {
    expect(promptSegments("@Bà Tư Hai bưng phở cho @minh.", chars)).toEqual([
      { kind: "character", id: "c2", name: "Bà Tư Hai" },
      { kind: "text", text: " bưng phở cho " },
      { kind: "character", id: "c3", name: "Minh" },
      { kind: "text", text: "." },
    ]);
    expect(promptSegments("mail a@Minh.vn", chars)).toEqual([{ kind: "text", text: "mail a@Minh.vn" }]);
  });
});

describe("AC-LIB-01: searching prompts in Vietnamese", () => {
  const phoBowl = "@Bà Tư bưng tô phở nóng";
  const rainyStreet = "Thuyền giấy trôi trên phố mưa";
  it("a query with accents matches only those accents", () => {
    expect(textMatches(phoBowl, "phở")).toBe(true);
    expect(textMatches(rainyStreet, "phở")).toBe(false);
  });
  it("a query without accents matches any accents", () => {
    expect(textMatches(phoBowl, "pho")).toBe(true);
    expect(textMatches(rainyStreet, "pho")).toBe(true);
    expect(textMatches("Đèn lồng Hội An", "den long")).toBe(true);
  });
  it("is case-insensitive and treats an empty query as no filter", () => {
    expect(textMatches(phoBowl, "BÀ TƯ")).toBe(true);
    expect(textMatches(phoBowl, "  ")).toBe(true);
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
