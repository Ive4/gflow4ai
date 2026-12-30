/**
 * Settings → API & agent → Remote access (docs/build-2.3 AC-RMT-01/14/15, AC-OAU-06): the tunnel mode switch,
 * own-domain form (token stored encrypted, never shown back), live status, ready-to-paste connections and the
 * list of OAuth-connected apps. The same screen runs on the web preview with sample data.
 */
import { AlertTriangle, BookOpen, Cloud, Globe, Link2, RotateCw, Unplug } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { StudioError, type OAuthGrantView, type RemoteInput, type RemoteMode, type Snapshot } from "../../api";
import { errorMessage, toast, useAction, useApi, useNow } from "../../context";
import { SCOPE_LABEL } from "../../domain/apiRules";
import { relativeTime } from "../../domain/format";
import { REMOTE_MODE_HINT, REMOTE_MODE_LABEL, REMOTE_STATE_LABEL, remoteClientSnippets, TUNNEL_RESTART_DELAYS_SEC } from "../../domain/remote";
import { useNav } from "../../nav";
import { useStudioLocale, useStudioText } from "../../ui/Locale";
import { Button, cx, Dialog, Field, Pill, Segmented, TextArea, TextInput } from "../../ui/primitives";
import { Card, CopyButton } from "./apiParts";

type FieldErrors = Partial<Record<"hostname" | "token" | "port" | "mode", string>>;

