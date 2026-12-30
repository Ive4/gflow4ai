// Packages out/ into a macOS .app bundle + ZIP (and optional --dmg) under release/.
// Usage: node scripts/package-mac.mjs [--arch=arm64|x64|universal] [--dmg]
import { packager } from "@electron/packager";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VALID_ARCHES = new Set(["arm64", "x64", "universal"]);

function parseArgs(argv) {
  let arch = process.arch === "arm64" ? "arm64" : "x64";
  let dmg = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dmg") {
      dmg = true;
    } else if (a.startsWith("--arch=")) {
      arch = a.slice("--arch=".length);
    } else if (a === "--arch" && i + 1 < argv.length) {
      arch = argv[++i];
    } else if (a === "-h" || a === "--help") {
      console.log("Usage: node scripts/package-mac.mjs [--arch=arm64|x64|universal] [--dmg]");
      process.exit(0);
    } else {
      console.error(`Unknown argument: ${a}`);
      process.exit(2);
    }
  }
  if (!VALID_ARCHES.has(arch)) {
    console.error(`Invalid --arch "${arch}". Expected one of: arm64, x64, universal.`);
    process.exit(2);
  }
  return { arch, dmg };
}

/**
 * Generates a temporary .icns from assets/icon.png using macOS built-in sips + iconutil.
 * Returns { icon, cleanup } — falls back to null gracefully on non-macOS or if tools fail.
 */
function prepareIcns(root) {
  const staticIcns = path.join(root, "assets", "icon.icns");
  if (fs.existsSync(staticIcns)) return { icon: staticIcns, cleanup: () => {} };
  const png = path.join(root, "assets", "icon.png");
  if (process.platform !== "darwin" || !fs.existsSync(png)) return { icon: null, cleanup: () => {} };

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fs-mac-icon-"));
  const cleanup = () => fs.rmSync(tmp, { recursive: true, force: true });
  try {
    const iconset = path.join(tmp, "FlowStudio.iconset");
    fs.mkdirSync(iconset);
    const sizes = [
      ["icon_16x16.png", 16],
      ["icon_16x16@2x.png", 32],
      ["icon_32x32.png", 32],
      ["icon_32x32@2x.png", 64],
      ["icon_128x128.png", 128],
      ["icon_128x128@2x.png", 256],
      ["icon_256x256.png", 256],
      ["icon_256x256@2x.png", 512],
      ["icon_512x512.png", 512],
      ["icon_512x512@2x.png", 1024],
    ];
    for (const [name, px] of sizes) {
      execFileSync("sips", ["-z", String(px), String(px), png, "--out", path.join(iconset, name)], { stdio: "ignore" });
    }
    const icns = path.join(tmp, "FlowStudio.icns");
    execFileSync("iconutil", ["-c", "icns", iconset, "-o", icns], { stdio: "ignore" });
    return { icon: icns, cleanup };
  } catch (err) {
    console.warn(`warning: could not generate .icns via sips/iconutil (${err instanceof Error ? err.message : String(err)}); packaging without custom .icns`);
    cleanup();
    return { icon: null, cleanup: () => {} };
  }
}

function readOptional(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "(license file unavailable at package time)";
  }
}

function buildNotices(root) {
  return [
    "Flow Studio bundles the following third-party software:\n",
    "- Electron (MIT) — see LICENSE and LICENSES.chromium.html in this folder.",
    "- React, react-dom (MIT), lucide-react (ISC), proxy-chain (Apache-2.0), zod (MIT) — bundled into Contents/Resources/app.asar.",
    "- Google Sans Flex font (SIL Open Font License 1.1):\n",
    readOptional(path.join(root, "src/renderer/fonts/OFL.txt")),
    "- Manrope font (SIL Open Font License 1.1):\n",
    readOptional(path.join(root, "src/renderer/fonts/manrope-OFL.txt")),
    "\n- Logo removal engine (\"去除 Gemini 水印\", Contents/Resources/app.asar/logo-engine): @pilio/gemini-watermark-remover 1.0.48",
    "  by GargantuaX/Jad, a port of Gemini Watermark Tool by AllenK (Kwyshell), FDnCNN models from allenk/GeminiWatermarkTool (MIT):\n",
    readOptional(path.join(root, "out/logo-engine/LICENSE")),
    "\n- mediabunny (MPL-2.0), bundled unmodified inside logo-engine/video-app.js. Source code: https://github.com/Vanilagy/mediabunny",
    "- mediabunny 1.66.8 (MPL-2.0), bundled unmodified in main.cjs for lossless MP4 packet remux; source: https://github.com/Vanilagy/mediabunny/tree/v1.66.8",
    readOptional(path.join(root, "node_modules/mediabunny/LICENSE")),
    "  and the npm package @pilio/gemini-watermark-remover@1.0.48. License text: https://mozilla.org/MPL/2.0/",
    "\n- ONNX Runtime Web (MIT), logo-engine/onnxruntime:\n",
    readOptional(path.join(root, "out/logo-engine/onnxruntime/LICENSE")),
    "  Its own third-party notices: Contents/Resources/app.asar/logo-engine/onnxruntime/ThirdPartyNotices.txt",
  ].join("\n");
}

