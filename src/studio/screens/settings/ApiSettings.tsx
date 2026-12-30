import { useStudioText, useStudioLocale } from "../../ui/Locale";
/**
 * Settings → API & agent (S09, AC-API-01/04/15, AC-MCP-05): the loopback server switch and port, API keys
 * (the full key is shown once), the MCP client config, the agent guide and the call log.
 */
import { Globe, FileText, KeyRound, Plus, RefreshCw, Server, ShieldCheck, Terminal } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { StudioError, type ApiAuditView, type ApiKeyView, type NewApiKey, type Snapshot } from "../../api";
import { errorMessage, toast, useAction, useApi, useNow } from "../../context";
import { API_DAILY_CAP_MAX, API_KEY_NAME_MAX, API_SCOPES, apiBaseUrl, checkPort, maskedKey, mcpClientConfig, mcpStdioConfig, SCOPE_HINT, SCOPE_LABEL, type ApiScope } from "../../domain/apiRules";
import { agentGuideMarkdown } from "../../domain/agentGuide";
import { clockTime, relativeTime } from "../../domain/format";
import { remoteClientSnippets } from "../../domain/remote";
import { downloadText } from "../../ui/copyText";
import { Button, cx, Dialog, Field, IconButton, Pill, Segmented, Skeleton, Switch, TextInput } from "../../ui/primitives";
import { Card, CopyButton } from "./apiParts";
import { ConnectedAppsCard, RemoteCard } from "./RemoteAccess";

