import { describe, expect, it } from "vitest";
import { BULK_MAX, planBulkProfiles } from "./bulk";

describe("planBulkProfiles", () => {
  it("creates one profile per valid proxy line, numbering names after existing ones", () => {
    const plan = planBulkProfiles({
      prefix: "Tài khoản",
      existingNames: ["Tài khoản 1", "tài khoản 2"],
      usedAvatars: [],
      proxies: "# danh sách\n1.2.3.4:8000:u1:p1\n\nsocks5://u2:p2@5.6.7.8:1080\n",
    });
    expect(plan.rows.map((r) => r.name)).toEqual(["Tài khoản 3", "Tài khoản 4"]);
    expect(plan.rows.map((r) => r.line)).toEqual([2, 4]);
    expect(plan.valid).toBe(2);
    expect(plan.invalid).toBe(0);
  });

  it("never shows passwords in the preview", () => {
    const plan = planBulkProfiles({ prefix: "A", existingNames: [], usedAvatars: [], proxies: "1.2.3.4:8000:user:SuperSecret\nuser:SuperSecret@5.6.7.8:80" });
    expect(JSON.stringify(plan.rows.map((r) => r.display))).not.toContain("SuperSecret");
  });

  it("masks passwords even on lines it cannot parse", () => {
    const plan = planBulkProfiles({ prefix: "A", existingNames: [], usedAvatars: [], proxies: "1.2.3.4:notaport:user:Leaky1\nftp://user:Leaky2@h:1" });
    expect(plan.invalid).toBe(2);
    expect(JSON.stringify(plan.rows)).not.toMatch(/Leaky1|Leaky2/);
  });

  it("flags invalid and duplicate lines without consuming a name", () => {
    const plan = planBulkProfiles({ prefix: "Kênh", existingNames: [], usedAvatars: [], proxies: "1.2.3.4:8000\nnot a proxy\n1.2.3.4:8000\n9.9.9.9:99" });
    expect(plan.rows.map((r) => [r.name, !!r.error])).toEqual([
      ["Kênh 1", false],
      ["", true],
      ["", true],
      ["Kênh 2", false],
    ]);
    expect(plan.invalid).toBe(2);
  });

  it("supports N profiles without proxy and caps a batch at BULK_MAX", () => {
    const plan = planBulkProfiles({ prefix: "", existingNames: [], usedAvatars: [], count: BULK_MAX + 5 });
    expect(plan.rows).toHaveLength(BULK_MAX);
    expect(plan.truncated).toBe(5);
    expect(plan.rows[0]).toMatchObject({ name: "Tài khoản 1", raw: null });
  });

  it("spreads avatars, preferring the least used ones", () => {
    const plan = planBulkProfiles({ prefix: "A", existingNames: [], usedAvatars: [0, 0, 1], count: 3 });
    expect(plan.rows.map((r) => r.avatar)).toEqual([2, 3, 4]);
  });
});
