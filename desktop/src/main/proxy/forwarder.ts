/**
 * Per-profile loopback forwarder: Chrome talks plain HTTP-proxy to 127.0.0.1:<port>; the forwarder
 * adds the upstream credentials and relays to the real proxy (http, https or socks5).
 *
 * Fail-closed by construction: every request is sent to the upstream; if the upstream is down or
 * rejects us the request fails with a 5xx — there is no code path that connects directly.
 * The password never leaves the main process (Chrome has no credentials to leak or prompt for).
 */
import { Server } from "proxy-chain";
import { hostPort, type ParsedProxy } from "../../../../src/studio/domain/proxy";

export interface Forwarder {
  readonly port: number;
  /** "127.0.0.1:<port>" — the only value Chrome ever receives. */
  readonly address: string;
  /** Requests that reached the upstream vs. failed since start (health hint for the UI). */
  stats(): { ok: number; failed: number; lastError: string | null };
  close(): Promise<void>;
}

/**
 * SOCKS5 is always sent as `socks5h`: the proxy resolves host names. With plain `socks5` the SOCKS
 * agent looks names up on this machine for http:// pages — a DNS leak to the user's own resolver.
 */
export function upstreamUrl(p: ParsedProxy): string {
  const scheme = p.scheme === "socks5" ? "socks5h" : p.scheme;
  const cred = p.username ? `${encodeURIComponent(p.username)}${p.password ? `:${encodeURIComponent(p.password)}` : ""}@` : "";
  return `${scheme}://${cred}${hostPort(p)}`;
}

export async function startForwarder(upstream: ParsedProxy): Promise<Forwarder> {
  const url = upstreamUrl(upstream);
  // Validate once up front so a bad value fails here instead of on every request.
  new URL(url);
  const counters = { ok: 0, failed: 0, lastError: null as string | null };

  const server = new Server({
    port: 0,
    host: "127.0.0.1",
    verbose: false,
    prepareRequestFunction: () => {
      counters.ok++;
      return { upstreamProxyUrl: url, requestAuthentication: false };
    },
  });
  server.on("requestFailed", ({ error }: { error: Error }) => {
    counters.failed++;
    counters.lastError = error?.message ?? "request failed";
  });
  server.on("tunnelConnectFailed", () => {
    counters.failed++;
  });

  await server.listen();
  const port = server.port;
  if (!port) {
    await server.close(true);
    throw new Error("forwarder did not bind a port");
  }
  return {
    port,
    address: `127.0.0.1:${port}`,
    stats: () => ({ ...counters }),
    close: () => server.close(true),
  };
}
