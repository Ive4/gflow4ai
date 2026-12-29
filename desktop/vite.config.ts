import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const nm = (p: string) => path.join(here, "node_modules", p);

/** Renderer build. Shared screens come from ../src/studio; their bare imports resolve to this package's node_modules. */
export default defineConfig({
  root: path.join(here, "src/renderer"),
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom", "lucide-react"],
    alias: [
      { find: /^react$/, replacement: nm("react") },
      { find: /^react\/(.*)$/, replacement: `${nm("react")}/$1` },
      { find: /^react-dom$/, replacement: nm("react-dom") },
      { find: /^react-dom\/(.*)$/, replacement: `${nm("react-dom")}/$1` },
      { find: /^lucide-react$/, replacement: nm("lucide-react") },
    ],
  },
  server: { fs: { allow: [path.join(here, ".."), here] } },
  build: {
    outDir: path.join(here, "out/renderer"),
    emptyOutDir: true,
    target: "chrome140",
    assetsInlineLimit: 0,
    sourcemap: false,
    reportCompressedSize: false,
  },
});
