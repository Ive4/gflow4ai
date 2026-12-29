// Bundled by tests/bundle.test.ts with the app's esbuild options: a wrong upstream password must still be
// reported as such once the code is bundled.
import { Server } from "proxy-chain";
import { checkThroughForwarder } from "../../src/main/proxy/check";
import { startForwarder } from "../../src/main/proxy/forwarder";

void (async () => {
  const up = new Server({
    port: 0,
    host: "127.0.0.1",
    verbose: false,
    prepareRequestFunction: ({ username, password }) => (username === "u" && password === "right" ? {} : { requestAuthentication: true, failMsg: "bad" }),
  });
  await up.listen();
  const fwd = await startForwarder({ scheme: "http", host: "127.0.0.1", port: up.port, username: "u", password: "wrong" });
  const r = await checkThroughForwarder(fwd.port, { timeoutMs: 5000 });
  process.stdout.write(JSON.stringify({ ok: r.ok, error: r.ok ? null : r.error }));
  await fwd.close();
  await up.close(true);
  process.exit(0);
})();