export function RemoteCard({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const nav = useNav();
  const now = useNow(15_000);
  const r = snap.api.remote;
  const [mode, setMode] = useState<RemoteMode>(r.mode);
  const [host, setHost] = useState(r.hostname ?? "");
  const [token, setToken] = useState("");
  const [replacing, setReplacing] = useState(!r.hasToken);
  const [port, setPort] = useState(String(r.port));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState<string | null>(null);
  const hostId = useId();
  const tokenId = useId();
  const portId = useId();
  useEffect(() => setMode(r.mode), [r.mode]);
  useEffect(() => setPort(String(r.port)), [r.port]);
  useEffect(() => setReplacing(!r.hasToken), [r.hasToken]);
  useEffect(() => {
    if (r.hostname) setHost(r.hostname);
  }, [r.hostname]);

  const apply = async (key: string, input: RemoteInput, ok?: string) => {
    setBusy(key);
    setErrors({});
    try {
      await api.setRemoteAccess(input);
      setToken("");
      if (ok) toast({ tone: "ok", title: ok });
      return true;
    } catch (e) {
      if (e instanceof StudioError && e.fields) setErrors(Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, t(String(v))])) as FieldErrors);
      toast({ tone: "bad", title: t("无法保存远程访问设置", "Could not save remote access"), body: t(errorMessage(e)) }, 6000);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const pick = (m: RemoteMode) => {
    setErrors({});
    if (m === "named") {
      setMode("named");
      return;
    }
    setMode(m);
    void apply("mode", { mode: m }, m === "off" ? t("已关闭远程访问", "Remote access turned off") : t("正在打开 Cloudflare 临时链接…", "Opening a Cloudflare quick link…")).then((done) => {
      if (!done) setMode(r.mode);
    });
  };

  const retry = () => {
    setBusy("retry");
    api
      .retryRemote()
      .catch((e) => toast({ tone: "bad", title: t("无法重试", "Could not retry"), body: t(errorMessage(e)) }, 6000))
      .finally(() => setBusy(null));
  };

  const saveNamed = () =>
    void apply("named", { mode: "named", hostname: host, ...(token.trim() ? { token } : {}) }, t("已保存自定义域名 — 正在连接", "Own domain saved — connecting"));

  const portNum = Number(port);
  const showStatus = r.mode !== "off";
  const tone = r.simulated ? "warn" : r.state === "online" ? "ok" : r.state === "error" ? "bad" : r.state === "off" ? "idle" : "live";
  const statusPill = (
    <div className="flex flex-wrap items-center gap-2">
      {r.simulated && <Pill tone="warn">{t("网页预览 — 未建立真实连接", "Preview — no real connection")}</Pill>}
      <Pill tone={r.simulated ? "idle" : tone} pulse={!r.simulated && ["downloading", "starting", "verifying", "retrying"].includes(r.state)}>
        {t(REMOTE_STATE_LABEL[r.state])}
      </Pill>
    </div>
  );

  return (
    <Card
      icon={<Globe className="size-4" />}
      title={t("远程访问", "Remote access")}
      desc={t(
        "让云端 Agent（Claude.ai、ChatGPT、n8n Cloud、Make 等）通过 Cloudflare 安全隧道调用本应用。无需向公网开放任何端口；所有任务仍在你的这台 Windows 电脑上运行。",
        "Let cloud agents — Claude.ai, ChatGPT, n8n cloud, Make… — call the app through Cloudflare's secure connection. No port is opened to the Internet; all work still runs on this Windows computer.",
      )}
      aside={statusPill}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label={t("远程访问模式", "Remote access mode")}
            value={mode}
            onChange={pick}
            options={(["off", "quick", "named"] as const).map((m) => ({ value: m, label: t(REMOTE_MODE_LABEL[m]), icon: m === "off" ? undefined : m === "quick" ? <Cloud className="size-3.5" aria-hidden /> : <Globe className="size-3.5" aria-hidden />, disabled: !!busy }))}
          />
          <p className="min-w-[220px] flex-1 text-[12.5px] leading-snug text-ink-2">{t(REMOTE_MODE_HINT[mode])}</p>
        </div>

        {mode === "named" && (
          <div className="flex flex-col gap-4 rounded-tile border border-line bg-surface/60 p-4">
            <Field label={t("公网域名", "Public domain")} htmlFor={hostId} error={errors.hostname} hint={t("你在 Cloudflare 中为本应用创建的子域名，例如 flow.yourdomain.com。", "The subdomain you created for the app in Cloudflare, e.g. flow.yourdomain.com.")}>
              <TextInput id={hostId} value={host} placeholder="flow.example.com" autoComplete="off" spellCheck={false} invalid={!!errors.hostname} onChange={(e) => setHost(e.target.value)} />
            </Field>
            {r.hasToken && !replacing ? (
              <Field label={t("隧道 Token", "Tunnel token")} error={errors.token}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-11 min-w-[220px] flex-1 items-center gap-2 rounded-field border border-line bg-ok-soft/40 px-3.5 text-[13px] text-ink">
                    <span className="size-1.5 rounded-full bg-ok" aria-hidden />
                    {t("已加密保存在本机", "Stored encrypted on this computer")} · {t("隧道", "tunnel")} <span className="font-mono">{r.tokenHint}…</span>
                  </span>
                  <Button size="md" variant="secondary" onClick={() => setReplacing(true)}>
                    {t("更换 Token", "Replace token")}
                  </Button>
                  <Button size="md" variant="ghost" className="text-bad-ink hover:bg-bad-soft" loading={busy === "clear"} onClick={() => void apply("clear", { mode: "off", clearToken: true }, t("已移除 Token 并关闭远程访问", "Token removed and remote access turned off"))}>
                    {t("移除 Token", "Remove token")}
                  </Button>
                </div>
              </Field>
            ) : (
              <Field
                label={t("隧道 Token", "Tunnel token")}
                htmlFor={tokenId}
                error={errors.token}
                hint={t("粘贴 Token，或直接粘贴 Cloudflare 给出的完整安装命令 — 应用会自动提取其中的 Token。Token 仅加密存储在本机且不再显示。", "Paste the token, or the whole install command Cloudflare shows — the app picks the token out of it. It is stored encrypted on this computer only and never shown again.")}
              >
                <TextArea id={tokenId} rows={3} value={token} autoComplete="off" spellCheck={false} className="font-mono text-[12px]" placeholder="eyJhIjoi…" invalid={!!errors.token} onChange={(e) => setToken(e.target.value)} />
              </Field>
            )}
            {!r.vaultAvailable && (
              <p className="flex items-start gap-2 rounded-tile bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn-ink" role="alert">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t("此电脑未启用 Windows 加密服务，因此无法保存 Token", "Windows encryption is not available on this computer, so the token cannot be stored")}
              </p>
            )}
            <div className="rounded-tile bg-canvas-deep/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-2">
              <p className="font-medium text-ink">{t("在 Cloudflare 中配置一次：", "In Cloudflare (once):")}</p>
              <ol className="mt-1 list-decimal pl-5">
                <li>{t("进入 Zero Trust › Networks › Tunnels › Create a tunnel › Cloudflared，命名并复制 Token。", "Zero Trust › Networks › Tunnels › Create a tunnel › Cloudflared, name it and copy the token.")}</li>
                <li>
                  {t("Public Hostname 填上方域名 · Service 选 HTTP，地址填", "Public Hostname: the domain above · Service: HTTP")} <span className="font-mono text-ink">127.0.0.1:{r.port}</span>.
                </li>
                <li>{t("无需手动安装 cloudflared 或运行命令 — 应用启动时会自动运行隧道。", "No need to install cloudflared or run commands — the app runs the tunnel itself.")}</li>
              </ol>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" loading={busy === "named"} disabled={!host.trim() || (!r.hasToken && !token.trim()) || (replacing && r.hasToken && !token.trim() && r.mode === "named" && host.trim() === r.hostname)} onClick={saveNamed}>
                {r.mode === "named" ? t("保存更改", "Save changes") : t("保存并连接", "Save and connect")}
              </Button>
              {r.mode !== "named" && (
                <Button variant="ghost" onClick={() => setMode(r.mode)}>
                  {t("取消", "Cancel")}
                </Button>
              )}
              {replacing && r.hasToken && (
                <Button variant="ghost" onClick={() => (setReplacing(false), setToken(""))}>
                  {t("保留当前 Token", "Keep current token")}
                </Button>
              )}
            </div>
          </div>
        )}

        {showStatus && <StatusPanel snap={snap} now={now} onRetry={retry} retrying={busy === "retry"} />}

        {r.mode !== "off" && r.url && r.state === "online" && <ConnectBlock base={r.url} quick={r.mode === "quick"} />}

        <details className="group rounded-tile border border-line px-4 py-2.5 text-[13px]">
          <summary className="cursor-pointer select-none font-medium text-ink-2 marker:text-ink-3">
            {t("高级", "Advanced")} · {t("接收端口", "receiving port")} <span className="tabular">{r.port}</span> · cloudflared {r.tunnelVersion}
          </summary>
          <div className="mt-3 flex flex-wrap items-end gap-3 pb-1.5">
            <div className="w-36">
              <Field label={t("远程接收端口", "Remote receiving port")} htmlFor={portId} error={errors.port}>
                <TextInput id={portId} inputMode="numeric" value={port} invalid={!!errors.port} onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, "").slice(0, 5))} />
              </Field>
            </div>
            <Button variant="secondary" disabled={!port || port === String(r.port)} loading={busy === "port"} onClick={() => void apply("port", { mode: r.mode, port: portNum }, t(`接收端口已更改为 ${portNum}`, `Receiving port changed to ${portNum}`))}>
              {t("更改端口", "Change port")}
            </Button>
            <p className="min-w-[220px] flex-1 pb-2.5 text-[12px] leading-snug text-ink-3">
              {t(
                "隧道将请求转发到的本机端口（仅监听 127.0.0.1，且不同于 API 端口）。连接器使用官方 cloudflared，锁定版本并在每次启动前校验 SHA-256。",
                "The local port the tunnel forwards to (127.0.0.1 only, not the API port). The connector is the official cloudflared, pinned and SHA-256 checked before every start.",
              )}
            </p>
          </div>
        </details>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-snug text-ink-3">
          <span>{t("只有开启“远程使用”的密钥才能通过此地址调用；远程调用不支持读取本机文件路径。", "Only keys with “Remote use” on work at this address; remote calls cannot use file paths on this computer.")}</span>
          <button type="button" className="inline-flex items-center gap-1 font-medium text-brand-ink hover:underline" onClick={() => nav.openGuide("remote-access")}>
            <BookOpen className="size-3.5" aria-hidden />
            {t("阅读使用指南", "Read the guide")}
          </button>
        </p>
      </div>
    </Card>
  );
}

