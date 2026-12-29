// GET over the public Internet for the tunnel's own checks (AC-RMT-04). A brand-new quick-tunnel name can be probed
// a moment before its DNS record exists; the system resolver (and the machine's ISP resolver) then caches NXDOMAIN
// for a minute or more, and the app would wait on a stale "not found" while the tunnel is already reachable.
// So the name is resolved directly with Cloudflare's public resolvers (falling back to the system), and for
// *.trycloudflare.com an unknown name may connect through the zone's own anycast address with the exact SNI/Host,
// which Cloudflare routes by name. TLS is always verified against the requested hostname.
import dns from "node:dns";
import https from "node:https";
import type { LookupFunction } from "node:net";

const RESOLVERS = ["1.1.1.1", "1.0.0.1", "2606:4700:4700::1111"];
const QUICK_ZONE = "trycloudflare.com";

type Lookup = (host: string) => Promise<{ address: string; family: 4 | 6 }>;

async function resolveDirect(host: string): Promise<{ address: string; family: 4 | 6 } | null> {
  const r = new dns.promises.Resolver({ timeout: 2500, tries: 2 });
  try {
    r.setServers([...RESOLVERS, ...dns.getServers().filter((s) => !RESOLVERS.includes(s))]);
  } catch {
    /* keep defaults */
  }
  const v4 = await r.resolve4(host).catch(() => [] as string[]);
  if (v4[0]) return { address: v4[0], family: 4 };
  const v6 = await r.resolve6(host).catch(() => [] as string[]);
  if (v6[0]) return { address: v6[0], family: 6 };
  return null;
}

/** Direct resolvers → (quick-tunnel names only) the zone's anycast address → system resolver. */
export const publicLookup: Lookup = async (host) => {
  const direct = await resolveDirect(host);
  if (direct) return direct;
  if (host.endsWith(`.${QUICK_ZONE}`)) {
    const zone = await resolveDirect(QUICK_ZONE);
    if (zone) return zone;
  }
  const sys = await dns.promises.lookup(host);
  return { address: sys.address, family: sys.family === 6 ? 6 : 4 };
};

export interface PublicFetchInit {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Overrides name resolution (tests). */
  lookup?: Lookup;
  /** Extra trusted CA (tests with a local certificate); production uses the system's roots. */
  ca?: string;
}

/** HTTPS GET with fetch's shape (Response), redirects not followed. */
export function publicFetch(input: string | URL, init: PublicFetchInit = {}): Promise<Response> {
  const url = new URL(String(input));
  if (url.protocol !== "https:") return Promise.reject(new Error("publicFetch: https only"));
  const resolve = init.lookup ?? publicLookup;
  const lookup: LookupFunction = (hostname, options, cb) => {
    resolve(hostname).then(
      (a) => {
        if ((options as { all?: boolean }).all) (cb as unknown as (e: null, all: { address: string; family: number }[]) => void)(null, [a]);
        else cb(null, a.address, a.family);
      },
      (e: NodeJS.ErrnoException) => cb(e, "", 4),
    );
  };
  return new Promise((ok, fail) => {
    const req = https.request(
      { protocol: "https:", hostname: url.hostname, port: url.port || 443, path: url.pathname + url.search, method: "GET", servername: url.hostname, headers: { ...init.headers }, lookup, signal: init.signal, agent: false, ...(init.ca ? { ca: init.ca } : {}) },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > 4 * 1024 * 1024) req.destroy(new Error("publicFetch: response too large"));
          else chunks.push(c);
        });
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          const headers = new Headers();
          for (const [k, v] of Object.entries(res.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
          const nullBody = status === 204 || status === 205 || status === 304;
          try {
            ok(new Response(nullBody ? null : Buffer.concat(chunks), { status: status >= 200 && status <= 599 ? status : 502, headers }));
          } catch (e) {
            fail(e);
          }
        });
        res.on("error", fail);
      },
    );
    req.on("error", fail);
    req.end();
  });
}
