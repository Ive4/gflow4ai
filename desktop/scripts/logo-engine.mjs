// "Xoá logo Gemini": copies the pinned engine files of @pilio/gemini-watermark-remover into out/logo-engine,
// refusing any file whose SHA-256 differs from the version reviewed and tested (1.0.48).
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const LOGO_ENGINE_PACKAGE = "@pilio/gemini-watermark-remover";
export const LOGO_ENGINE_VERSION = "1.0.48";

/** Package-relative source → SHA-256. Destination drops the leading "dist/". */
export const LOGO_ENGINE_FILES = {
  "dist/video-preview.html": "53e9b2642dbaff8bf36107241166f45b9a98a9ce691bc1e081ee33cf1f58f23e",
  "dist/video-app.js": "47fa9a487b1f6eff366aa6a2a68c0c80977ad2192ca6224ce4256020183e94b2",
  "dist/models/allenk-fdncnn/onnx-manifest.json": "bb626c7cec97a940d26009982dd34f22e46d7d6474610165e5e5b55c6e4bddce",
  "dist/models/allenk-fdncnn/model_core_fp32_86x74.onnx": "9e8f6d97f8a86f0881383e94346bbc991f9efbd926eb24cc5f6312e524defb31",
  "dist/models/allenk-fdncnn/model_core_fp32_104.onnx": "cdbea952c0cf864ca9937c25ce6be0553209d9810fb7438201b9fb6109de59b0",
  "dist/models/allenk-fdncnn/model_core_fp32_200.onnx": "623fba9971cd15b847055c16f45c27c34b23c79e07fd5b6fc382f344bbe8dae5",
  "dist/onnxruntime/ort-wasm-simd-threaded.js": "2de262ca1fe2d6e0ef9236bf77632fa01de232ce7b6a33071c37637ee53f4669",
  "dist/onnxruntime/ort-wasm-simd-threaded.wasm": "040d52ce5066707a10d45cb9500c35e70a9c2fb33c4fb63428da9ae45b956b97",
  "dist/onnxruntime/ort-wasm-simd-threaded.asyncify.mjs": "8c66e9204e20b27147694b86d303764e085838218d6ecb45004b87f2b8b5d474",
  "dist/onnxruntime/ort-wasm-simd-threaded.asyncify.wasm": "66fe6d69b8835a9af0cde19533bafb09c71418bccf7c095d8c3c78f5800b01e8",
  "dist/onnxruntime/LICENSE": "c250d6278f0b47a6439fb7592b08b58a55eb9f535aa49a1db63211c3f982b674",
  "dist/onnxruntime/ThirdPartyNotices.txt": "fb0af774b4d7cffc5b9d046f2aaeade2f37df2f80abf8033c95dfffcc77a8866",
  LICENSE: "35577e2f727f0dae6949cdfbdf12c3c7b353dae39c0753c217959ae658c3e54c",
};

export function copyLogoEngine(root, outDir) {
  const pkgDir = path.join(root, "node_modules", ...LOGO_ENGINE_PACKAGE.split("/"));
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"));
  if (pkg.version !== LOGO_ENGINE_VERSION) throw new Error(`logo engine ${pkg.version} is not the reviewed ${LOGO_ENGINE_VERSION}`);
  const dest = path.join(outDir, "logo-engine");
  fs.rmSync(dest, { recursive: true, force: true });
  for (const [rel, sha] of Object.entries(LOGO_ENGINE_FILES)) {
    const data = fs.readFileSync(path.join(pkgDir, rel));
    const got = createHash("sha256").update(data).digest("hex");
    if (got !== sha) throw new Error(`logo engine file changed: ${rel}`);
    const to = path.join(dest, rel.replace(/^dist\//, ""));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, data);
  }
  return dest;
}
