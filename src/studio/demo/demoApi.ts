import { demoText, demoError } from "./demoLocale";
import { REMOVE_LOGO_DEFAULT } from "../domain/logo";
/**
 * Web preview implementation of StudioApi. Everything here is SAMPLE DATA kept in memory:
 * no Chrome is launched, no proxy is contacted, nothing is stored. The UI labels it as such
 * (AC-UI-01). Proxy checks return documentation-range IPs (203.0.113.0/24).
 */
import {
  FLOW_URL,
  GOOGLE_SIGNIN_URL,
  StudioError,
  type ChromeMode,
  type ChromeState,
  type Frame,
  type Profile,
  type ProfileInput,
  type ProxyCheck,
  type ProxyCheckTarget,
  type ProxyView,
  type Settings,
  type Snapshot,
  type StudioApi,
  type TabInfo,
} from "../api";
import { parseProxy, type ParsedProxy } from "../domain/proxy";
import { canDelete, canStart, canStop, validateProfile } from "../domain/profile";
import { parseLiveInput } from "../domain/liveInput";
import { DEFAULT_NETWORK_PREFS, resolveNetwork, resolvePlainNetwork, sanitizeNetworkPrefs, validateNetworkPrefs, type NetworkPrefs } from "../domain/network";
import mountain from "./frames/flow_mountain.webp";
import city from "./frames/flow_city.webp";
import gallery from "./frames/flow_gallery.webp";
import signin from "./frames/signin.webp";
import { createDemoJobs } from "./demoJobs";
import { createDemoApiServer } from "./demoApiServer";
import { assessIdentity } from "../domain/identity";
import { JOB_WINDOW_DEFAULT, nextJobWindow } from "../domain/composer";
import { voicePreviewUrl } from "../domain/character";

const FLOW_FRAMES = [mountain, city, gallery];
/** The sample machine's own clock (what a plain Chrome shows). */
const DEMO_MACHINE_TZ = "Asia/Ho_Chi_Minh";
const PLAIN_ONLY = (t: (s: string) => string) => t("Chrome thường không điều khiển được từ app — anh thao tác trực tiếp trong cửa sổ Chrome");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const countries = (t: (s: string) => string) => [
  { country: t("Việt Nam"), countryCode: "VN", city: t("TP. Hồ Chí Minh"), timezone: "Asia/Ho_Chi_Minh" },
  { country: t("Hoa Kỳ"), countryCode: "US", city: "Los Angeles", timezone: "America/Los_Angeles" },
  { country: "Singapore", countryCode: "SG", city: "Singapore", timezone: "Asia/Singapore" },
  { country: t("Nhật Bản"), countryCode: "JP", city: "Tokyo", timezone: "Asia/Tokyo" },
];

function fakeCheck(p: ParsedProxy, t: (s: string) => string): ProxyCheck {
  const h = hash(`${p.host}:${p.port}`);
  if (p.host.includes("fail") || p.port === 9) return { ok: false, checkedAt: Date.now(), error: t("Proxy từ chối kết nối (407) — kiểm lại user/pass") };
  const COUNTRIES = countries(t);
  const c = COUNTRIES[h % COUNTRIES.length];
  return { ok: true, checkedAt: Date.now(), ip: `203.0.113.${(h % 250) + 2}`, latencyMs: 40 + (h % 160), ...c };
}

function toView(p: ParsedProxy, lastCheck: ProxyCheck | null): ProxyView {
  return { scheme: p.scheme, host: p.host, port: p.port, username: p.username, hasPassword: !!p.password, lastCheck };
}

let tabSeq = 0;
const tab = (url: string, title: string, active = false): TabInfo => ({ id: `t${++tabSeq}`, url, title, active });

