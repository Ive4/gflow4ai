import { demoText, demoError } from "./demoLocale";
/**
 * Web preview of Settings → API & agent. SAMPLE DATA in memory: nothing listens on any port and the keys
 * cannot call anything (the screen says so). Same rules as the app: key format, names, scopes, caps.
 */
import { StudioError, type ApiAuditView, type ApiKeyView, type ApiView, type NewApiKey, type OAuthGrantView, type RemoteInput, type RemoteView } from "../api";
import { agentGuideMarkdown } from "../domain/agentGuide";
import { API_KEY_PREFIX, API_KEY_SECRET_LEN, API_KEYS_MAX, API_PORT_DEFAULT, checkPort, keyVisiblePrefix, validateKeyDraft, type ApiKeyDraft } from "../domain/apiRules";
import { checkRemotePort, parseTunnelToken, REMOTE_PORT_DEFAULT, validateHostname, type RemoteMode, type RemoteState } from "../domain/remote";

/** SAMPLE address shown by the web preview; no tunnel is opened. */
const SAMPLE_QUICK_HOST = "sample-preview-only.trycloudflare.com";

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** Muse4AI's port in the sample: shows what a busy port looks like. */
const SAMPLE_BUSY_PORT = 47821;

function sampleKey(): string {
  let out = "";
  const buf = new Uint8Array(64);
  while (out.length < API_KEY_SECRET_LEN) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b >= 248) continue;
      out += BASE62[b % 62];
      if (out.length === API_KEY_SECRET_LEN) break;
    }
  }
  return API_KEY_PREFIX + out;
}