function StatusPanel({ snap, now, onRetry, retrying }: { snap: Snapshot; now: number; onRetry: () => void; retrying: boolean }) {
  const t = useStudioText();
  const { busy, run } = useAction();
  const api = useApi();
  const r = snap.api.remote;
  const msg = r.error ? t(r.error.replace("<接收端口>", String(r.port))) : null;
  return (
    <div className={cx("flex flex-col gap-2.5 rounded-tile px-4 py-3", r.state === "error" ? "bg-bad-soft" : r.state === "online" ? "bg-ok-soft/60" : "bg-ink/4")} aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <span className={cx("font-medium", r.state === "error" ? "text-bad-ink" : r.state === "online" ? "text-ok-ink" : "text-ink")}>{t(REMOTE_STATE_LABEL[r.state])}</span>
        {r.state === "retrying" && r.attempt > 0 && (
          <span className="tabular text-ink-2">
            {t("第", "attempt ")} {r.attempt}/{TUNNEL_RESTART_DELAYS_SEC.length}{t(" 次重试", "")}
          </span>
        )}
        {r.since && <span className="text-ink-3">{t(relativeTime(r.since, now))}</span>}
        <span className="flex-1" />
        {r.state === "waiting_api" && (
          <Button size="sm" variant="primary" loading={busy === "api"} onClick={() => void run("api", () => api.setApiServer({ enabled: true, port: snap.api.port }), t("API 服务器已启动", "API server started"))}>
            {t("启动 API 服务器", "Start API server")}
          </Button>
        )}
        {(r.state === "error" || r.state === "retrying") && (
          <Button size="sm" variant="secondary" icon={<RotateCw className="size-3.5" aria-hidden />} loading={retrying} onClick={onRetry}>
            {t("重试", "Try again")}
          </Button>
        )}
      </div>
      {r.state === "downloading" && (
        <div className="h-1.5 overflow-hidden rounded-full bg-ink/8" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((r.progress ?? 0) * 100)} aria-label={t("正在下载连接器", "Downloading the connector")}>
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${Math.round((r.progress ?? 0) * 100)}%` }} />
        </div>
      )}
      {msg && r.state !== "online" && (
        <p className={cx("text-[13px] leading-snug", r.state === "error" ? "text-bad-ink" : "text-ink-2")} role={r.state === "error" ? "alert" : undefined}>
          {msg}
        </p>
      )}
      {r.url && r.state !== "online" && r.state !== "error" && (
        <p className="font-mono text-[12px] text-ink-3">{r.url}</p>
      )}
    </div>
  );
}

type ClientTab = "oauth" | "claudeCode" | "json" | "codex" | "curl";

function ConnectBlock({ base, quick }: { base: string; quick: boolean }) {
  const t = useStudioText();
  const s = remoteClientSnippets(base);
  const [tab, setTab] = useState<ClientTab>("oauth");
  const code = tab === "claudeCode" ? s.claudeCode : tab === "json" ? s.json : tab === "codex" ? s.codex : tab === "curl" ? s.curl : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2.5">
        <AddressRow label={t("公网地址", "Public address")} value={base} />
        <AddressRow label={t("MCP 地址", "MCP address")} value={s.mcpUrl} />
      </div>
      {quick && (
        <p className="flex items-start gap-2 rounded-tile bg-warn-soft px-3.5 py-2.5 text-[12.5px] leading-snug text-warn-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("临时链接每次重启或重新打开应用都会变更 — 请同步更新 Agent 中的地址。使用自定义域名可获得固定地址。", "A quick link changes every time it restarts or the app reopens — update it in your agent. Use your own domain for a fixed address.")}
        </p>
      )}
      <div className="flex flex-col gap-2.5 rounded-tile border border-line p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <Link2 className="size-4 text-brand-ink" aria-hidden />
            {t("连接 Agent", "Connect an agent")}
          </span>
          <Segmented
            size="sm"
            label={t("连接方式", "Connection type")}
            value={tab}
            onChange={setTab}
            options={[
              { value: "oauth", label: "Claude.ai · ChatGPT" },
              { value: "claudeCode", label: "Claude Code" },
              { value: "json", label: "Cursor · JSON" },
              { value: "codex", label: "Codex" },
              { value: "curl", label: "n8n · curl" },
            ]}
          />
        </div>
        {tab === "oauth" ? (
          <ol className="list-decimal pl-5 text-[13px] leading-relaxed text-ink-2">
            <li>{t("在 Agent 中添加“custom connector”/ 远程 MCP，并粘贴上方的 MCP 地址（无需填写 client ID）。", "In the agent, add a “custom connector” / remote MCP and paste the MCP address above (no client ID needed).")}</li>
            <li>{t("浏览器会打开“GFlow4AI · 连接 Agent”页面：粘贴一个已开启“远程使用”的密钥，然后点击“允许”。", "Your browser opens “GFlow4AI · Connect agent”: paste a key with Remote use on, then click Allow.")}</li>
            <li>{t("该连接会继承对应密钥的权限与积分上限，显示在下方“已连接的应用”列表中，可随时断开。", "The connection gets exactly that key's permissions and credit cap, appears under Connected apps below and can be disconnected any time.")}</li>
          </ol>
        ) : (
          <>
            <pre className="scroll-area max-h-48 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink">{code}</pre>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={code!} />
              <span className="text-[12px] text-ink-3">{t("请将 fsk_… 替换为已开启“远程使用”的密钥。", "Replace fsk_… with a key that has Remote use on.")}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AddressRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-[12px] font-medium text-ink-2">{label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <code className="flex h-10 min-w-0 flex-1 select-all items-center overflow-x-auto whitespace-nowrap rounded-field border border-line-strong bg-surface px-3 font-mono text-[12.5px] text-ink">{value}</code>
        <CopyButton text={value} />
      </div>
    </div>
  );
}

// ───────────── connected apps ─────────────

export function ConnectedAppsCard({ grants }: { grants: OAuthGrantView[] }) {
  const locale = useStudioLocale();
  const dateLocale = locale === "en" ? "en-US" : "zh-CN";
  const t = useStudioText();
  const now = useNow(30_000);
  const [revoking, setRevoking] = useState<OAuthGrantView | null>(null);
  return (
    <Card
      icon={<Unplug className="size-4" />}
      title={t("已连接的应用", "Connected apps")}
      desc={t("通过远程地址使用 OAuth 授权登录的 Agent。每个连接沿用所粘贴密钥的权限与积分上限；吊销密钥也会同步断开连接。", "Agents that signed in with OAuth through the remote address. Each uses the pasted key's permissions and credit cap; revoking the key disconnects it too.")}
    >
      {grants.length === 0 ? (
        <div className="rounded-tile border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-2">{t("暂无已连接的应用。Claude.ai 或 ChatGPT 完成连接后会显示在这里。", "No apps connected yet. When Claude.ai or ChatGPT connect, they appear here.")}</div>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-tile border border-line" aria-label={t("已连接的应用", "Connected apps")}>
          {grants.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 text-[13px]">
              <div className="min-w-[180px] flex-1">
                <div className="font-medium text-ink">{g.clientName}</div>
                <div className="text-[12px] text-ink-3">
                  {g.redirectHost} · {t("密钥", "key")} “{g.keyName}” · {g.scopes.map((s) => t(SCOPE_LABEL[s])).join(", ")}
                </div>
              </div>
              <div className="text-[12px] text-ink-2" title={new Date(g.createdAt).toLocaleString(dateLocale)}>
                {g.lastUsedAt ? `${t("上次使用：", "used ")} ${t(relativeTime(g.lastUsedAt, now))}` : t("尚未使用", "not used yet")}
              </div>
              <Button size="sm" variant="ghost" className="text-bad-ink hover:bg-bad-soft" onClick={() => setRevoking(g)}>
                {t("断开连接", "Disconnect")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <RevokeGrantDialog grant={revoking} onClose={() => setRevoking(null)} />
    </Card>
  );
}

function RevokeGrantDialog({ grant, onClose }: { grant: OAuthGrantView | null; onClose: () => void }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  return (
    <Dialog
      open={!!grant}
      onClose={onClose}
      width={480}
      title={grant ? t(`断开“${grant.clientName}”的连接？`, `Disconnect “${grant.clientName}”?`) : ""}
      description={t("该应用在下一次调用时将立即被拒绝，需要重新登录授权。密钥本身仍可用于其他连接。", "The app is refused on its next call and must sign in again. The key keeps working for other connections.")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("保留", "Keep")}
          </Button>
          <Button variant="danger" loading={busy === "grant"} onClick={() => void run("grant", () => api.revokeOAuthGrant(grant!.id), t("已断开连接", "Disconnected")).then(onClose)}>
            {t("断开连接", "Disconnect")}
          </Button>
        </>
      }
    />
  );
}