function seed(t: (s: string) => string): Profile[] {
  const now = Date.now();
  const min = 60_000;
  const mk = (
    i: number,
    name: string,
    avatar: number,
    note: string,
    state: ChromeState,
    session: Profile["session"]["state"],
    proxy: string | null,
    tabs: TabInfo[] = [],
    error: string | null = null,
    mode: ChromeMode = "control",
  ): Profile => {
    const parsed = proxy ? parseProxy(proxy) : null;
    const pv = parsed?.ok ? toView(parsed.value, fakeCheck(parsed.value, t)) : null;
    if (pv?.lastCheck) pv.lastCheck.checkedAt = now - (i + 2) * 7 * min;
    const ctx = { hasProxy: !!pv, check: pv?.lastCheck ?? null };
    const net = state !== "running" ? null : mode === "plain" ? resolvePlainNetwork(DEFAULT_NETWORK_PREFS, ctx, DEMO_MACHINE_TZ) : resolveNetwork(DEFAULT_NETWORK_PREFS, ctx);
    return {
      id: `demo-${i}`,
      name,
      avatar,
      note,
      createdAt: now - (30 - i) * 86_400_000,
      updatedAt: now - i * 3_600_000,
      lastOpenedAt: state === "running" ? now - (i + 1) * 11 * min : now - (i + 1) * 5 * 3_600_000,
      proxy: pv,
      chrome: { state, mode: state === "running" ? mode : null, startedAt: state === "running" ? now - (i + 1) * 11 * min : null, error, tabs: state === "running" && mode === "control" ? tabs : [], parked: state === "running" && mode === "control" },
      session: { state: session, checkedAt: now - (i + 1) * 3 * min },
      network: { prefs: DEFAULT_NETWORK_PREFS, applied: net?.ok ? { ...net.value, at: now - (i + 1) * 11 * min, countryCode: pv?.lastCheck?.countryCode } : null },
      flow: session === "signed_in" ? { credits: [960, 1046, 412, 0, 780, 0][i] ?? null, creditsAt: now - (i + 1) * 9 * min } : { credits: null, creditsAt: null },
    };
  };
  // Sample: Flow is making this profile's video while its Chrome rests ("Tắt Chrome" wait mode).
  const resting = (p: Profile): Profile => ({ ...p, chrome: { ...p.chrome, resting: true } });
  return [
    mk(0, t("Mây Sớm"), 7, t("Kênh phong cảnh — tài khoản chính"), "running", "signed_in", "http://may01:demo@gate.sample-proxy.net:8001", [
      tab(FLOW_URL, t("Flow — Dự án Bình minh"), true),
      tab("https://flow.google.com/project/sample", t("Flow — Cảnh 02")),
      tab("https://myaccount.google.com/", t("Tài khoản Google")),
    ]),
    mk(1, t("Studio Biển"), 0, t("Video ngắn 8 giây"), "running", "signed_in", "socks5://bien:demo@sg.sample-proxy.net:7002", [
      tab(FLOW_URL, t("Flow — Thành phố mưa"), true),
      tab("https://flow.google.com/project/sample/edit/scene", t("Flow — Dựng cảnh")),
    ]),
    mk(2, t("Kênh Ẩm Thực"), 6, "", "running", "signed_in", "jp.sample-proxy.net:8003:amthuc:demo", [tab(FLOW_URL, t("Flow — Thư viện"), true)]),
    mk(3, t("Phim Ngắn 01"), 1, t("Mới thêm, đang đăng nhập"), "running", "signed_out", "us.sample-proxy.net:8004:phim01:demo", [], null, "plain"),
    resting(mk(4, t("Review Đồ Chơi"), 5, "", "stopped", "signed_in", "vn.sample-proxy.net:8005")),
    mk(5, t("Du Lịch Chill"), 4, t("Proxy cũ hết hạn"), "error", "unknown", "fail.sample-proxy.net:8006:dulich:demo", [], t("Proxy không kết nối được — Chrome đã dừng để không lộ IP thật")),
  ];
}

function frameFor(p: Profile): string | null {
  const active = p.chrome.tabs.find((t) => t.active) ?? p.chrome.tabs[0];
  if (!active) return null;
  if (active.url.includes("accounts.google.com")) return signin;
  return FLOW_FRAMES[hash(p.id + active.id) % FLOW_FRAMES.length] ?? mountain;
}

/**
 * Preview-only states (sample data either way): `?demo=slow` holds the first load for 2 s and `?demo=fail` makes
 * it fail so "Thử lại" can be tried (AC-UI-01); `?demo=history` adds older jobs beyond the snapshot window.
 */
export interface DemoOptions {
  locale?: "en" | "vi";
  firstLoad?: "ok" | "slow" | "fail" | undefined;
  /** `?demo=history`: 450 older sample jobs, so Studio and the library offer "Tải thêm … từ máy". */
  history?: number | undefined;
}