export function ApiSettings({ snap }: { snap: Snapshot }) {
  const v = snap.api;
  const [created, setCreated] = useState<NewApiKey | null>(null);
  return (
    <div className="flex flex-col gap-6">
      <ServerCard snap={snap} />
      <RemoteCard snap={snap} />
      <KeysCard keys={v.keys} onCreated={setCreated} />
      {(v.remote.mode !== "off" || v.grants.length > 0) && <ConnectedAppsCard grants={v.grants} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <McpCard port={v.port} mcpStdioPath={snap.env.mcpStdioPath} />
        <AuditCard keysVersion={v.keys.map((k) => `${k.id}:${k.lastUsedAt ?? 0}:${k.revokedAt ?? 0}`).join("|")} />
      </div>
      <RevealDialog created={created} port={v.port} mcpStdioPath={snap.env.mcpStdioPath} remoteUrl={v.remote.state === "online" ? v.remote.url : null} onClose={() => setCreated(null)} />
    </div>
  );
}

// ───────────── server ─────────────

function ServerCard({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const v = snap.api;
  const [port, setPort] = useState(String(v.port));
  const portId = useId();
  useEffect(() => setPort(String(v.port)), [v.port]);
  const portNum = Number(port);
  const portError = port.trim() === "" ? t("请输入端口号", "Enter a port number") : checkPort(Number.isFinite(portNum) ? portNum : NaN);
  const url = apiBaseUrl(v.port);
  const status = v.simulated ? (
    <Pill tone="warn">{t("网页预览 — 未打开真实端口", "Preview — no real port opened")}</Pill>
  ) : v.listening ? (
    <Pill tone="ok">{t("运行中 · 仅限本机", "Running · this computer only")}</Pill>
  ) : v.enabled && v.error ? (
    <Pill tone="bad">{t("无法启动", "Could not start")}</Pill>
  ) : (
    <Pill tone="idle">{t("已关闭", "Off")}</Pill>
  );
  const apply = (enabled: boolean, p: number) => {
    const ok = enabled ? t(`API 服务器正在监听 ${apiBaseUrl(p)}`, `API server listening at ${apiBaseUrl(p)}`) : v.enabled ? t("API 服务器已停止", "API server stopped") : t(`已保存端口 ${p} — 打开开关即可启动服务器`, `Port ${p} saved — turn on the switch to start the server`);
    void run("server", () => api.setApiServer({ enabled, port: p }), ok);
  };

  return (
    <Card
      icon={<Server className="size-4" />}
      title={t("本机 API 服务器", "Local API server")}
      desc={t("允许本机应用（n8n、Claude Desktop、脚本等）调用 Flow Studio 生成图片/视频。", "Let apps on this computer (n8n, Claude Desktop, scripts…) call Flow Studio to generate images/videos.")}
      aside={<Switch label={t("启用 API 服务器", "Enable API server")} checked={v.enabled} disabled={busy === "server"} onChange={(on) => apply(on, v.port)} />}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-11 min-w-[240px] flex-1 items-center rounded-field border border-line-strong bg-surface px-3.5 font-mono text-[13px] text-ink" aria-label={t("API 服务器地址", "API server address")}>
          {url}
        </div>
        <CopyButton text={url} size="md" />
        {status}
      </div>
      {v.enabled && v.error && (
        <p className="mt-3 rounded-tile bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad-ink" role="alert">
          {t(v.error)}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
        <div className="w-36">
          <Field label={t("端口", "Port")} htmlFor={portId} error={port !== String(v.port) ? portError ? t(portError) : null : null}>
            <TextInput id={portId} inputMode="numeric" value={port} invalid={!!portError && port !== String(v.port)} onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, "").slice(0, 5))} />
          </Field>
        </div>
        <Button variant="secondary" disabled={!!portError || port === String(v.port)} loading={busy === "server"} onClick={() => apply(v.enabled, portNum)}>
          {t("更改端口", "Change port")}
        </Button>
        <p className="min-w-[220px] flex-1 pb-2.5 text-[12px] leading-snug text-ink-3">{t("默认 47831。仅监听 127.0.0.1 · 拒绝来自网页的请求（Origin 头）· 不暴露给局域网或公网。", "Default: 47831. Listens only on 127.0.0.1 · rejects websites (Origin header) · not exposed to LAN or Internet.")}</p>
      </div>
    </Card>
  );
}

// ───────────── keys ─────────────

function KeysCard({ keys, onCreated }: { keys: ApiKeyView[]; onCreated: (k: NewApiKey) => void }) {
  const locale = useStudioLocale();
  const dateLocale = locale === "en" ? "en-US" : "zh-CN";
  const t = useStudioText();
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeyView | null>(null);
  const now = useNow(30_000);
  const active = keys.filter((k) => k.revokedAt === null).length;
  return (
    <Card
      icon={<KeyRound className="size-4" />}
      title={t("API 密钥", "API keys")}
      desc={t("每个应用分配独立密钥：密钥仅可见自己创建的任务，支持单独设置每日积分上限并随时吊销。", "One key per app: each key sees only its own jobs, with a separate daily credits cap and revocation.")}
      aside={
        <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)}>
          {t("创建密钥", "Create key")}
        </Button>
      }
    >
      {keys.length === 0 ? (
        <div className="rounded-tile border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-2">{t("暂无密钥。请为每个应用创建独立密钥，方便按需单独吊销。", "No keys yet. Create one per app so you can revoke each separately.")}</div>
      ) : (
        <div className="scroll-area -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-[13px]">
            <caption className="sr-only">{t(`API 密钥（${active} 个启用中）`, `API keys (${active} active)`)}</caption>
            <thead>
              <tr className="text-[12px] text-ink-3">
                {[t("名称", "Name"), t("密钥", "Key"), t("权限", "Permissions"), t("使用上限", "Usage cap"), t("远程", "Remote"), t("上次使用", "Last used"), ""].map((h, i) => (
                  <th key={i} scope="col" className="border-b border-line bg-ink/3 px-3 py-2 font-medium first:rounded-l-tile last:rounded-r-tile">
                    {h || <span className="sr-only">{t("操作", "Actions")}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => {
                const revoked = k.revokedAt !== null;
                return (
                  <tr key={k.id} className={cx(revoked && "text-ink-3")}>
                    <td className="border-b border-line px-3 py-3 font-medium text-ink">
                      <span className={cx(revoked && "text-ink-3 line-through decoration-ink-3/50")}>{k.name}</span>
                    </td>
                    <td className="border-b border-line px-3 py-3 font-mono text-[12.5px]">{maskedKey(k.prefix)}</td>
                    <td className="border-b border-line px-3 py-3">{k.scopes.map((s) => t(SCOPE_LABEL[s])).join(", ")}</td>
                    <td className="tabular border-b border-line px-3 py-3">{k.dailyCap > 0 ? t(`${k.spentToday.toLocaleString("en-US")}/${k.dailyCap.toLocaleString("en-US")} 积分/天`, `${k.spentToday.toLocaleString("en-US")}/${k.dailyCap.toLocaleString("en-US")} credits/day`) : k.spentToday > 0 ? t(`今日 ${k.spentToday.toLocaleString("en-US")} 积分 · 无上限`, `${k.spentToday.toLocaleString("en-US")} credits today · no cap`) : t("无上限", "No cap")}</td>
                    <td className="border-b border-line px-3 py-3">{revoked ? <span className="text-ink-3">—</span> : <RemoteToggle k={k} />}</td>
                    <td className="border-b border-line px-3 py-3" title={k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString(dateLocale) : undefined}>
                      {k.lastUsedAt ? t(relativeTime(k.lastUsedAt, now)) : t("尚未使用", "Never used")}
                    </td>
                    <td className="border-b border-line px-3 py-3 text-right">
                      {revoked ? (
                        <Pill tone="idle">{t("已吊销", "Revoked")} {new Date(k.revokedAt!).toLocaleDateString(dateLocale)}</Pill>
                      ) : (
                        <Button size="sm" variant="ghost" className="text-bad-ink hover:bg-bad-soft" onClick={() => setRevoking(k)}>
                          {t("吊销", "Revoke")}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <CreateKeyDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(k) => {
          setCreating(false);
          onCreated(k);
        }}
      />
      <RevokeDialog keyView={revoking} onClose={() => setRevoking(null)} />
    </Card>
  );
}

function RemoteToggle({ k }: { k: ApiKeyView }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  return (
    <span className="inline-flex items-center gap-2" title={t("允许此密钥通过远程访问地址调用和 OAuth 授权登录", "Allow this key through the remote address and OAuth sign-in")}>
      <Switch
        label={t(`允许密钥“${k.name}”远程使用`, `Allow key “${k.name}” remotely`)}
        checked={k.remote}
        disabled={busy === "remote"}
        onChange={(on) => void run("remote", () => api.setApiKeyRemote(k.id, on), on ? t(`密钥“${k.name}”已支持远程使用`, `Key “${k.name}” can be used remotely`) : t(`密钥“${k.name}”现仅限本机使用`, `Key “${k.name}” is now local only`))}
      />
      {k.remote && <Globe className="size-3.5 text-brand-ink" aria-hidden />}
    </span>
  );
}

function CreateKeyDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (k: NewApiKey) => void }) {
  const t = useStudioText();
  const api = useApi();
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiScope[]>(["read", "generate"]);
  const [cap, setCap] = useState("200");
  const [remote, setRemote] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"name" | "scopes" | "dailyCap", string>>>({});
  const [busy, setBusy] = useState(false);
  const nameId = useId();
  const capId = useId();
  useEffect(() => {
    if (!open) return;
    setName("");
    setScopes(["read", "generate"]);
    setCap("200");
    setRemote(false);
    setErrors({});
  }, [open]);
  const submit = async () => {
    setBusy(true);
    setErrors({});
    try {
      const r = await api.createApiKey({ name, scopes, dailyCap: cap.trim() === "" ? 0 : Number(cap), remote });
      onCreated(r);
    } catch (e) {
      if (e instanceof StudioError && e.fields) setErrors(e.fields as Partial<Record<"name" | "scopes" | "dailyCap", string>>);
      else toast({ tone: "bad", title: t("无法创建密钥", "Could not create key"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("创建 API 密钥", "Create API key")}
      description={t("完整密钥仅在创建后显示一次。Flow Studio 仅保留其前 8 个字符及哈希值。", "The full key appears only once after creation. Flow Studio stores only its first 8 characters and a hash.")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("取消", "Cancel")}
          </Button>
          <Button variant="primary" loading={busy} onClick={() => void submit()}>
            {t("创建密钥", "Create key")}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label={t("名称", "Name")} htmlFor={nameId} error={errors.name ? t(errors.name) : undefined} hint={t("例如：n8n、Claude Desktop、视频上传脚本", "For example: n8n, Claude Desktop, video upload script")}>
          <TextInput id={nameId} data-autofocus value={name} maxLength={API_KEY_NAME_MAX} invalid={!!errors.name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-ink">{t("权限", "Permissions")}</legend>
          {API_SCOPES.map((s) => (
            <label key={s} className="flex cursor-pointer items-start gap-3 rounded-tile border border-line px-3.5 py-2.5 hover:bg-ink/3">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--color-ink)]"
                checked={scopes.includes(s)}
                onChange={(e) => setScopes((cur) => (e.target.checked ? [...cur, s] : cur.filter((x) => x !== s)))}
              />
              <span>
                <span className="block text-sm font-medium text-ink">{t(SCOPE_LABEL[s])[0]!.toUpperCase() + t(SCOPE_LABEL[s]).slice(1)}</span>
                <span className="block text-[12px] text-ink-2">{t(SCOPE_HINT[s])}</span>
              </span>
            </label>
          ))}
          {errors.scopes && (
            <p className="text-[13px] text-bad-ink" role="alert">
              {errors.scopes ? t(errors.scopes) : null}
            </p>
          )}
        </fieldset>
        <Field label={t("每日积分上限", "Daily credits cap")} htmlFor={capId} error={errors.dailyCap ? t(errors.dailyCap) : undefined} hint={t("此密钥每日所有任务的积分总额（按本机日期统计）。0 = 无限制。", "Total credits for this key's jobs per day (computer time). 0 = unlimited.")}>
          <TextInput id={capId} inputMode="numeric" value={cap} className="w-40" invalid={!!errors.dailyCap} onChange={(e) => setCap(e.target.value.replace(/[^\d]/g, "").slice(0, String(API_DAILY_CAP_MAX).length))} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-tile border border-line px-3.5 py-2.5 hover:bg-ink/3">
          <input type="checkbox" className="mt-0.5 size-4 accent-[var(--color-ink)]" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
          <span>
            <span className="block text-sm font-medium text-ink">{t("远程使用", "Remote use")}</span>
            <span className="block text-[12px] text-ink-2">{t("允许通过远程访问地址调用和 OAuth 登录（Claude.ai、ChatGPT 等）。若仅在本机使用请保持关闭。", "Allow calls through the remote address and OAuth sign-in (Claude.ai, ChatGPT…). Leave off if the key is only used on this computer.")}</span>
          </span>
        </label>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function RevealDialog({ created, port, mcpStdioPath, remoteUrl, onClose }: { created: NewApiKey | null; port: number; mcpStdioPath?: string | null | undefined; remoteUrl: string | null; onClose: () => void }) {
  const t = useStudioText();
  const [transport, setTransport] = useState<"http" | "stdio">("http");
  useEffect(() => {
    if (created) setTransport("http");
  }, [created]);
  const mcpSnippet = created ? (transport === "http" ? mcpClientConfig(port, created.key) : mcpStdioConfig({ port, scriptPath: mcpStdioPath, key: created.key })) : "";
  return (
    <Dialog
      open={!!created}
      onClose={onClose}
      dismissable={false}
      width={640}
      title={created ? t(`密钥“${created.view.name}”已创建`, `Key “${created.view.name}” created`) : ""}
      description={t("请立即复制并保存密钥 — 关闭此窗口后将无法再次查看。", "Copy and save your key now — you cannot view it again after closing this dialog.")}
      footer={
        <Button variant="primary" data-autofocus onClick={onClose}>
          {t("我已保存密钥", "Key saved")}
        </Button>
      }
    >
      {created && (
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-ink">{t("API 密钥", "API key")}</div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="flex h-11 min-w-0 flex-1 select-all items-center overflow-x-auto whitespace-nowrap rounded-field border border-line-strong bg-surface px-3.5 font-mono text-[13px] text-ink" data-testid="new-api-key">
                {created.key}
              </code>
              <CopyButton text={created.key} size="md" />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-2">
              <ShieldCheck className="size-3.5 text-ok-ink" aria-hidden />
              {t("权限：", "Permissions:")} {created.view.scopes.map((s) => t(SCOPE_LABEL[s])).join(", ")} · {created.view.dailyCap > 0 ? t(`上限 ${created.view.dailyCap.toLocaleString("en-US")} 积分/天`, `cap ${created.view.dailyCap.toLocaleString("en-US")} credits/day`) : t("无积分上限", "no credits cap")}
            </p>
          </div>
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink">{t("已填入此密钥的 MCP 配置", "MCP configuration with this key")}</span>
              <div className="flex items-center gap-2">
                <Segmented<"http" | "stdio"> label={t("MCP 传输方式", "MCP transport")} value={transport} onChange={setTransport} options={[{ value: "http", label: "HTTP" }, { value: "stdio", label: "stdio" }]} />
                <CopyButton text={mcpSnippet} />
              </div>
            </div>
            <pre className="scroll-area max-h-48 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink">{mcpSnippet}</pre>
            {transport === "stdio" && (
              <p className="mt-2 text-[12px] leading-snug text-ink-3">
                {t("提示：Windows 电脑若未安装 Node.js，可将 command 改为 FlowStudio.exe 并在 env 中加入 ELECTRON_RUN_AS_NODE=1。", "Tip: on Windows without Node.js, set command to FlowStudio.exe and add ELECTRON_RUN_AS_NODE=1 to env.")}
              </p>
            )}
          </div>
          {created.view.remote && remoteUrl && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">{t("远程 MCP 配置（Cursor、云端或其他设备上的 Agent）", "Remote MCP configuration (Cursor, agents elsewhere)")}</span>
                <CopyButton text={remoteClientSnippets(remoteUrl, created.key).json} />
              </div>
              <pre className="scroll-area max-h-48 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink">{remoteClientSnippets(remoteUrl, created.key).json}</pre>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}

function RevokeDialog({ keyView, onClose }: { keyView: ApiKeyView | null; onClose: () => void }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  return (
    <Dialog
      open={!!keyView}
      onClose={onClose}
      width={480}
      title={keyView ? t(`吊销密钥“${keyView.name}”？`, `Revoke key “${keyView.name}”?`) : ""}
      description={t("使用此密钥的应用在下一次调用时将立即被拒绝。已提交的任务仍保留在队列中 — 如需停止请在队列中取消。", "Apps using this key will be rejected on their next call. Submitted jobs remain in the Queue — cancel them there if needed.")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("保留", "Keep key")}
          </Button>
          <Button
            variant="danger"
            loading={busy === "revoke"}
            onClick={() =>
              void run("revoke", () => api.revokeApiKey(keyView!.id), t("密钥已吊销", "Key revoked")).then(() => {
                onClose();
              })
            }
          >
            {t("吊销", "Revoke")}
          </Button>
        </>
      }
    />
  );
}

// ───────────── MCP + guide ─────────────

function McpCard({ port, mcpStdioPath }: { port: number; mcpStdioPath?: string | null | undefined }) {
  const locale = useStudioLocale();
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const [transport, setTransport] = useState<"http" | "stdio">("http");
  const config = transport === "http" ? mcpClientConfig(port) : mcpStdioConfig({ port, scriptPath: mcpStdioPath });
  const saveGuide = () =>
    void run("guide", async () => {
      if (locale === "zh" && api.saveAgentGuide) {
        const file = await api.saveAgentGuide();
        if (file) toast({ tone: "ok", title: t("已保存 Agent 指南", "Agent guide saved"), body: file });
        return;
      }
      downloadText("flow-studio-agent-guide.md", locale === "en" ? agentGuideMarkdown({ port, version: "" }, locale) : await api.agentGuide());
    });
  return (
    <Card
      icon={<Terminal className="size-4" />}
      title={t("连接 MCP", "Connect MCP")}
      desc={t("将以下配置添加到支持 MCP 的应用（如 Claude Desktop、Cursor、Claude Code），支持 Streamable HTTP 与 stdio，并将 fsk_… 替换为你的密钥。", "Add this configuration to an MCP-compatible app (such as Claude Desktop, Cursor, or Claude Code) via Streamable HTTP or stdio, replacing fsk_… with your key.")}
      aside={<Segmented<"http" | "stdio"> label={t("MCP 传输方式", "MCP transport")} value={transport} onChange={setTransport} options={[{ value: "http", label: "HTTP" }, { value: "stdio", label: "stdio" }]} />}
    >
      <pre className="scroll-area max-h-56 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink" aria-label={t("MCP 配置", "MCP configuration")}>
        {config}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyButton text={config} size="md" />
        <Button variant="secondary" icon={<FileText className="size-4" aria-hidden />} loading={busy === "guide"} onClick={saveGuide}>
          {t("下载 Agent 指南", "Download agent guide")}
        </Button>
      </div>
      {transport === "stdio" && (
        <p className="mt-2.5 text-[12px] leading-snug text-ink-3">
          {t("Windows 电脑若未安装 Node.js，可将 command 改为 FlowStudio.exe 并在 env 中加入 ELECTRON_RUN_AS_NODE=1。", "On Windows without Node.js, set command to FlowStudio.exe and add ELECTRON_RUN_AS_NODE=1 to env.")}
        </p>
      )}
      <p className="mt-3 text-[12px] leading-snug text-ink-3">
        {t("这份指南（Markdown，不含密钥）与 MCP 资源", "The guide (Markdown, without a key) matches the MCP resource")} <span className="font-mono">flowstudio://guide</span> {t("内容一致。完整 REST 接口文档：", ". Full REST specification:")} <span className="font-mono">{apiBaseUrl(port)}/v1/openapi.json</span>.
      </p>
    </Card>
  );
}

// ───────────── call log ─────────────

function AuditCard({ keysVersion }: { keysVersion: string }) {
  const locale = useStudioLocale();
  const dateLocale = locale === "en" ? "en-US" : "zh-CN";
  const t = useStudioText();
  const api = useApi();
  const [rows, setRows] = useState<ApiAuditView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.listApiAudit());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load, keysVersion]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5000);
    return () => clearInterval(timer);
  }, [load]);
  return (
    <Card
      icon={<RefreshCw className="size-4" />}
      title={t("最近调用日志", "Recent calls")}
      desc={t("保留 7 天，最多 5,000 条记录。不记录生成内容或提示词。", "Kept for 7 days, up to 5,000 entries. Content and prompts are not logged.")}
      aside={
        <IconButton label={t("刷新日志", "Reload log")} size="sm" variant="quiet" disabled={loading} onClick={() => void load()}>
          <RefreshCw className={cx("size-4", loading && "animate-spin")} aria-hidden />
        </IconButton>
      }
    >
      {error && !rows ? (
        <div className="flex flex-wrap items-center gap-3 rounded-tile bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad-ink" role="alert">
          <span className="flex-1">{t("无法读取日志：", "Could not read log:")} {t(error)}</span>
          <Button size="sm" variant="secondary" onClick={() => void load()}>
            {t("重试", "Try again")}
          </Button>
        </div>
      ) : !rows ? (
        <div className="flex flex-col gap-2" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-tile border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-2">{t("暂无调用记录。", "No calls yet.")}</div>
      ) : (
        <ul className="scroll-area flex max-h-72 flex-col divide-y divide-line overflow-y-auto rounded-tile border border-line" aria-label={t("API 调用记录", "API calls")}>
          {rows.slice(0, 100).map((r, i) => (
            <li key={`${r.ts}-${i}`} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
              <span className="tabular w-11 shrink-0 text-ink-3" title={new Date(r.ts).toLocaleString(dateLocale)}>
                {clockTime(r.ts)}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink" title={`${r.method} ${r.route}`}>
                {r.transport === "mcp" ? mcpRouteLabel(r.route, t) : r.transport === "oauth" ? `OAuth ${r.route.replace(/^\/(\.well-known|oauth)\//, "")}` : `${r.method} ${r.route}`}
              </span>
              {r.remote && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-ink" title={r.ip ? t(`远程 · IP ${r.ip}`, `Remote · IP ${r.ip}`) : t("远程", "Remote")}>
                  <Globe className="size-3" aria-hidden />
                  {t("远程", "remote")}
                </span>
              )}
              <span className={cx("tabular shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", r.status < 300 && !r.route.includes(" · 错误") ? "bg-ok-soft text-ok-ink" : r.status < 500 ? "bg-warn-soft text-warn-ink" : "bg-bad-soft text-bad-ink")}>{r.status}</span>
              <span className="w-28 shrink-0 truncate text-right text-[12px] text-ink-2">{r.keyName ?? t("无密钥", "no key")}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** MCP audit route for display: "/mcp · a, b" → "MCP a, b", with the app's markers translated. */
function mcpRouteLabel(route: string, t: (zh: string, en?: string) => string): string {
  return route
    .replace(/^\/mcp · /, "MCP ")
    .replace(/ · 错误/g, ` · ${t("错误", "error")}`)
    .replace(/\((其他|空|批次过大|JSON 错误)\)/g, (_m, k: string) => `(${t(k, { "其他": "other", "空": "empty", "批次过大": "batch too large", "JSON 错误": "bad JSON" }[k])})`);
}
