// esbuild options for the main/preload bundles, shared with tests/bundle.test.ts so the shipped code is what's tested.
export const MAIN_BUNDLE_OPTIONS = {
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node22",
  external: ["electron"],
  sourcemap: false,
  legalComments: "linked",
  logLevel: "warning",
  // Libraries compare class names at runtime (proxy-chain: error.name === "RequestError"); renaming them in the
  // bundle turned every proxy error, wrong password included, into a bare "500".
  keepNames: true,
};
