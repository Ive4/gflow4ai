// Builds the desktop app into out/: main.cjs + preload.cjs (esbuild) and renderer/ (vite).
import { build as esbuild } from "esbuild";
import { MAIN_BUNDLE_OPTIONS } from "./bundle-options.mjs";
import { build as vite } from "vite";
import { copyLogoEngine } from "./logo-engine.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const common = { ...MAIN_BUNDLE_OPTIONS, define: { "process.env.FLOW_STUDIO_VERSION": JSON.stringify(pkg.version) } };

await esbuild({ ...common, entryPoints: [path.join(root, "src/main/index.ts")], outfile: path.join(out, "main.cjs") });
await esbuild({ ...common, entryPoints: [path.join(root, "src/preload/index.ts")], outfile: path.join(out, "preload.cjs") });
const stdioOut = path.join(out, "mcp-stdio.mjs");
await esbuild({
  entryPoints: [path.join(root, "src/main/api/stdioCli.ts")],
  outfile: stdioOut,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  banner: { js: "#!/usr/bin/env node" },
});
if (process.platform !== "win32") fs.chmodSync(stdioOut, 0o755);
await vite({ configFile: path.join(root, "vite.config.ts"), logLevel: "warn" });

// Minimal runtime package.json: everything is bundled, so no node_modules ship with the app.
fs.writeFileSync(
  path.join(out, "package.json"),
  JSON.stringify({ name: "flow-studio", productName: "Flow Studio", version: pkg.version, description: pkg.description, author: pkg.author, main: "main.cjs", private: true }, null, 2),
);
copyLogoEngine(root, out);
await esbuild({ entryPoints: [path.join(root, "scripts/logo-image-entry.mjs")], outfile: path.join(out, "logo-engine/logo-image.js"), bundle: true, platform: "browser", format: "esm" });
for (const f of ["icon.png", "icon.ico"]) {
  const src = path.join(root, "assets", f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, f));
}
console.log(`built ${pkg.version} → ${path.relative(process.cwd(), out)}`);
