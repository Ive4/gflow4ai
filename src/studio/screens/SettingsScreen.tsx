import { CHROME_HOLD_DEFAULT, CHROME_HOLD_OPTIONS, CHROME_IDLE_DEFAULT, CHROME_IDLE_OPTIONS } from "../domain/chromeIdle";
import { useStudioText, useStudioLocale, useSetStudioLocale } from "../ui/Locale";
import { Bot, Coins, Cpu, FolderOpen, Gauge, Info, LockKeyhole, MonitorSmartphone, Sparkles } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { GlassMode, Snapshot, ThumbInterval, WaitMode } from "../api";
import { useAction, useApi } from "../context";
import { lightScopeText } from "../domain/lightwait";
import { MAX_RUNNING_LIMIT } from "../domain/profile";
import { Button, cx, IconButton, Pill, Segmented, Switch } from "../ui/primitives";
import type { SettingsTabId } from "../nav";
import { ApiSettings } from "./settings/ApiSettings";
import { MakerCard } from "../ui/MakerCredit";

export type SettingsTab = SettingsTabId;
const TABS: { id: SettingsTab; label: { zh: string; en: string } }[] = [
  { id: "general", label: { zh: "通用", en: "General" } },
  { id: "chrome", label: { zh: "Chrome", en: "Chrome" } },
  { id: "auto", label: { zh: "自动生成", en: "Automation" } },
  { id: "api", label: { zh: "API 与 Agent", en: "API & agent" } },
  { id: "about", label: { zh: "关于", en: "About" } },
];

