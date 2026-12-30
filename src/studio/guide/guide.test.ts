import { describe, expect, it } from "vitest";
import { CHAPTERS, GLOSSARY, guideArticle, guideArticles, searchGuide } from "./index";
import { SHOT_CATALOG, SHOT_IDS } from "./shots";

describe("user guide", () => {
  const all = guideArticles();
  it("every chapter has at least one article", () => {
    for (const c of CHAPTERS) expect(all.some((a) => a.chapter === c.id)).toBe(true);
  });
  it("slugs are unique", () => {
    expect(new Set(all.map((a) => a.slug)).size).toBe(all.length);
  });
  it("summaries are at most 200 characters in both languages", () => {
    for (const a of all) {
      expect(a.summary.en.length).toBeLessThanOrEqual(200);
      expect(a.summary.zh.length).toBeLessThanOrEqual(200);
    }
  });
  it("related guides and /docs links point to existing articles", () => {
    for (const a of all) {
      for (const r of a.related) expect(guideArticle(r), `${a.slug} -> ${r}`).toBeDefined();
      for (const m of JSON.stringify(a).matchAll(/\(\/docs\/([a-z0-9-]+)/g)) expect(guideArticle(m[1]!), `${a.slug} -> ${m[1]}`).toBeDefined();
    }
  });
  it("every step screenshot is a catalogued shot, never the same picture on two steps in a row", () => {
    for (const a of all)
      a.steps.forEach((st, i) => {
        if (st.shot) expect(SHOT_IDS, `${a.slug} step ${i + 1}`).toContain(st.shot);
        if (i > 0 && st.shot) expect(st.shot, `${a.slug} step ${i + 1}`).not.toBe(a.steps[i - 1]!.shot);
      });
    expect(new Set(SHOT_IDS).size).toBe(SHOT_CATALOG.length);
  });
  it("English text never shows Vietnamese or Chinese outside `code`, and Chinese text never shows Vietnamese outside `code`", () => {
    const VI = /[ăâđêôơưạảãáàấầẩẫậắằẳẵặẹẻẽéèếềểễệịỉĩíìọỏõóòốồổỗộớờởỡợụủũúùứừửữựỵỷỹýỳ]/i;
    const ZH = /[\u4e00-\u9fff]/;
    const english: string[] = [];
    const chinese: string[] = [];
    const visit = (v: unknown, at: string) => {
      if (!v || typeof v !== "object") return;
      const o = v as Record<string, unknown>;
      if (typeof o["en"] === "string" && typeof o["zh"] === "string") {
        english.push(`${at}: ${o["en"]}`);
        chinese.push(`${at}: ${o["zh"]}`);
      } else {
        for (const [k, x] of Object.entries(o)) visit(x, `${at}.${k}`);
      }
    };
    for (const a of all) visit(a, a.slug);
    visit(CHAPTERS, "chapters");
    visit(SHOT_CATALOG, "shots");
    visit(GLOSSARY, "glossary");
    for (const line of english) {
      const stripped = line.replace(/`[^`]*`/g, "");
      expect(stripped, line.slice(0, 80)).not.toMatch(VI);
      expect(stripped, line.slice(0, 80)).not.toMatch(ZH);
    }
    for (const line of chinese) {
      const stripped = line.replace(/`[^`]*`/g, "");
      expect(stripped, line.slice(0, 80)).not.toMatch(VI);
    }
  });
  it("every article shows at least one real screenshot on the website", () => {
    for (const a of all) expect(a.steps.some((st) => st.shot), a.slug).toBe(true);
  });
  it("articles carry an ISO update date, 1–9 un-numbered steps and copy-ready code", () => {
    for (const a of all) {
      expect(a.updated, a.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.steps.length, a.slug).toBeGreaterThan(0);
      expect(a.steps.length, a.slug).toBeLessThanOrEqual(9);
      for (const st of a.steps) {
        expect(st.title.en, a.slug).not.toMatch(/^\d+[.)]/);
        expect(st.title.zh, a.slug).not.toMatch(/^\d+[.)]/);
        if (st.code) expect(st.code.text.trim().length, a.slug).toBeGreaterThan(0);
        if (st.code) expect(st.code.text, `${a.slug}: escaped character in a copy-ready snippet`).not.toMatch(/\\u[0-9a-f]{4}/i);
      }
    }
  });
  it("searchGuide supports both English and Chinese queries", () => {
    expect(searchGuide("proxy", "en").some((a) => a.slug === "proxy-setup")).toBe(true);
    expect(searchGuide("代理", "zh").some((a) => a.slug === "proxy-setup")).toBe(true);
    expect(searchGuide("Google配置文件", "zh").length).toBeGreaterThan(0);
    expect(searchGuide("proxy", "zh").some((a) => a.slug === "proxy-setup")).toBe(true);
  });
});
