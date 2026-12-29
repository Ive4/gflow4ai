import { useStudioText, useStudioLocale } from "../../ui/Locale";
/**
 * Settings → API & agent (S09, AC-API-01/04/15, AC-MCP-05): the loopback server switch and port, API keys
 * (the full key is shown once), the MCP client config, the agent guide and the call log.
 */
import { Globe, FileText, KeyRound, Plus, RefreshCw, Server, ShieldCheck, Terminal } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { StudioError, type ApiAuditView, type ApiKeyView, type NewApiKey, type Snapshot } from "../../api";
import { errorMessage, toast, useAction, useApi, useNow } from "../../context";
import { API_DAILY_CAP_MAX, API_KEY_NAME_MAX, API_SCOPES, apiBaseUrl, checkPort, maskedKey, mcpClientConfig, SCOPE_HINT, SCOPE_LABEL, type ApiScope } from "../../domain/apiRules";
import { agentGuideMarkdown } from "../../domain/agentGuide";
import { clockTime, relativeTime } from "../../domain/format";
import { remoteClientSnippets } from "../../domain/remote";
import { downloadText } from "../../ui/copyText";
import { Button, cx, Dialog, Field, IconButton, Pill, Skeleton, Switch, TextInput } from "../../ui/primitives";
import { Card, CopyButton } from "./apiParts";
import { ConnectedAppsCard, RemoteCard } from "./RemoteAccess";

export function ApiSettings({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const v = snap.api;
  const [created, setCreated] = useState<NewApiKey | null>(null);
  return (
    <div className="flex flex-col gap-6">
      <ServerCard snap={snap} />
      <RemoteCard snap={snap} />
      <KeysCard keys={v.keys} onCreated={setCreated} />
      {(v.remote.mode !== "off" || v.grants.length > 0) && <ConnectedAppsCard grants={v.grants} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <McpCard port={v.port} />
        <AuditCard keysVersion={v.keys.map((k) => `${k.id}:${k.lastUsedAt ?? 0}:${k.revokedAt ?? 0}`).join("|")} />
      </div>
      <RevealDialog created={created} port={v.port} remoteUrl={v.remote.state === "online" ? v.remote.url : null} onClose={() => setCreated(null)} />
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
  const portError = port.trim() === "" ? t("Nhập số cổng", "Enter a port number") : checkPort(Number.isFinite(portNum) ? portNum : NaN);
  const url = apiBaseUrl(v.port);
  const status = v.simulated ? (
    <Pill tone="warn">{t("Bản xem trước — không mở cổng thật", "Preview — no real port opened")}</Pill>
  ) : v.listening ? (
    <Pill tone="ok">{t("Đang chạy · chỉ máy này", "Running · this computer only")}</Pill>
  ) : v.enabled && v.error ? (
    <Pill tone="bad">{t("Chưa chạy được", "Could not start")}</Pill>
  ) : (
    <Pill tone="idle">{t("Đang tắt", "Off")}</Pill>
  );
  const apply = (enabled: boolean, p: number) => {
    const ok = enabled ? t(`Máy chủ API đang nghe ${apiBaseUrl(p)}`, `API server listening at ${apiBaseUrl(p)}`) : v.enabled ? t("Đã tắt máy chủ API", "API server stopped") : t(`Đã lưu cổng ${p} — bật công tắc để mở máy chủ`, `Port ${p} saved — turn on the switch to start the server`);
    void run("server", () => api.setApiServer({ enabled, port: p }), ok);
  };

  return (
    <Card
      icon={<Server className="size-4" />}
      title={t("Máy chủ API trên máy này", "Local API server")}
      desc={t("Cho phép ứng dụng trên máy này (n8n, Claude Desktop, script…) gọi Flow Studio để tạo ảnh/video.", "Let apps on this computer (n8n, Claude Desktop, scripts…) call Flow Studio to generate images/videos.")}
      aside={<Switch label={t("Bật máy chủ API", "Enable API server")} checked={v.enabled} disabled={busy === "server"} onChange={(on) => apply(on, v.port)} />}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-11 min-w-[240px] flex-1 items-center rounded-field border border-line-strong bg-surface px-3.5 font-mono text-[13px] text-ink" aria-label={t("Địa chỉ máy chủ API", "API server address")}>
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
          <Field label={t("Cổng", "Port")} htmlFor={portId} error={port !== String(v.port) ? portError ? t(portError) : null : null}>
            <TextInput id={portId} inputMode="numeric" value={port} invalid={!!portError && port !== String(v.port)} onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, "").slice(0, 5))} />
          </Field>
        </div>
        <Button variant="secondary" disabled={!!portError || port === String(v.port)} loading={busy === "server"} onClick={() => apply(v.enabled, portNum)}>
          {t("Đổi cổng", "Change port")}
        </Button>
        <p className="min-w-[220px] flex-1 pb-2.5 text-[12px] leading-snug text-ink-3">{t("Mặc định 47831. Chỉ nghe 127.0.0.1 · từ chối mọi trang web (header Origin) · không mở ra mạng LAN hay Internet.", "Default: 47831. Listens only on 127.0.0.1 · rejects websites (Origin header) · not exposed to LAN or Internet.")}</p>
      </div>
    </Card>
  );
}