export function createDemoApi(opts: DemoOptions = {}): StudioApi {
  const t = demoText(opts.locale);
  const DemoError = demoError(opts.locale);
  let firstLoad = opts.firstLoad ?? "ok";
  let loaded = false;
  const heardVoices = new Set<string>();
  let firstAttempt: Promise<void> | null = null;
  let profiles = seed(t);
  let settings: Settings = {
    thumbIntervalSec: 2,
    maxRunning: 6,
    glass: "full",
    chromePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    signInPlain: true,
    jobCreditCap: 20,
    dailyCreditCap: 0,
    autoStartChrome: true,
    pacingSec: 10,
    maxConcurrent: 3,
    jobsPerProfile: 1,
    workItemsLimit: 40,
    parkChrome: true,
    waitMode: "full",
    agreeImageRights: true,
    chromeHoldSec: 15,
    chromeIdleMin: 10,
    removeLogo: REMOVE_LOGO_DEFAULT,
    libraryDir: null,
    apiEnabled: true,
    apiPort: 47831,
    remoteMode: "off",
    remoteHostname: null,
    remotePort: 47832,
  };
  const env: Snapshot["env"] = {
    mode: "demo",
    version: "0.1.0-preview",
    platform: "web",
    chrome: { found: true, path: settings.chromePath, version: null },
    vault: { available: true },
    dataDir: null,
    libraryDir: t("C:\\Users\\(mẫu)\\Documents\\Flow Studio"),
  };
  const proxySecrets = new Map<string, ParsedProxy>();
  for (const p of profiles) if (p.proxy) proxySecrets.set(p.id, { scheme: p.proxy.scheme, host: p.proxy.host, port: p.proxy.port, username: p.proxy.username });

  let snap: Snapshot | null = null;
  let jobWindow = JOB_WINDOW_DEFAULT;
  const listeners = new Set<() => void>();
  const frameListeners = new Set<(f: Frame) => void>();
  const frames = new Map<string, Frame>();
  let focus: string | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let tick = 0;

  const publish = () => {
    const apiView = apiCtl.view();
    settings = { ...settings, apiEnabled: apiView.enabled, apiPort: apiView.port, remoteMode: apiView.remote.mode, remoteHostname: apiView.remote.hostname, remotePort: apiView.remote.port };
    // Same window as the app: the newest `jobWindow` jobs plus every queued/running one (newest first).
    const all = jobsCtl.jobs();
    const jobs = all.filter((j, i) => i < jobWindow || j.status === "queued" || j.status === "running");
    snap = { profiles: profiles.map((p) => ({ ...p })), settings: { ...settings }, env, jobs, jobsMore: all.length > jobs.length, queue: jobsCtl.queue(), characters: jobsCtl.characters(), api: apiView };
    listeners.forEach((l) => l());
  };
  const apiCtl = createDemoApiServer({ locale: opts.locale, publish: () => publish(), version: env.version });
  const jobsCtl = createDemoJobs({
    locale: opts.locale,
    history: opts.history,
    profiles: () => profiles,
    settings: () => settings,
    setCredits: (id, credits) => {
      profiles = profiles.map((p) => (p.id === id ? { ...p, flow: { credits, creditsAt: Date.now() } } : p));
    },
    publish: () => publish(),
  });
  const patch = (id: string, fn: (p: Profile) => Profile) => {
    profiles = profiles.map((p) => (p.id === id ? fn(p) : p));
    publish();
  };
  const get = (id: string) => {
    const p = profiles.find((x) => x.id === id);
    if (!p) throw new DemoError(t("Không tìm thấy hồ sơ"), "not_found");
    return p;
  };

  const emitFrame = (p: Profile) => {
    const src = frameFor(p);
    if (!src || p.chrome.state !== "running") {
      frames.delete(p.id);
      return;
    }
    const active = p.chrome.tabs.find((t) => t.active) ?? null;
    const f: Frame = { profileId: p.id, tabId: active?.id ?? null, src, at: Date.now(), width: 800, height: 450 };
    frames.set(p.id, f);
    frameListeners.forEach((l) => l(f));
  };
  const startTimer = () => {
    if (timer) return;
    timer = setInterval(() => {
      tick++;
      for (const p of profiles) {
        if (p.chrome.state !== "running") continue;
        const every = p.id === focus ? 1 : settings.thumbIntervalSec;
        if (every > 0 && tick % every === 0) emitFrame(p);
      }
    }, 1000);
  };
  profiles.forEach(emitFrame);

  const proxyFromInput = (input: ProfileInput, current: ParsedProxy | undefined): ParsedProxy | null | undefined => {
    if (input.proxy.mode === "keep") return current;
    if (input.proxy.mode === "none") return null;
    const r = parseProxy(input.proxy.raw);
    if (!r.ok) throw new DemoError(r.error, "invalid", { proxy: r.error });
    return r.value;
  };

  const networkFrom = (input: ProfileInput): NetworkPrefs | undefined => {
    if (input.network === undefined) return undefined;
    const prefs = sanitizeNetworkPrefs(input.network);
    const errors = validateNetworkPrefs(prefs);
    const first = Object.values(errors)[0];
    if (first) throw new DemoError(first, "invalid", errors as Record<string, string>);
    return prefs;
  };

  const api: StudioApi = {
    // Like the app, nothing is shown before the first load answered (the sample ticker may publish earlier).
    getSnapshot: () => (loaded ? snap : null),
    subscribe(l) {
      listeners.add(l);
      startTimer();
      return () => listeners.delete(l);
    },
    async load() {
      // The first load may be asked twice (React strict mode): both callers share the same slow/failed attempt.
      if (firstLoad !== "ok" && !firstAttempt) {
        const how = firstLoad;
        firstAttempt = wait(how === "slow" ? 2000 : 600).then(() => {
          firstLoad = "ok";
          if (how === "fail") throw new DemoError(t("Không đọc được cơ sở dữ liệu trên máy (mẫu)"), "io");
        });
      }
      if (firstAttempt) {
        const attempt = firstAttempt;
        try {
          await attempt;
        } finally {
          if (firstLoad === "ok") firstAttempt = null;
        }
      }
      if (!snap) publish();
      loaded = true;
      listeners.forEach((l) => l());
      return snap!;
    },

    async createProfile(input) {
      await wait(250);
      const v = validateProfile(input, profiles.map((p) => p.name));
      if (!v.ok) throw new DemoError(Object.values(v.errors)[0] ?? t("Thông tin chưa hợp lệ"), "invalid", v.errors as Record<string, string>);
      const proxy = proxyFromInput(input, undefined) ?? null;
      const network = networkFrom(input) ?? DEFAULT_NETWORK_PREFS;
      const id = `demo-${Date.now().toString(36)}`;
      if (proxy) proxySecrets.set(id, proxy);
      const p: Profile = {
        id,
        ...v.value,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        lastOpenedAt: null,
        proxy: proxy ? toView(proxy, null) : null,
        chrome: { state: "stopped", mode: null, startedAt: null, error: null, tabs: [], parked: false },
        session: { state: "unknown", checkedAt: null },
        network: { prefs: network, applied: null },
        flow: { credits: null, creditsAt: null },
      };
      profiles = [...profiles, p];
      publish();
      return p;
    },
    async updateProfile(id, input) {
      await wait(200);
      const cur = get(id);
      const v = validateProfile(input, profiles.filter((p) => p.id !== id).map((p) => p.name));
      if (!v.ok) throw new DemoError(Object.values(v.errors)[0] ?? t("Thông tin chưa hợp lệ"), "invalid", v.errors as Record<string, string>);
      const proxy = proxyFromInput(input, proxySecrets.get(id));
      const network = networkFrom(input);
      if (proxy) proxySecrets.set(id, proxy);
      else proxySecrets.delete(id);
      const changed = input.proxy.mode !== "keep";
      patch(id, (p) => ({ ...p, ...v.value, updatedAt: Date.now(), proxy: proxy ? (changed ? toView(proxy, null) : p.proxy) : null, network: network ? { ...p.network, prefs: network } : p.network }));
      return get(cur.id);
    },
    async deleteProfile(id) {
      const p = get(id);
      if (!canDelete(p.chrome.state)) throw new DemoError(t("Đóng Chrome của hồ sơ này trước khi xoá"), "running");
      await wait(200);
      profiles = profiles.filter((x) => x.id !== id);
      proxySecrets.delete(id);
      frames.delete(id);
      publish();
    },

    async checkProxy(target: ProxyCheckTarget) {
      let parsed: ParsedProxy | undefined;
      if ("raw" in target) {
        const r = parseProxy(target.raw);
        if (!r.ok) throw new DemoError(r.error, "invalid");
        parsed = r.value;
      } else {
        get(target.profileId);
        parsed = proxySecrets.get(target.profileId);
        if (!parsed) throw new DemoError(t("Hồ sơ này chưa có proxy"), "no_proxy");
      }
      await wait(700 + (hash(parsed.host) % 600));
      const result = fakeCheck(parsed, t);
      if ("profileId" in target) patch(target.profileId, (p) => (p.proxy ? { ...p, proxy: { ...p.proxy, lastCheck: result } } : p));
      return result;
    },

    async startChrome(id, opts) {
      const p = get(id);
      if (!canStart(p.chrome.state)) return;
      const running = profiles.filter((x) => x.chrome.state === "running" || x.chrome.state === "starting").length;
      if (running >= settings.maxRunning) throw new DemoError(t(`Đang mở ${running}/${settings.maxRunning} Chrome — đóng bớt hoặc tăng giới hạn trong Cài đặt`), "limit");
      const mode: ChromeMode = opts?.mode === "plain" ? "plain" : "control";
      patch(id, (x) => ({ ...x, chrome: { ...x.chrome, state: "starting", mode, error: null } }));
      await wait(900);
      const secret = proxySecrets.get(id);
      const check = secret ? fakeCheck(secret, t) : null;
      if (check && !check.ok) {
        patch(id, (x) => ({ ...x, chrome: { state: "error", mode: null, startedAt: null, error: t("Proxy không kết nối được — Chrome đã dừng để không lộ IP thật"), tabs: [], parked: false } }));
        throw new DemoError(t("Proxy không kết nối được nên em chưa mở Chrome"), "proxy");
      }
      const ctx = { hasProxy: !!secret, check };
      const net = mode === "plain" ? resolvePlainNetwork(p.network.prefs, ctx, DEMO_MACHINE_TZ) : resolveNetwork(p.network.prefs, ctx);
      if (!net.ok) {
        patch(id, (x) => ({ ...x, chrome: { state: "error", mode: null, startedAt: null, error: t("Không khớp được giờ/ngôn ngữ với IP — Chrome chưa mở"), tabs: [], parked: false } }));
        throw new DemoError(t(`${net.error}. Em chưa mở Chrome để giờ/ngôn ngữ không lệch với IP.`), "network", { [net.field]: net.error });
      }
      const applied = { ...net.value, at: Date.now(), countryCode: check?.countryCode };
      const signedIn = p.session.state === "signed_in";
      const url = opts?.url ?? (signedIn && mode === "control" ? FLOW_URL : GOOGLE_SIGNIN_URL);
      // A plain Chrome has no control connection: no tabs, no frames.
      const tabs = mode === "plain" ? [] : [tab(url, url.includes("accounts.google.com") ? t("Đăng nhập – Tài khoản Google") : "Flow", true)];
      patch(id, (x) => ({ ...x, lastOpenedAt: Date.now(), network: { ...x.network, applied }, chrome: { state: "running", mode, startedAt: Date.now(), error: null, tabs, parked: mode === "control" && settings.parkChrome } }));
      emitFrame(get(id));
    },
    async stopChrome(id) {
      const p = get(id);
      if (!canStop(p.chrome.state)) return;
      patch(id, (x) => ({ ...x, chrome: { ...x.chrome, state: "stopping" } }));
      await wait(500);
      frames.delete(id);
      // Demo rule: closing the plain sign-in Chrome counts as a finished sign-in (the app reads the saved cookies then).
      const signedInNow = p.chrome.mode === "plain" ? { session: { state: "signed_in" as const, checkedAt: Date.now() } } : {};
      patch(id, (x) => ({ ...x, ...signedInNow, chrome: { state: "stopped", mode: null, startedAt: null, error: null, tabs: [], parked: false } }));
    },
    async focusChrome(id) {
      const p = get(id);
      if (p.chrome.state !== "running") throw new DemoError(t("Chrome của hồ sơ này đang tắt"), "stopped");
      await wait(120);
      if (p.chrome.parked) patch(id, (x) => ({ ...x, chrome: { ...x.chrome, parked: false } }));
    },
    async parkChrome(id) {
      const p = get(id);
      if (p.chrome.state !== "running") throw new DemoError(t("Chrome của hồ sơ này đang tắt"), "stopped");
      if (p.chrome.mode === "plain") throw new DemoError(t("Chrome thường (đang đăng nhập) không cất vào app được — đăng nhập xong rồi bấm Xong"), "plain");
      await wait(120);
      patch(id, (x) => ({ ...x, chrome: { ...x.chrome, parked: true } }));
    },
    // Sample data: the pictures are drawings, so inputs are only checked, not acted on.
    async sendInput(id, input) {
      const p = get(id);
      if (p.chrome.state !== "running" || p.chrome.mode !== "control") throw new DemoError(t("Chrome của hồ sơ này đang tắt"), "stopped");
      if (!parseLiveInput(input)) throw new DemoError(t("Thao tác không hợp lệ"), "invalid");
    },
    async checkIdentity(id) {
      const p = get(id);
      if (p.chrome.state !== "running") throw new DemoError(t("Chrome của hồ sơ này đang tắt"), "stopped");
      if (p.chrome.mode === "plain") throw new DemoError(t("Chrome thường không gắn điều khiển — đăng nhập xong bấm Xong, mở để làm việc rồi kiểm"), "plain");
      await wait(1400);
      const exit = p.proxy ? (p.proxy.lastCheck ?? { ok: true, checkedAt: Date.now(), ip: "203.0.113.24", countryCode: "US" }) : null;
      const applied = p.network.applied;
      const pageZone = applied?.timezone ? new Intl.DateTimeFormat("en-US", { timeZone: applied.timezone }).resolvedOptions().timeZone : Intl.DateTimeFormat().resolvedOptions().timeZone;
      return assessIdentity(
        id,
        { proxied: !!p.proxy, exit, applied },
        {
          ip: exit?.ip ?? "198.51.100.40",
          countryCode: exit?.countryCode ?? "VN",
          timezone: pageZone,
          expectedTimezone: applied?.timezone ? pageZone : null,
          languages: applied?.languages ?? ["vi-VN", "vi"],
          candidates: p.proxy ? [] : ["candidate:1 1 udp 1686052607 198.51.100.40 54321 typ srflx raddr 0.0.0.0 rport 0"],
        },
      );
    },
    async openUrl(id, url, opts) {
      const p = get(id);
      if (p.chrome.state !== "running") throw new DemoError(t("Mở Chrome trước"), "stopped");
      if (p.chrome.mode === "plain") throw new DemoError(PLAIN_ONLY(t), "plain");
      const title = url.includes("accounts.google.com") ? t("Đăng nhập – Tài khoản Google") : url.includes("flow.google.com") ? "Flow" : url;
      patch(id, (x) => {
        const tabs = opts?.newTab ? [...x.chrome.tabs.map((t) => ({ ...t, active: false })), tab(url, title, true)] : x.chrome.tabs.map((t) => (t.active ? { ...t, url, title } : t));
        return { ...x, chrome: { ...x.chrome, tabs } };
      });
      emitFrame(get(id));
    },
    async activateTab(id, tabId) {
      if (get(id).chrome.mode === "plain") throw new DemoError(PLAIN_ONLY(t), "plain");
      patch(id, (x) => ({ ...x, chrome: { ...x.chrome, tabs: x.chrome.tabs.map((t) => ({ ...t, active: t.id === tabId })) } }));
      emitFrame(get(id));
    },
    async closeTab(id, tabId) {
      const p = get(id);
      if (p.chrome.mode === "plain") throw new DemoError(PLAIN_ONLY(t), "plain");
      if (p.chrome.tabs.length <= 1) throw new DemoError(t("Đây là tab cuối — dùng Đóng Chrome nếu muốn tắt hẳn"), "last_tab");
      patch(id, (x) => {
        const rest = x.chrome.tabs.filter((t) => t.id !== tabId);
        const first = rest[0];
        if (first && !rest.some((t) => t.active)) rest[0] = { ...first, active: true };
        return { ...x, chrome: { ...x.chrome, tabs: rest } };
      });
      emitFrame(get(id));
    },
    async refreshSession(id) {
      const p = get(id);
      await wait(500);
      // Demo rule: a profile whose active tab left the Google sign-in page counts as signed in.
      const onSignin = p.chrome.tabs.some((t) => t.active && t.url.includes("accounts.google.com"));
      const state = p.chrome.state === "running" && p.chrome.mode !== "plain" ? (onSignin ? "signed_out" : "signed_in") : p.session.state;
      patch(id, (x) => ({ ...x, session: { state, checkedAt: Date.now() } }));
      return state;
    },

    subscribeFrames(l) {
      frameListeners.add(l);
      return () => frameListeners.delete(l);
    },
    getFrame: (id) => frames.get(id) ?? null,
    setLiveFocus(id) {
      focus = id;
    },

    async tileWindows() {
      await wait(200);
      const n = profiles.filter((p) => p.chrome.state === "running" && p.chrome.mode !== "plain").length;
      if (!n) throw new DemoError(t("Chưa có Chrome nào đang mở để làm việc — Chrome thường (đang đăng nhập) không xếp được từ app"), "stopped");
      profiles = profiles.map((p) => (p.chrome.state === "running" && p.chrome.mode !== "plain" ? { ...p, chrome: { ...p.chrome, parked: false } } : p));
      publish();
      return n;
    },

    async updateSettings(p) {
      // Like the app: the API server is switched through setApiServer only.
      const { apiEnabled: _e, apiPort: _p, remoteMode: _m, remoteHostname: _h, remotePort: _r, ...rest } = p;
      settings = { ...settings, ...rest, maxRunning: Math.max(1, Math.min(24, Math.round(rest.maxRunning ?? settings.maxRunning))) };
      publish();
      return settings;
    },

    addJobs: (input) => jobsCtl.add(input),
    cancelJob: (id) => jobsCtl.cancel(id),
    retryJob: (id, opts) => jobsCtl.retry(id, !!opts?.force),
    upscaleOutput: (jobId, index) => jobsCtl.upscale(jobId, index),
    followUpOutput: (jobId, index, input) => jobsCtl.followUp(jobId, index, input),
    setOutputFavorite: (id, favorite) => jobsCtl.setFavorite(id, favorite),
    openOutputInFlow: (id) => jobsCtl.openInFlow(id),
    deleteOutputs: (ids) => jobsCtl.deleteOutputs(ids),
    removeJobs: (ids) => jobsCtl.remove(ids),
    loadOlderJobs: async () => {
      await wait(300);
      jobWindow = nextJobWindow(jobWindow);
      publish();
    },
    setQueuePaused: (paused) => jobsCtl.setPaused(paused),
    releaseHold: (id) => jobsCtl.release(id),
    pickImages: () => jobsCtl.pickImages(),
    assetUrl: (t) => jobsCtl.assetUrl(t),
    stageImageData: (name, data) => jobsCtl.stageImageData(name, data),
    outputAsAsset: (id) => jobsCtl.outputAsAsset(id),
    pickEditVideo: () => jobsCtl.pickEditVideo(),
    confirmAssetRights: (t) => jobsCtl.confirmRights(t),
    redownloadOutput: (id) => jobsCtl.redownload(id),
    saveCharacter: (input, id) => jobsCtl.saveCharacter(input, id),
    deleteCharacter: (id) => jobsCtl.deleteCharacter(id),
    syncCharacters: (chars, profiles) => jobsCtl.syncCharacters(chars, profiles),
    // Preview: plays Flow's public sample straight from Google; the app keeps it on the machine instead.
    async previewVoice(voiceId) {
      const url = voicePreviewUrl(voiceId);
      if (!url) throw new DemoError(t("Không có bản nghe thử cho giọng này"), "invalid");
      const cached = heardVoices.has(voiceId);
      heardVoices.add(voiceId);
      if (!cached) await wait(300);
      return { voiceId, url, cached };
    },
    setApiServer: (input) => apiCtl.setServer(input),
    createApiKey: (input) => apiCtl.createKey(input),
    revokeApiKey: (id) => apiCtl.revokeKey(id),
    listApiAudit: () => apiCtl.audit(),
    agentGuide: () => apiCtl.guide(),
    setApiKeyRemote: (id, remote) => apiCtl.setKeyRemote(id, remote),
    setRemoteAccess: (input) => apiCtl.setRemote(input),
    retryRemote: () => apiCtl.retryRemote(),
    revokeOAuthGrant: (id) => apiCtl.revokeGrant(id),
  };
  publish();
  return api;
}