function buildDmg(appBundle, dmgPath) {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), "fs-mac-dmg-"));
  try {
    execFileSync("ditto", [appBundle, path.join(staging, path.basename(appBundle))]);
    fs.symlinkSync("/Applications", path.join(staging, "Applications"));
    fs.rmSync(dmgPath, { force: true });
    execFileSync("hdiutil", ["create", "-volname", "Flow Studio", "-srcfolder", staging, "-ov", "-format", "UDZO", dmgPath], { stdio: "inherit" });
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

const { arch, dmg } = parseArgs(process.argv.slice(2));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const electronVersion = pkg.devDependencies.electron.replace(/^[^\d]*/, "");
const release = path.join(root, "release");
fs.mkdirSync(release, { recursive: true });

const { icon, cleanup: cleanupIcon } = prepareIcns(root);
try {
  const [appDir] = await packager({
    dir: path.join(root, "out"),
    name: "FlowStudio",
    executableName: "FlowStudio",
    platform: "darwin",
    arch,
    electronVersion,
    appVersion: pkg.version,
    appBundleId: "com.andrewbabo.gflow4ai",
    appCategoryType: "public.app-category.graphics-design",
    out: release,
    overwrite: true,
    asar: true,
    prune: false,
    ...(icon ? { icon } : {}),
    appCopyright: "Flow Studio contributors",
  });

  const appBundle = path.join(appDir, "FlowStudio.app");
  const resourcesDir = path.join(appBundle, "Contents", "Resources");
  if (!fs.existsSync(appBundle)) throw new Error(`Expected macOS app bundle at ${appBundle}`);

  // Standalone MCP stdio bridge lives outside app.asar (matches process.resourcesPath in index.ts).
  const stdioDest = path.join(resourcesDir, "mcp-stdio.mjs");
  fs.copyFileSync(path.join(root, "out/mcp-stdio.mjs"), stdioDest);
  fs.chmodSync(stdioDest, 0o755);

  // Third-party notices travel inside the .app Resources and alongside it in the release folder.
  const noticesText = buildNotices(root);
  fs.writeFileSync(path.join(resourcesDir, "THIRD_PARTY_NOTICES.txt"), noticesText);
  fs.writeFileSync(path.join(appDir, "THIRD_PARTY_NOTICES.txt"), noticesText);

  const zipName = `FlowStudio-${pkg.version}-mac-${arch}.zip`;
  const zipPath = path.join(release, zipName);
  fs.rmSync(zipPath, { force: true });
  if (process.platform === "darwin") {
    execFileSync("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", "FlowStudio.app", zipPath], { cwd: appDir });
  } else {
    execFileSync("zip", ["-qry9", zipPath, "FlowStudio.app"], { cwd: appDir });
  }

  let dmgPath = null;
  if (dmg) {
    if (process.platform !== "darwin") {
      console.warn("warning: --dmg requires macOS (hdiutil); skipping DMG creation on non-darwin host");
    } else {
      dmgPath = path.join(release, `FlowStudio-${pkg.version}-mac-${arch}.dmg`);
      buildDmg(appBundle, dmgPath);
    }
  }

  console.log(`packaged ${appBundle}`);
  console.log(`mcp-stdio ${stdioDest}`);
  console.log(`zip ${zipPath} (${(fs.statSync(zipPath).size / 1048576).toFixed(1)} MB)`);
  if (dmgPath) console.log(`dmg ${dmgPath} (${(fs.statSync(dmgPath).size / 1048576).toFixed(1)} MB)`);
  console.log("\nUnsigned macOS build — if Gatekeeper blocks first launch, run:\n  xattr -cr FlowStudio.app");
} finally {
  cleanupIcon();
}