export function SettingsScreen({ snap, initialTab = "general" }: { snap: Snapshot; initialTab?: SettingsTab }) {
  const t = useStudioText();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? TABS[(i + 1) % TABS.length] : e.key === "ArrowLeft" ? TABS[(i - 1 + TABS.length) % TABS.length] : e.key === "Home" ? TABS[0] : e.key === "End" ? TABS[TABS.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <div className={cx("mx-auto flex w-full flex-col gap-6 px-8 pb-12 pt-10", tab === "api" ? "max-w-[1120px]" : "max-w-[880px]")}>
      <header>
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("设置", "Settings")}</h1>
        <p className="mt-1 text-sm text-ink-2">{t("所有数据均保存在本机。应用没有自有云端服务器，也无需注册 Flow Studio 账号。", "Everything is stored on this PC. The app has no online server of its own and needs no Flow Studio account.")}</p>
      </header>
      <div role="tablist" aria-label={t("设置分类", "Settings categories")} onKeyDown={onKeyDown} className="-mt-1 flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            id={`settings-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`settings-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            className={cx(
              "h-10 rounded-full px-4 text-sm font-medium transition-colors duration-150",
              tab === item.id ? "glass-card text-ink shadow-sm" : "text-ink-2 hover:bg-ink/5 hover:text-ink",
            )}
          >
            {t(item.label.zh, item.label.en)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`} className="flex flex-col gap-6">
        {tab === "general" && <GeneralTab snap={snap} />}
        {tab === "chrome" && <ChromeTab snap={snap} />}
        {tab === "auto" && <AutoTab snap={snap} />}
        {tab === "api" && <ApiSettings snap={snap} />}
        {tab === "about" && <AboutTab snap={snap} onOpenApi={() => setTab("api")} />}
      </div>
    </div>
  );
}

/** What each way of waiting does, in the words of the person choosing (docs/build-2.1/spec.md). */
const WAIT_HINT: Record<WaitMode, { zh: string; en: string }> = {
  full: { zh: "Chrome 保持打开 Flow 页面直到成品下载完成，与传统模式一致。", en: "Chrome keeps Flow open until your results finish downloading, as before." },
  light: { zh: "Flow 接单后，Chrome 仅保留轻量页面并自动轮询进度 — 可节省约一半内存。若出现异常，应用会重新打开 Flow 继续跟踪该任务，不会重复生成。", en: "Once Flow accepts your job, Chrome keeps only a light page and checks for completion — using about half the RAM. If anything goes wrong, Flow reopens to track the same job, without generating again." },
  closed: { zh: "Flow 接单后，应用会关闭此配置文件的 Chrome，并通过其对应代理查询进度与下载成品。如果你正在使用该 Chrome，则不会关闭。若出现异常，会自动重新打开 Flow 跟踪原任务，不会重复生成。", en: "Once Flow accepts your job, the profile's Chrome closes. Flow is checked through the profile's proxy and results are downloaded. Chrome stays open if you are using it. If anything goes wrong, Flow reopens to track the same job, without generating again." },
};

function useSettingsSave() {
  const api = useApi();
  const { busy, run } = useAction();
  const set = (patch: Parameters<typeof api.updateSettings>[0]) => void run("save", () => api.updateSettings(patch));
  return { api, busy, run, set };
}

function ChromeTab({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const { api, busy, run, set } = useSettingsSave();
  const s = snap.settings;
  const env = snap.env;
  return (
      <Section icon={<MonitorSmartphone className="size-4" />} title="Chrome" desc={t("每个配置文件均运行真实 Chrome Stable，并拥有独立的数据目录。", "Each profile runs real Chrome Stable with its own data folder.")}>
        <Row label={t("浏览器", "Browser")} hint={env.chrome.path ?? t("未在此电脑上找到 Chrome", "Chrome not found on this computer")}>
          <div className="flex items-center gap-2">
            {env.chrome.found ? <Pill tone="ok">{env.chrome.version ? `Chrome ${env.chrome.version}` : t("已找到", "Found")}</Pill> : <Pill tone="bad">{t("未安装 Chrome", "Chrome not installed")}</Pill>}
            {api.pickChromePath && (
              <Button size="sm" variant="secondary" onClick={() => void run("pick", async () => (await api.pickChromePath?.()) ?? null)}>
                {t("选择 chrome.exe", "Choose chrome.exe")}
              </Button>
            )}
          </div>
        </Row>
        <Row
          label={t("登录 Google 方式", "Sign in to Google with")}
          hint={
            s.signInPlain
              ? t("普通 Chrome：输入密码时应用不附加任何控制，就像手动打开 Chrome 一样。代理和语言保持生效；无实时预览，时间跟随本机。登录完成后点击“完成”。", "Plain Chrome: no app control while you enter your password, just like opening Chrome yourself. Your proxy and language stay active; live previews are unavailable and time follows your computer. When finished, select Done.")
              : t("受控 Chrome：登录期间即提供实时预览并自动匹配代理 IP 所在时区。", "Controlled Chrome: live previews and time matched to your IP are available during sign-in.")
          }
        >
          <Segmented<"plain" | "control">
            label={t("登录 Google 方式", "Sign in to Google with")}
            value={s.signInPlain ? "plain" : "control"}
            onChange={(v) => set({ signInPlain: v === "plain" })}
            options={[
              { value: "plain", label: t("普通 Chrome", "Plain Chrome") },
              { value: "control", label: t("受控 Chrome", "Controlled Chrome") },
            ]}
          />
        </Row>
        <Row
          label={t("工作中的 Chrome 收纳在应用内", "Keep working Chrome inside the app")}
          hint={
            s.parkChrome
              ? t("受控 Chrome 在屏幕外运行，你可以在应用内查看和操作；需要直接操作窗口时点击“弹出 Chrome”。用于登录的普通 Chrome 始终正常显示。", "Controlled Chrome opens off-screen, visible inside the app. Click Take Chrome out when you need to use it directly. Plain Chrome for sign-in always stays visible.")
              : t("受控 Chrome 以常规桌面窗口形式显示。", "Controlled Chrome appears in a normal window.")
          }
        >
          <Switch label={t("工作中的 Chrome 收纳在应用内", "Keep working Chrome inside the app")} checked={s.parkChrome} onChange={(v) => set({ parkChrome: v })} />
        </Row>
        <Row label={t("同时打开上限", "Maximum open at once")} hint={t("每个 Chrome 约占用 400–800 MB 内存。10 GB 内存设备建议设为 6–8。", "Each Chrome uses about 400–800 MB of RAM. For 10 GB RAM, choose 6–8.")}>
          <div className="inline-flex h-10 items-center rounded-full border border-line-strong bg-surface">
            <IconButton label={t("减少", "Decrease")} size="sm" variant="quiet" disabled={s.maxRunning <= 1 || busy === "save"} onClick={() => set({ maxRunning: s.maxRunning - 1 })}>
              −
            </IconButton>
            <span className="tabular w-10 text-center text-sm font-semibold text-ink" aria-live="polite">
              {s.maxRunning}
            </span>
            <IconButton label={t("增加", "Increase")} size="sm" variant="quiet" disabled={s.maxRunning >= MAX_RUNNING_LIMIT || busy === "save"} onClick={() => set({ maxRunning: s.maxRunning + 1 })}>
              +
            </IconButton>
          </div>
        </Row>
      </Section>
  );
}

function AutoTab({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const { api, busy, run, set } = useSettingsSave();
  const s = snap.settings;
  const env = snap.env;
  return (
      <Section icon={<Coins className="size-4" />} title={t("自动生成", "Automation")} desc={t("队列会在每个配置文件上依次执行任务，并在点击生成前先读取 Flow 页面报价。", "The queue runs jobs in order on each profile and checks Flow's price before generating.")}>
        <Row label={t("单次任务积分上限", "Credits cap per job")} hint={t("若 Flow 报价高于此值，任务会在生成前自动停止。Omni 4–15，Veo Lite 10，Fast 20，Quality 100（已乘以输出数量）。", "If Flow quotes more, the job stops before generating. Omni 4–15, Veo Lite 10, Fast 20, Quality 100 (multiplied by output count).")}>
          <Stepper value={s.jobCreditCap} min={0} max={1000} step={s.jobCreditCap >= 100 ? 10 : 1} unit={t("积分", "credits")} label={t("单次任务积分上限", "Credits cap per job")} disabled={busy === "save"} onChange={(v) => set({ jobCreditCap: v })} />
        </Row>
        <Row label={t("每日积分上限（每个配置文件）", "Daily credits cap (per profile)")} hint={t("0 = 无限制。按本机自然日统计。", "0 = unlimited. Uses this computer's calendar day.")}>
          <Stepper value={s.dailyCreditCap} min={0} max={100000} step={10} unit={t("积分", "credits")} zeroLabel={t("无限制", "unlimited")} label={t("每日积分上限", "Daily credits cap")} disabled={busy === "save"} onChange={(v) => set({ dailyCreditCap: v })} />
        </Row>
        <Row label={t("同时生成的配置文件数", "Profiles generating at once")} hint={t("同时提交生成任务的配置文件数量（每个配置文件一次一个任务），与打开的 Chrome 数量独立。", "Profiles submitting jobs at once (one job per profile). Separate from the number of open Chrome instances.")}>
          <Stepper value={s.maxConcurrent} min={1} max={20} step={1} unit={t("个配置文件", "profiles")} label={t("同时生成的配置文件数", "Profiles generating at once")} disabled={busy === "save"} onChange={(v) => set({ maxConcurrent: v })} />
        </Row>
        <Row label={t("每个配置文件并发任务数", "Jobs at once per profile")} hint={s.waitMode === "closed" ? t("当 Flow 接受上一个任务且 Chrome 关闭等待后，配置文件可继续接取下一任务。默认 1；调高会在同一 Google 账号上更频繁提交。", "A profile takes its next job once Flow accepts the previous one and Chrome closes to wait. Default: 1. Higher values submit jobs more frequently on the same Google account.") : t("仅在等待模式设为“关闭 Chrome”时生效；当前每个配置文件一次执行一个任务。", "Only applies with Close Chrome while waiting; currently one job per profile.")}>
          <Stepper value={s.jobsPerProfile ?? 1} min={1} max={4} step={1} unit={t("个任务", "jobs")} label={t("每个配置文件并发任务数", "Jobs at once per profile")} disabled={busy === "save" || s.waitMode !== "closed"} onChange={(v) => set({ jobsPerProfile: v })} />
        </Row>
        <Row label={t("每个工作项目的条目上限", "Items per working project")} hint={t("应用每天会新建一个 Flow 项目，或在条目达到此数量时提前新建 — 项目越精简，Flow 加载越快。", "A new Flow project is created daily, or sooner when it reaches this many app-created items. Smaller projects open faster.")}>
          <Stepper value={s.workItemsLimit} min={10} max={200} step={10} unit={t("项", "items")} label={t("每个工作项目的条目上限", "Items per working project")} disabled={busy === "save"} onChange={(v) => set({ workItemsLimit: v })} />
        </Row>
        <Row label={t("任务间隔休息", "Pause between jobs")} hint={t("每个配置文件在开始下一个任务前会等待此时长（±20%）。", "Each profile waits this long (±20%) before its next job.")}>
          <Segmented<number>
            label={t("任务间隔休息", "Pause between jobs")}
            value={[5, 10, 20, 40].includes(s.pacingSec) ? s.pacingSec : 10}
            onChange={(v) => set({ pacingSec: v })}
            options={[5, 10, 20, 40].map((v) => ({ value: v, label: t(`${v} 秒`, `${v} seconds`) }))}
          />
        </Row>
        <Row label={t("轮到任务时自动打开 Chrome", "Open Chrome automatically when needed")} hint={t("关闭后，仅已打开 Chrome 的配置文件会接取任务。", "When off, only profiles with Chrome open receive jobs.")}>
          <Switch label={t("轮到任务时自动打开 Chrome", "Open Chrome automatically when needed")} checked={s.autoStartChrome} onChange={(v) => set({ autoStartChrome: v })} />
        </Row>
        <Row label={t("任务完成后关闭 Chrome", "Close Chrome after its work")} hint={t("配置文件没有运行中或等待中的任务时，应用会在此时长后关闭其 Chrome 以释放内存，有新任务时再自动打开。正在查看画面或已弹出窗口时不会关闭。", "When a profile has no running or waiting jobs, the app closes its Chrome after this time to free memory, and reopens it when new work arrives. It never closes while you are viewing the screen or have taken Chrome out.")}>
          <Segmented<number>
            label={t("任务完成后关闭 Chrome", "Close Chrome after its work")}
            value={(CHROME_HOLD_OPTIONS as readonly number[]).includes(s.chromeHoldSec) ? s.chromeHoldSec : CHROME_HOLD_DEFAULT}
            onChange={(v) => set({ chromeHoldSec: v })}
            options={CHROME_HOLD_OPTIONS.map((v) => ({ value: v, label: v === 0 ? t("保持打开", "Keep open") : v < 60 ? t(`${v} 秒`, `${v} seconds`) : t(`${v / 60} 分钟`, `${v / 60} min`) }))}
          />
        </Row>
        <Row label={t("关闭闲置的 Chrome", "Close unused Chrome")} hint={t("手动打开的 Chrome 若在此时长内无任务且无人查看，应用会自动关闭它。", "A Chrome opened by hand with no work and nobody viewing it for this long is closed.")}>
          <Segmented<number>
            label={t("关闭闲置的 Chrome", "Close unused Chrome")}
            value={(CHROME_IDLE_OPTIONS as readonly number[]).includes(s.chromeIdleMin) ? s.chromeIdleMin : CHROME_IDLE_DEFAULT}
            onChange={(v) => set({ chromeIdleMin: v })}
            options={CHROME_IDLE_OPTIONS.map((v) => ({ value: v, label: v === 0 ? t("从不自动关闭", "Never") : t(`${v} 分钟`, `${v} min`) }))}
          />
        </Row>
        <Row label={t("Flow 生成视频期间", "While Flow generates video")} hint={s.waitMode === "full" ? t(WAIT_HINT.full.zh, WAIT_HINT.full.en) : `${t(WAIT_HINT[s.waitMode].zh, WAIT_HINT[s.waitMode].en)} ${t(lightScopeText())}`}>
          <Segmented<WaitMode>
            label={t("Flow 生成视频期间", "While Flow generates video")}
            value={s.waitMode}
            onChange={(v) => set({ waitMode: v })}
            options={[
              { value: "full", label: t("保持 Flow 打开", "Keep Flow open") },
              { value: "light", label: t("轻量休眠", "Light Chrome") },
              { value: "closed", label: t("关闭 Chrome", "Close Chrome") },
            ]}
          />
        </Row>
        <Row
          label={t("Flow 询问图片授权时自动同意", "Agree to Flow's image-rights question automatically")}
          hint={t(
            "上传参考图时，Flow 可能会询问你是否拥有该图片的使用权。开启：由应用自动确认 — 请仅使用你拥有权限的图片。关闭：配置文件会暂停等待你手动确认。",
            "When an input image is uploaded, Flow may ask whether you have the rights to use it. On: the app agrees for you — only use images you have the rights to. Off: the profile waits for you to answer.",
          )}
        >
          <Switch label={t("Flow 询问图片授权时自动同意", "Agree to Flow's image-rights question automatically")} checked={s.agreeImageRights !== false} onChange={(v) => set({ agreeImageRights: v })} />
        </Row>
        <Row
          label={t("去除图片和视频中的 Gemini 水印", "Remove the Gemini logo from images and videos")}
          hint={
            env.mode === "desktop" && !env.logoEngine
              ? t("当前应用版本未包含去水印引擎。", "This app build doesn't include the logo remover.")
              : t(
                  "图片或视频下载完成后，应用会直接在本机去除水印（0 积分），并始终保留原文件。若未检测到明显水印则保持原样。仅去除可见水印，Google 隐藏的 AI 标识仍会保留。",
                  "After an image or video downloads, the app removes the logo on this computer (0 credits). The original is always kept. If no clear logo is found, the file stays as is. Only the visible logo is removed; Google's hidden AI marker remains.",
                )
          }
        >
          <Switch label={t("去除图片和视频中的 Gemini 水印", "Remove the Gemini logo from images and videos")} checked={s.removeLogo} disabled={busy === "save" || (env.mode === "desktop" && !env.logoEngine)} onChange={(v) => set({ removeLogo: v })} />
        </Row>
        <Row label={t("成品保存文件夹", "Save folder")} hint={env.libraryDir ?? t("默认：文档\\Flow Studio", "Default: Documents\\Flow Studio")}>
          <div className="flex items-center gap-2">
            {api.pickLibraryDir && (
              <Button size="sm" variant="secondary" onClick={() => void run("libpick", async () => (await api.pickLibraryDir?.()) ?? null)}>
                {t("更改文件夹", "Change folder")}
              </Button>
            )}
            {api.openLibrary && (
              <Button size="sm" variant="ghost" onClick={() => void run("lib", () => api.openLibrary!())}>
                {t("打开", "Open")}
              </Button>
            )}
          </div>
        </Row>
      </Section>
  );
}

function GeneralTab({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const { api, run, set } = useSettingsSave();
  const locale = useStudioLocale();
  const setLocale = useSetStudioLocale();
  const s = snap.settings;
  const env = snap.env;
  return (
    <>
      <Section icon={<Info className="size-4" />} title={t("语言", "Language")}>
        <Row label={t("语言", "Language")} hint={t("切换应用界面语言。你的配置文件名称、提示词和成品均保持不变。", "Changes the app's interface language. Your profile names, prompts and results stay as they are.")}>
          <Segmented<"zh" | "en"> label={t("语言", "Language")} value={locale} onChange={setLocale} options={[{ value: "zh", label: "中文" }, { value: "en", label: "English" }]} />
        </Row>
      </Section>
      <Section icon={<Gauge className="size-4" />} title={t("实时预览画面", "Live previews")} desc={t("定时抓取已打开标签页的截图，方便同时查看多个配置文件。拉长间隔可降低资源占用。", "Snapshots of open tabs let you view multiple profiles at once. Less frequent updates reduce load.")}>
        <Row label={t("刷新频率", "Update every")}>
          <Segmented<ThumbInterval>
            label={t("画面刷新频率", "Preview update frequency")}
            value={s.thumbIntervalSec}
            onChange={(v) => set({ thumbIntervalSec: v })}
            options={[
              { value: 2, label: t("2 秒", "2 seconds") },
              { value: 5, label: t("5 秒", "5 seconds") },
              { value: 10, label: t("10 秒", "10 seconds") },
              { value: 0, label: t("关闭", "Off") },
            ]}
          />
        </Row>
      </Section>

      <Section icon={<Sparkles className="size-4" />} title={t("外观", "Appearance")} desc={t("无独立显卡的虚拟机或远程桌面建议选择“轻量”或“纯色”以获得更流畅的体验。", "For virtual machines or RDP without a graphics card, choose Light or Flat for smoother performance.")}>
        <Row label={t("毛玻璃效果", "Frosted glass")}>
          <Segmented<GlassMode>
            label={t("毛玻璃效果", "Frosted glass")}
            value={s.glass}
            onChange={(v) => set({ glass: v })}
            options={[
              { value: "full", label: t("完整", "Full") },
              { value: "light", label: t("轻量", "Light") },
              { value: "solid", label: t("纯色", "Flat") },
            ]}
          />
        </Row>
      </Section>

      <Section icon={<LockKeyhole className="size-4" />} title={t("数据与安全", "Data and security")}>
        <ul className="flex flex-col gap-2 text-[13px] leading-relaxed text-ink-2">
          <li>{t("• 代理密码使用此电脑的 Windows 系统密钥加密存储。", "• Proxy passwords are encrypted using this computer's Windows key.")} {env.vault.available ? <Pill tone="ok">{t("正常启用", "Active")}</Pill> : <Pill tone="bad">{t("不可用 — 已禁止保存带密码的代理", "Unavailable — password-protected proxies are blocked")}</Pill>}</li>
          <li>{t("• 应用不保存 Google 密码或 2FA 验证码；请直接在各配置文件的 Chrome 中登录。", "• Your Google passwords and 2FA codes are not stored. Sign in directly in each profile's Chrome.")}</li>
          <li>{t("• Cookie 和浏览记录仅保存在各配置文件独立目录中，应用绝不向外发送；Chrome 仍像手动打开时一样与 Google 通信。", "• Cookies and history stay in each profile's own folder. The app never sends them anywhere; Chrome still uses them with Google, as when you open Chrome yourself.")}</li>
          <li>{t("• 若代理连接失败，Chrome 不会启动或加载网页 — 绝不会自动回退到本机真实 IP。", "• If a proxy fails, Chrome won't open or load pages — it never falls back to your real IP.")}</li>
        </ul>
        {(env.dataDir || api.openDataDir) && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-tile bg-canvas-deep/60 px-3.5 py-2.5">
            <FolderOpen className="size-4 text-ink-2" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink-2">{env.dataDir}</span>
            {api.openDataDir && (
              <Button size="sm" variant="secondary" onClick={() => void run("dir", () => api.openDataDir!())}>
                {t("打开文件夹", "Open folder")}
              </Button>
            )}
          </div>
        )}
      </Section>
    </>
  );
}

function AboutTab({ snap, onOpenApi }: { snap: Snapshot; onOpenApi: () => void }) {
  const t = useStudioText();
  const env = snap.env;
  return (
    <>
    <MakerCard />
    <Section icon={<Info className="size-4" />} title={t("关于", "About")} desc={t("Flow Studio 在这台 Windows 电脑上管理多个 Google Flow 账号，每个账号使用独立的真实 Chrome 和专属代理。", "Flow Studio manages multiple Google Flow accounts on this Windows computer, each with real Chrome and its own proxy.")}>
      <Row label={t("版本", "Version")}>
        <span className="flex items-center gap-2 text-sm text-ink">
          <Cpu className="size-4 text-ink-3" aria-hidden />
          Flow Studio {env.version} · {env.mode === "demo" ? t("网页预览版（示例数据）", "web preview (sample data)") : env.platform}
        </span>
      </Row>
      <Row label={t("生成图片/视频", "Generate images/videos")} hint={t("应用像真实用户一样操作 Flow 界面，并在点击生成前实时读取当前积分报价。", "The app uses Flow's interface just like you do, checking the current price right before generating.")}>
        <Pill tone="brand">{t("通过 Flow 界面", "Through Flow's interface")}</Pill>
      </Row>
      <Row label={t("面向 AI Agent", "For AI agents")} hint={t("仅限本机的 REST + MCP 接口，按应用分配独立密钥、每日积分上限与调用日志。", "Local-only REST + MCP, separate keys for each app, daily credits caps, and call logs.")}>
        <Button size="sm" variant="secondary" icon={<Bot className="size-3.5" aria-hidden />} onClick={onOpenApi}>
          {t("打开 API 与 Agent 标签页", "Open the API & agent tab")}
        </Button>
      </Row>
    </Section>
    </>
  );
}

function Section({ icon, title, desc, children }: { icon: ReactNode; title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="glass-card rounded-panel p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-ink">
        <span className="flex size-7 items-center justify-center rounded-full bg-brand-soft text-brand-ink" aria-hidden>
          {icon}
        </span>
        {title}
      </h2>
      {desc && <p className="mt-1 text-[13px] text-ink-2">{desc}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Stepper({ value, min, max, step, unit, zeroLabel, label, disabled, onChange }: { value: number; min: number; max: number; step: number; unit: string; zeroLabel?: string; label: string; disabled?: boolean; onChange: (v: number) => void }) {
  const t = useStudioText();
  return (
    <div className="inline-flex h-10 items-center rounded-full border border-line-strong bg-surface" role="group" aria-label={label}>
      <IconButton label={t("减少", "Decrease")} size="sm" variant="quiet" disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        −
      </IconButton>
      <span className="tabular min-w-[110px] px-1 text-center text-sm font-semibold text-ink" aria-live="polite">
        {value === 0 && zeroLabel ? zeroLabel : `${value.toLocaleString("en-US")} ${unit}`}
      </span>
      <IconButton label={t("增加", "Increase")} size="sm" variant="quiet" disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        +
      </IconButton>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink">{label}</div>
        {hint && <div className="mt-0.5 max-w-[440px] [overflow-wrap:anywhere] text-[12px] leading-snug text-ink-3">{hint}</div>}
      </div>
      {children}
    </div>
  );
}