// ───────────── keys ─────────────

function KeysCard({ keys, onCreated }: { keys: ApiKeyView[]; onCreated: (k: NewApiKey) => void }) {
  const t = useStudioText();
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKeyView | null>(null);
  const now = useNow(30_000);
  const active = keys.filter((k) => k.revokedAt === null).length;
  return (
    <Card
      icon={<KeyRound className="size-4" />}
      title={t("Khoá API", "API keys")}
      desc={t("Mỗi ứng dụng một khoá: khoá chỉ thấy việc do chính nó tạo, có thể đặt trần credit/ngày và thu hồi riêng.", "One key per app: each key sees only its own jobs, with a separate daily credits cap and revocation.")}
      aside={
        <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)}>
          {t("Tạo khoá", "Create key")}
        </Button>
      }
    >
      {keys.length === 0 ? (
        <div className="rounded-tile border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-2">{t("Chưa có khoá nào. Tạo một khoá cho mỗi ứng dụng để thu hồi riêng khi cần.", "No keys yet. Create one per app so you can revoke each separately.")}</div>
      ) : (
        <div className="scroll-area -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-[13px]">
            <caption className="sr-only">{t("Khoá API (", "API keys (")}{active} {t("đang dùng)", "active)")}</caption>
            <thead>
              <tr className="text-[12px] text-ink-3">
                {[t("Tên", "Name"), t("Khoá", "Key"), t("Quyền", "Permissions"), t("Trần sử dụng", "Usage cap"), t("Từ xa", "Remote"), t("Lần dùng cuối", "Last used"), ""].map((h, i) => (
                  <th key={i} scope="col" className="border-b border-line bg-ink/3 px-3 py-2 font-medium first:rounded-l-tile last:rounded-r-tile">
                    {h || <span className="sr-only">{t("Thao tác", "Actions")}</span>}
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
                    <td className="tabular border-b border-line px-3 py-3">{k.dailyCap > 0 ? t(`${k.spentToday.toLocaleString("vi-VN")}/${k.dailyCap.toLocaleString("vi-VN")} credit/ngày`, `${k.spentToday.toLocaleString("vi-VN")}/${k.dailyCap.toLocaleString("vi-VN")} credits/day`) : k.spentToday > 0 ? t(`${k.spentToday.toLocaleString("vi-VN")} credit hôm nay · không trần`, `${k.spentToday.toLocaleString("vi-VN")} credits today · no cap`) : t("Không trần", "No cap")}</td>
                    <td className="border-b border-line px-3 py-3">{revoked ? <span className="text-ink-3">—</span> : <RemoteToggle k={k} />}</td>
                    <td className="border-b border-line px-3 py-3" title={k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString("vi-VN") : undefined}>
                      {k.lastUsedAt ? t(relativeTime(k.lastUsedAt, now)) : t("Chưa dùng", "Never used")}
                    </td>
                    <td className="border-b border-line px-3 py-3 text-right">
                      {revoked ? (
                        <Pill tone="idle">{t("Đã thu hồi", "Revoked")} {new Date(k.revokedAt!).toLocaleDateString("vi-VN")}</Pill>
                      ) : (
                        <Button size="sm" variant="ghost" className="text-bad-ink hover:bg-bad-soft" onClick={() => setRevoking(k)}>
                          {t("Thu hồi", "Revoke")}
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
    <span className="inline-flex items-center gap-2" title={t("Cho khoá này gọi qua địa chỉ Truy cập từ xa và đăng nhập OAuth", "Allow this key through the remote address and OAuth sign-in")}>
      <Switch
        label={t(`Cho khoá “${k.name}” dùng từ xa`, `Allow key “${k.name}” remotely`)}
        checked={k.remote}
        disabled={busy === "remote"}
        onChange={(on) => void run("remote", () => api.setApiKeyRemote(k.id, on), on ? t(`Khoá “${k.name}” dùng được từ xa`, `Key “${k.name}” can be used remotely`) : t(`Khoá “${k.name}” chỉ dùng trên máy`, `Key “${k.name}” is now local only`))}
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
      else toast({ tone: "bad", title: t("Chưa tạo được khoá", "Could not create key"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("Tạo khoá API", "Create API key")}
      description={t("Khoá đầy đủ chỉ hiện một lần ngay sau khi tạo. Flow Studio chỉ giữ 8 ký tự đầu và mã băm.", "The full key appears only once after creation. Flow Studio stores only its first 8 characters and a hash.")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("Huỷ", "Cancel")}
          </Button>
          <Button variant="primary" loading={busy} onClick={() => void submit()}>
            {t("Tạo khoá", "Create key")}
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
        <Field label={t("Tên", "Name")} htmlFor={nameId} error={errors.name ? t(errors.name) : undefined} hint={t("Ví dụ: n8n, Claude Desktop, script đăng video", "For example: n8n, Claude Desktop, video upload script")}>
          <TextInput id={nameId} data-autofocus value={name} maxLength={API_KEY_NAME_MAX} invalid={!!errors.name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-ink">{t("Quyền", "Permissions")}</legend>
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
        <Field label={t("Trần credit mỗi ngày", "Daily credits cap")} htmlFor={capId} error={errors.dailyCap ? t(errors.dailyCap) : undefined} hint={t("Tổng credit các việc của khoá này trong một ngày (theo giờ máy). 0 = không giới hạn.", "Total credits for this key's jobs per day (computer time). 0 = unlimited.")}>
          <TextInput id={capId} inputMode="numeric" value={cap} className="w-40" invalid={!!errors.dailyCap} onChange={(e) => setCap(e.target.value.replace(/[^\d]/g, "").slice(0, String(API_DAILY_CAP_MAX).length))} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-tile border border-line px-3.5 py-2.5 hover:bg-ink/3">
          <input type="checkbox" className="mt-0.5 size-4 accent-[var(--color-ink)]" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
          <span>
            <span className="block text-sm font-medium text-ink">{t("Dùng từ xa", "Remote use")}</span>
            <span className="block text-[12px] text-ink-2">{t("Cho gọi qua địa chỉ Truy cập từ xa và đăng nhập OAuth (Claude.ai, ChatGPT…). Để tắt nếu khoá chỉ dùng trên máy này.", "Allow calls through the remote address and OAuth sign-in (Claude.ai, ChatGPT…). Leave off if the key is only used on this computer.")}</span>
          </span>
        </label>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function RevealDialog({ created, port, remoteUrl, onClose }: { created: NewApiKey | null; port: number; remoteUrl: string | null; onClose: () => void }) {
  const t = useStudioText();
  return (
    <Dialog
      open={!!created}
      onClose={onClose}
      dismissable={false}
      width={640}
      title={created ? t(`Khoá “${created.view.name}” đã tạo`, `Key “${created.view.name}” created`) : ""}
      description={t("Sao chép và lưu khoá ngay bây giờ — đóng hộp này là không xem lại được nữa.", "Copy and save your key now — you cannot view it again after closing this dialog.")}
      footer={
        <Button variant="primary" data-autofocus onClick={onClose}>
          {t("Tôi đã lưu khoá", "Key saved")}
        </Button>
      }
    >
      {created && (
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-ink">{t("Khoá API", "API keys")}</div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="flex h-11 min-w-0 flex-1 select-all items-center overflow-x-auto whitespace-nowrap rounded-field border border-line-strong bg-surface px-3.5 font-mono text-[13px] text-ink" data-testid="new-api-key">
                {created.key}
              </code>
              <CopyButton text={created.key} size="md" />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-2">
              <ShieldCheck className="size-3.5 text-ok-ink" aria-hidden />
              {t("Quyền:", "Permissions:")} {created.view.scopes.map((s) => t(SCOPE_LABEL[s])).join(", ")} · {created.view.dailyCap > 0 ? t(`trần ${created.view.dailyCap.toLocaleString("vi-VN")} credit/ngày`, `cap ${created.view.dailyCap.toLocaleString("vi-VN")} credits/day`) : t("không trần credit", "no credits cap")}
            </p>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink">{t("Cấu hình MCP có sẵn khoá này", "MCP configuration with this key")}</span>
              <CopyButton text={mcpClientConfig(port, created.key)} />
            </div>
            <pre className="scroll-area max-h-48 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink">{mcpClientConfig(port, created.key)}</pre>
          </div>
          {created.view.remote && remoteUrl && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">{t("Cấu hình MCP từ xa (Cursor, agent chạy nơi khác)", "Remote MCP configuration (Cursor, agents elsewhere)")}</span>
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
      title={keyView ? t(`Thu hồi khoá “${keyView.name}”?`, `Revoke key “${keyView.name}”?`) : ""}
      description={t("Ứng dụng đang dùng khoá này bị từ chối ngay ở lần gọi kế tiếp. Việc nó đã gửi vẫn nằm trong Hàng chờ — huỷ ở đó nếu cần.", "Apps using this key will be rejected on their next call. Submitted jobs remain in the Queue — cancel them there if needed.")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("Giữ lại", "Keep key")}
          </Button>
          <Button
            variant="danger"
            loading={busy === "revoke"}
            onClick={() =>
              void run("revoke", () => api.revokeApiKey(keyView!.id), t("Đã thu hồi khoá", "Key revoked")).then(() => {
                onClose();
              })
            }
          >
            {t("Thu hồi", "Revoke")}
          </Button>
        </>
      }
    />
  );
}

// ───────────── MCP + guide ─────────────

function McpCard({ port }: { port: number }) {
  const locale = useStudioLocale();
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const config = mcpClientConfig(port);
  const saveGuide = () =>
    void run("guide", async () => {
      if (locale === "vi" && api.saveAgentGuide) {
        const file = await api.saveAgentGuide();
        if (file) toast({ tone: "ok", title: t("Đã lưu bộ hướng dẫn agent", "Agent guide saved"), body: file });
        return;
      }
      downloadText("flow-studio-agent-guide.md", locale === "en" ? agentGuideMarkdown({ port, version: "" }, locale) : await api.agentGuide());
    });
  return (
    <Card icon={<Terminal className="size-4" />} title={t("Kết nối MCP", "Connect MCP")} desc={t("Thêm cấu hình sau vào ứng dụng hỗ trợ MCP (như Claude Desktop), thay fsk_… bằng khoá của anh.", "Add this configuration to an MCP-compatible app (such as Claude Desktop), replacing fsk_… with your key.")}>
      <pre className="scroll-area max-h-56 overflow-auto rounded-tile bg-canvas-deep/70 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink" aria-label={t("Cấu hình MCP", "MCP configuration")}>
        {config}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyButton text={config} size="md" />
        <Button variant="secondary" icon={<FileText className="size-4" aria-hidden />} loading={busy === "guide"} onClick={saveGuide}>
          {t("Tải bộ hướng dẫn agent", "Download agent guide")}
        </Button>
      </div>
      <p className="mt-3 text-[12px] leading-snug text-ink-3">
        {t("Bộ hướng dẫn (Markdown, không chứa khoá) giống tài nguyên", "The guide (Markdown, without a key) matches the MCP resource")} <span className="font-mono">flowstudio://guide</span> {t("của MCP. Mô tả REST đầy đủ:", ". Full REST specification:")} <span className="font-mono">{apiBaseUrl(port)}/v1/openapi.json</span>.
      </p>
    </Card>
  );
}

// ───────────── call log ─────────────

function AuditCard({ keysVersion }: { keysVersion: string }) {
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
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5000);
    return () => clearInterval(t);
  }, [load]);
  return (
    <Card
      icon={<RefreshCw className="size-4" />}
      title={t("Nhật ký gọi gần đây", "Recent calls")}
      desc={t("Giữ 7 ngày, tối đa 5.000 dòng. Không ghi nội dung hay câu lệnh.", "Kept for 7 days, up to 5,000 entries. Content and prompts are not logged.")}
      aside={
        <IconButton label={t("Tải lại nhật ký", "Reload log")} size="sm" variant="quiet" disabled={loading} onClick={() => void load()}>
          <RefreshCw className={cx("size-4", loading && "animate-spin")} aria-hidden />
        </IconButton>
      }
    >
      {error && !rows ? (
        <div className="flex flex-wrap items-center gap-3 rounded-tile bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad-ink" role="alert">
          <span className="flex-1">{t("Chưa đọc được nhật ký:", "Could not read log:")} {t(error)}</span>
          <Button size="sm" variant="secondary" onClick={() => void load()}>
            {t("Thử lại", "Try again")}
          </Button>
        </div>
      ) : !rows ? (
        <div className="flex flex-col gap-2" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-tile border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-ink-2">{t("Chưa có lần gọi nào.", "No calls yet.")}</div>
      ) : (
        <ul className="scroll-area flex max-h-72 flex-col divide-y divide-line overflow-y-auto rounded-tile border border-line" aria-label={t("Các lần gọi API", "API calls")}>
          {rows.slice(0, 100).map((r, i) => (
            <li key={`${r.ts}-${i}`} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
              <span className="tabular w-11 shrink-0 text-ink-3" title={new Date(r.ts).toLocaleString("vi-VN")}>
                {clockTime(r.ts)}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink" title={`${r.method} ${r.route}`}>
                {r.transport === "mcp" ? mcpRouteLabel(r.route, t) : r.transport === "oauth" ? `OAuth ${r.route.replace(/^\/(\.well-known|oauth)\//, "")}` : `${r.method} ${r.route}`}
              </span>
              {r.remote && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-ink" title={r.ip ? t(`Từ xa · IP ${r.ip}`, `Remote · IP ${r.ip}`) : t("Từ xa", "Remote")}>
                  <Globe className="size-3" aria-hidden />
                  {t("từ xa", "remote")}
                </span>
              )}
              <span className={cx("tabular shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", r.status < 300 && !r.route.includes(" · lỗi") ? "bg-ok-soft text-ok-ink" : r.status < 500 ? "bg-warn-soft text-warn-ink" : "bg-bad-soft text-bad-ink")}>{r.status}</span>
              <span className="w-28 shrink-0 truncate text-right text-[12px] text-ink-2">{r.keyName ?? t("không khoá", "no key")}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** MCP audit route for display: "/mcp · a, b" → "MCP a, b", with the app's markers translated. */
function mcpRouteLabel(route: string, t: (vi: string, en?: string) => string): string {
  return route
    .replace(/^\/mcp · /, "MCP ")
    .replace(/ · lỗi/g, ` · ${t("lỗi", "error")}`)
    .replace(/\((khác|rỗng|lô quá lớn|lỗi JSON)\)/g, (_m, k: string) => `(${t(k, { "khác": "other", "rỗng": "empty", "lô quá lớn": "batch too large", "lỗi JSON": "bad JSON" }[k])})`);
}
