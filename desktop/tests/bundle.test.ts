// The app ships one esbuild bundle; some libraries only work if that bundle keeps class names.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { MAIN_BUNDLE_OPTIONS } from "../scripts/bundle-options.mjs";

describe("bundled main-process code", () => {
  it("still reports a wrong upstream proxy password as 407, not a bare 500", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-bundle-"));
    const outfile = path.join(dir, "check.cjs");
    try {
      await build({ ...MAIN_BUNDLE_OPTIONS, legalComments: "none", entryPoints: [path.join(__dirname, "fixtures/bundle-wrong-password.ts")], outfile });
      const out = JSON.parse(execFileSync(process.execPath, [outfile], { encoding: "utf8", timeout: 20_000 })) as { ok: boolean; error: string | null };
      expect(out.ok).toBe(false);
      expect(out.error).toContain("407");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
