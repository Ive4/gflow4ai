// Packages out/ into a portable Windows x64 folder + ZIP under release/ (no installer; unzip and run FlowStudio.exe).
import { packager } from "@electron/packager";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const electronVersion = pkg.devDependencies.electron.replace(/^[^\d]*/, "");
const release = path.join(root, "release");
fs.mkdirSync(release, { recursive: true });

const [appDir] = await packager({
  dir: path.join(root, "out"),
  name: "FlowStudio",
  executableName: "FlowStudio",
  platform: "win32",
  arch: "x64",
  electronVersion,
  appVersion: pkg.version,
  out: release,
  overwrite: true,
  asar: true,
  prune: false,
  icon: path.join(root, "assets", "icon.ico"),
  win32metadata: { CompanyName: "Andrew Babo", FileDescription: "GFlow4AI for AI Agents", ProductName: "GFlow4AI", InternalName: "FlowStudio", OriginalFilename: "FlowStudio.exe" },
  appCopyright: "Flow Studio contributors",
});

// Standalone MCP stdio bridge sits next to FlowStudio.exe (outside app.asar so system node can run it).
fs.copyFileSync(path.join(root, "out/mcp-stdio.mjs"), path.join(appDir, "mcp-stdio.mjs"));

// Third-party notices travel with the binary.
const notices = path.join(appDir, "THIRD_PARTY_NOTICES.txt");
const parts = [
  "Flow Studio bundles the following third-party software:\n",
  "- Electron (MIT) — see LICENSE and LICENSES.chromium.html in this folder.",
  "- React, react-dom (MIT), lucide-react (ISC), proxy-chain (Apache-2.0), zod (MIT) — bundled into resources/app.asar.",
  "- Google Sans Flex font (SIL Open Font License 1.1):\n",
  fs.readFileSync(path.join(root, "src/renderer/fonts/OFL.txt"), "utf8"),
  "- Manrope font (SIL Open Font License 1.1):\n",
  fs.readFileSync(path.join(root, "src/renderer/fonts/manrope-OFL.txt"), "utf8"),
  "\n- Logo removal engine (\"去除 Gemini 水印\", resources/app.asar/logo-engine): @pilio/gemini-watermark-remover 1.0.48",
  "  by GargantuaX/Jad, a port of Gemini Watermark Tool by AllenK (Kwyshell), FDnCNN models from allenk/GeminiWatermarkTool (MIT):\n",
  fs.readFileSync(path.join(root, "out/logo-engine/LICENSE"), "utf8"),
  "\n- mediabunny (MPL-2.0), bundled unmodified inside logo-engine/video-app.js. Source code: https://github.com/Vanilagy/mediabunny",
  "- mediabunny 1.66.8 (MPL-2.0), bundled unmodified in main.cjs for lossless MP4 packet remux; source: https://github.com/Vanilagy/mediabunny/tree/v1.66.8",
  fs.readFileSync(path.join(root, "node_modules/mediabunny/LICENSE"), "utf8"),
  "  and the npm package @pilio/gemini-watermark-remover@1.0.48. License text: https://mozilla.org/MPL/2.0/",
  "\n- ONNX Runtime Web (MIT), logo-engine/onnxruntime:\n",
  fs.readFileSync(path.join(root, "out/logo-engine/onnxruntime/LICENSE"), "utf8"),
  "  Its own third-party notices: resources/app.asar/logo-engine/onnxruntime/ThirdPartyNotices.txt",
];
fs.writeFileSync(notices, parts.join("\n"));

const zipName = `FlowStudio-${pkg.version}-win-x64.zip`;
const zipPath = path.join(release, zipName);
fs.rmSync(zipPath, { force: true });
execFileSync("zip", ["-qr9", zipPath, path.basename(appDir)], { cwd: release });
console.log(`packaged ${appDir}\nzip ${zipPath} (${(fs.statSync(zipPath).size / 1048576).toFixed(1)} MB)`);