export function createDemoApiServer(opts: { locale?: "en" | "vi" | undefined; publish(): void; version: string }) {
  const t = demoText(opts.locale);
  const DemoError = demoError(opts.locale);
  const now = Date.now();
  const min = 60_000;
  let enabled = true;
  let port = API_PORT_DEFAULT;
  let error: string | null = null;
  let seq = 0;
  let keys: ApiKeyView[] = [
    { id: "demo-key-1", name: t("Agent kịch bản"), prefix: "fsk_7Qx2", scopes: ["read", "generate"], dailyCap: 200, spentToday: 14, createdAt: now - 6 * 86_400_000, lastUsedAt: now - 4 * min, revokedAt: null, remote: false },
    { id: "demo-key-4", name: t("Claude.ai từ xa"), prefix: "fsk_Rz8w", scopes: ["read", "generate"], dailyCap: 100, spentToday: 7, createdAt: now - 2 * 86_400_000, lastUsedAt: now - 12 * min, revokedAt: null, remote: true },
    { id: "demo-key-2", name: "Claude Desktop", prefix: "fsk_Lm9c", scopes: ["read"], dailyCap: 0, spentToday: 0, createdAt: now - 3 * 86_400_000, lastUsedAt: now - 26 * 3_600_000, revokedAt: null, remote: false },
    { id: "demo-key-3", name: t("n8n cũ"), prefix: "fsk_k2Ab", scopes: ["read", "generate"], dailyCap: 100, spentToday: 0, createdAt: now - 20 * 86_400_000, lastUsedAt: now - 9 * 86_400_000, revokedAt: now - 8 * 86_400_000, remote: false },
  ];
  const audit: ApiAuditView[] = [
    { ts: now - 2 * min, keyName: t("Agent kịch bản"), transport: "rest", remote: false, ip: null, method: "GET", route: "/v1/jobs/{id}/wait", status: 200, ms: 31_204 },
    { ts: now - 3 * min, keyName: t("Agent kịch bản"), transport: "mcp", remote: false, ip: null, method: "POST", route: "/mcp · tools/call flow_generate", status: 200, ms: 42 },
    { ts: now - 4 * min, keyName: t("Agent kịch bản"), transport: "rest", remote: false, ip: null, method: "POST", route: "/v1/jobs", status: 201, ms: 18 },
    { ts: now - 5 * min, keyName: t("Agent kịch bản"), transport: "rest", remote: false, ip: null, method: "POST", route: "/v1/references", status: 201, ms: 95 },
    { ts: now - 9 * min, keyName: null, transport: "rest", remote: false, ip: null, method: "POST", route: "/v1/jobs", status: 401, ms: 1 },
    { ts: now - 12 * min, keyName: t("Claude.ai từ xa"), transport: "mcp", remote: true, ip: "203.0.•••.•5", method: "POST", route: "/mcp · tools/call flow_get_job", status: 200, ms: 64 },
    { ts: now - 13 * min, keyName: null, transport: "oauth", remote: true, ip: "203.0.•••.•5", method: "POST", route: "/oauth/token", status: 200, ms: 9 },
    { ts: now - 26 * 60 * min, keyName: "Claude Desktop", transport: "mcp", remote: false, ip: null, method: "POST", route: "/mcp · tools/list", status: 200, ms: 6 },
  ];
  let grants: OAuthGrantView[] = [
    { id: "demo-grant-1", clientName: "Claude", redirectHost: "claude.ai", keyId: "demo-key-4", keyName: t("Claude.ai từ xa"), scopes: ["read", "generate"], createdAt: now - 2 * 86_400_000, lastUsedAt: now - 12 * min, expiresAt: now + 28 * 86_400_000 },
  ];
  // Remote access sample: the switch walks through the same states as the app, nothing is opened.
  let remoteMode: RemoteMode = "off";
  let remoteHost: string | null = null;
  let remotePort = REMOTE_PORT_DEFAULT;
  let hasToken = false;
  let tokenHint: string | null = null;
  let remoteState: RemoteState = "off";
  let remoteSince: number | null = null;
  let remoteTimers: ReturnType<typeof setTimeout>[] = [];
  const remoteUrl = () => (remoteState === "online" || remoteState === "verifying" ? `https://${remoteMode === "named" ? remoteHost : SAMPLE_QUICK_HOST}` : null);
  const remoteView = (): RemoteView => ({
    mode: remoteMode,
    state: remoteMode !== "off" && !enabled ? "waiting_api" : remoteState,
    progress: null,
    url: remoteMode !== "off" && enabled ? remoteUrl() : null,
    error: remoteMode !== "off" && !enabled ? t("Bật máy chủ API trước, đường kết nối từ xa sẽ tự chạy") : null,
    attempt: 0,
    since: remoteSince,
    hostname: remoteHost,
    hasToken,
    tokenHint,
    port: remotePort,
    vaultAvailable: true,
    tunnelVersion: "2026.10.7",
    simulated: true,
  });
  const walkRemote = () => {
    for (const x of remoteTimers) clearTimeout(x);
    remoteTimers = [];
    if (remoteMode === "off") {
      remoteState = "off";
      remoteSince = null;
      return;
    }
    const step = (state: RemoteState, ms: number) =>
      remoteTimers.push(
        setTimeout(() => {
          remoteState = state;
          remoteSince = Date.now();
          opts.publish();
        }, ms),
      );
    remoteState = "starting";
    remoteSince = Date.now();
    step("verifying", 700);
    step("online", 1600);
  };

  const view = (): ApiView => ({ enabled, port, listening: enabled && !error, error, keys: keys.map((k) => ({ ...k })), remote: remoteView(), grants: grants.map((g) => ({ ...g })), simulated: true });

  return {
    view,
    async setServer(input: { enabled: boolean; port: number }): Promise<ApiView> {
      const bad = checkPort(input.port);
      if (bad) throw new DemoError(bad, "invalid", { port: bad });
      if (input.enabled && input.port === SAMPLE_BUSY_PORT) {
        enabled = false;
        port = input.port;
        opts.publish();
        throw new DemoError(t(`Cổng ${input.port} đang bận — chọn cổng khác hoặc tắt ứng dụng đang dùng cổng này`), "busy", { port: t("Cổng đang bận") });
      }
      enabled = input.enabled;
      port = input.port;
      error = null;
      walkRemote();
      opts.publish();
      return view();
    },
    async setRemote(input: RemoteInput): Promise<ApiView> {
      const p = input.port ?? remotePort;
      const badPort = checkRemotePort(p, port);
      if (badPort) throw new DemoError(t(badPort), "invalid", { port: t(badPort) });
      let host = remoteHost;
      if (input.hostname !== undefined) {
        if (!input.hostname) host = null;
        else {
          const h = validateHostname(input.hostname);
          if (!h.ok) throw new DemoError(t(h.error), "invalid", { hostname: t(h.error) });
          host = h.value;
        }
      }
      if (input.token) {
        const tk = parseTunnelToken(input.token);
        if (!tk.ok) throw new DemoError(t(tk.error), "invalid", { token: t(tk.error) });
        hasToken = true;
        tokenHint = tk.tunnelId.slice(0, 8);
      } else if (input.clearToken) {
        hasToken = false;
        tokenHint = null;
      }
      if (input.mode === "named") {
        if (!host) throw new DemoError(t("Nhập tên miền công khai (vd flow.example.com)"), "invalid", { hostname: t("Nhập tên miền công khai (vd flow.example.com)") });
        if (!hasToken) throw new DemoError(t("Dán token đường hầm từ Cloudflare"), "invalid", { token: t("Dán token đường hầm từ Cloudflare") });
      }
      remoteMode = input.mode;
      remoteHost = host;
      remotePort = p;
      walkRemote();
      opts.publish();
      return view();
    },
    async retryRemote(): Promise<ApiView> {
      walkRemote();
      opts.publish();
      return view();
    },
    async setKeyRemote(id: string, remote: boolean): Promise<void> {
      if (!keys.some((k) => k.id === id)) throw new DemoError(t("Không tìm thấy khoá"), "not_found");
      keys = keys.map((k) => (k.id === id ? { ...k, remote } : k));
      opts.publish();
    },
    async revokeGrant(id: string): Promise<void> {
      grants = grants.filter((g) => g.id !== id);
      opts.publish();
    },
    async createKey(draft: ApiKeyDraft): Promise<NewApiKey> {
      const active = keys.filter((k) => k.revokedAt === null);
      const v = validateKeyDraft(draft, active.map((k) => k.name));
      if (!v.ok) throw new DemoError(Object.values(v.errors)[0] ?? t("Thông tin khoá chưa hợp lệ"), "invalid", v.errors as Record<string, string>);
      if (active.length >= API_KEYS_MAX) throw new DemoError(t(`Tối đa ${API_KEYS_MAX} khoá đang dùng — thu hồi bớt khoá cũ`), "invalid");
      const key = sampleKey();
      const rec: ApiKeyView = { id: `demo-key-new-${++seq}`, name: v.value.name, prefix: keyVisiblePrefix(key), scopes: v.value.scopes, dailyCap: v.value.dailyCap, spentToday: 0, createdAt: Date.now(), lastUsedAt: null, revokedAt: null, remote: v.value.remote === true };
      keys = [rec, ...keys];
      opts.publish();
      return { key, view: { ...rec } };
    },
    async revokeKey(id: string): Promise<void> {
      const k = keys.find((x) => x.id === id);
      if (!k) throw new DemoError(t("Không tìm thấy khoá"), "not_found");
      keys = keys.map((x) => (x.id === id && x.revokedAt === null ? { ...x, revokedAt: Date.now() } : x));
      grants = grants.filter((g) => g.keyId !== id);
      opts.publish();
    },
    async audit(): Promise<ApiAuditView[]> {
      return audit.map((a) => ({ ...a }));
    },
    async guide(): Promise<string> {
      return agentGuideMarkdown({ port, version: opts.version, remoteUrl: remoteState === "online" ? remoteUrl() : null });
    },
  };
}
