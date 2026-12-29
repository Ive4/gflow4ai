import { useStudioText } from "../ui/Locale";
import { AlertTriangle, CheckCircle2, CircleDashed, ListPlus, ShieldCheck, XCircle } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import type { ProxyCheck, Snapshot } from "../api";
import { errorMessage, toast, useApi } from "../context";
import { BULK_MAX, planBulkProfiles, type BulkRow } from "../domain/bulk";
import { formatLatency } from "../domain/format";
import { Avatar } from "../ui/Avatar";
import { Button, cx, Dialog, Field, TextArea, TextInput } from "../ui/primitives";

type Mode = "proxies" | "none";
type RowState = { status: "idle" | "checking" | "creating" | "done" | "failed"; check?: ProxyCheck | undefined; error?: string | undefined };

/** "Thêm nhiều hồ sơ": paste one proxy per line (or pick a count without proxy) → preview → create. */
export function BulkAddDialog({ open, onClose, snap }: { open: boolean; onClose: () => void; snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const ids = { prefix: useId(), list: useId(), count: useId() };
  const [mode, setMode] = useState<Mode>("proxies");
  const [prefix, setPrefix] = useState(t("Tài khoản", "Account"));
  const [list, setList] = useState("");
  const [count, setCount] = useState(5);
  const [states, setStates] = useState<Record<number, RowState>>({});
  const [phase, setPhase] = useState<"edit" | "checking" | "creating">("edit");

  useEffect(() => {
    if (!open) return;
    setStates({});
    setPhase("edit");
  }, [open]);

  const plan = useMemo(
    () =>
      planBulkProfiles({
        prefix,
        existingNames: snap.profiles.map((p) => p.name),
        usedAvatars: snap.profiles.map((p) => p.avatar),
        ...(mode === "none" ? { count } : { proxies: list }),
      }),
    [prefix, list, count, mode, snap.profiles],
  );

  useEffect(() => setStates({}), [list, mode, count, prefix]);

  const setRow = (i: number, s: RowState) => setStates((m) => ({ ...m, [i]: s }));
  const creatable = plan.rows.map((r, i) => ({ r, i })).filter(({ r }) => !r.error);

  const checkAll = async () => {
    setPhase("checking");
    const queue = creatable.filter(({ r }) => r.raw);
    let next = 0;
    const worker = async () => {
      while (next < queue.length) {
        const { r, i } = queue[next++]!;
        setRow(i, { status: "checking" });
        try {
          const check = await api.checkProxy({ raw: r.raw! });
          setRow(i, { status: "idle", check });
        } catch (e) {
          setRow(i, { status: "idle", check: { ok: false, checkedAt: Date.now(), error: errorMessage(e) } });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setPhase("edit");
  };

  const create = async () => {
    setPhase("creating");
    let ok = 0;
    for (const { r, i } of creatable) {
      if (states[i]?.status === "done") continue;
      setRow(i, { ...states[i], status: "creating" });
      try {
        await api.createProfile({ name: r.name, avatar: r.avatar, note: "", proxy: r.raw ? { mode: "set", raw: r.raw } : { mode: "none" } });
        setRow(i, { ...states[i], status: "done" });
        ok++;
      } catch (e) {
        setRow(i, { ...states[i], status: "failed", error: errorMessage(e) });
      }
    }
    setPhase("edit");
    const failed = creatable.length - ok;
    if (failed === 0) {
      toast({ tone: "ok", title: t(`Đã tạo ${ok} hồ sơ`, `Created ${ok} profiles`), body: t("Bấm “Mở để đăng nhập” trên từng hồ sơ để đăng nhập Google lần đầu.", "Click “Open to sign in” on each profile to sign in to Google the first time.") }, 6000);
      onClose();
    } else toast({ tone: "bad", title: t(`Tạo được ${ok}/${creatable.length} hồ sơ`, `Created ${ok} of ${creatable.length} profiles`), body: t("Xem các dòng báo lỗi trong danh sách.", "See the rows marked with errors in the list.") }, 6000);
  };

  const busy = phase !== "edit";
  const badChecks = Object.values(states).filter((s) => s.check && !s.check.ok).length;

  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={t("Thêm nhiều hồ sơ", "Add many profiles")}
      description={t("Dán danh sách proxy, mỗi dòng một proxy — em tạo mỗi dòng một hồ sơ Chrome riêng.", "Paste a list of proxies, one per line — each line becomes its own Chrome profile.")}
      width={720}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t("Huỷ", "Cancel")}
          </Button>
          {mode === "proxies" && (
            <Button variant="secondary" icon={<ShieldCheck className="size-4" />} loading={phase === "checking"} disabled={busy || !creatable.length} onClick={() => void checkAll()}>
              {t("Kiểm tất cả proxy", "Check all proxies")}
            </Button>
          )}
          <Button variant="primary" icon={<ListPlus className="size-4" />} loading={phase === "creating"} disabled={busy || !creatable.length} onClick={() => void create()}>
            {creatable.length ? t(`Tạo ${creatable.length} hồ sơ`, `Create ${creatable.length} profiles`) : t("Tạo hồ sơ", "Create profiles")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 pb-1">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[220px] flex-1">
            <Field label={t("Tên bắt đầu bằng", "Name prefix")} htmlFor={ids.prefix} hint={t("Em tự đánh số tiếp theo, không trùng tên có sẵn.", "Numbers continue automatically and never repeat an existing name.")}>
              <TextInput id={ids.prefix} value={prefix} maxLength={40} onChange={(e) => setPrefix(e.target.value)} disabled={busy} />
            </Field>
          </div>
          <div className="flex gap-1 pb-6">
            <ModeChip on={mode === "proxies"} onClick={() => setMode("proxies")} disabled={busy}>
              {t("Mỗi dòng một proxy", "One proxy per line")}
            </ModeChip>
            <ModeChip on={mode === "none"} onClick={() => setMode("none")} disabled={busy}>
              {t("Không dùng proxy", "No proxy")}
            </ModeChip>
          </div>
        </div>

        {mode === "proxies" ? (
          <Field label={t("Danh sách proxy", "Proxy list")} htmlFor={ids.list} hint={t(`Nhận host:port, host:port:user:pass, user:pass@host:port, socks5://… · dòng bắt đầu bằng # được bỏ qua · tối đa ${BULK_MAX} dòng mỗi lần.`, `Accepts host:port, host:port:user:pass, user:pass@host:port, socks5://… · lines starting with # are skipped · up to ${BULK_MAX} lines at a time.`)}>
            <TextArea
              id={ids.list}
              data-autofocus
              rows={6}
              value={list}
              onChange={(e) => setList(e.target.value)}
              placeholder={"1.2.3.4:8000:user:pass\nsocks5://user:pass@5.6.7.8:1080"}
              spellCheck={false}
              autoComplete="off"
              className="font-mono text-[13px]"
              disabled={busy}
            />
          </Field>
        ) : (
          <div className="flex flex-col gap-3">
            <Field label={t("Số hồ sơ", "Number of profiles")} htmlFor={ids.count}>
              <TextInput id={ids.count} type="number" min={1} max={BULK_MAX} value={count} onChange={(e) => setCount(Math.max(1, Math.min(BULK_MAX, Number(e.target.value) || 1)))} className="w-28" disabled={busy} />
            </Field>
            <p className="flex items-start gap-2 text-[13px] leading-snug text-warn-ink">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t("Các hồ sơ này dùng chung IP thật của máy. Nhiều tài khoản chung một IP dễ bị Google gom chung — nên thêm proxy sau khi tạo.", "These profiles share this PC's real IP. Google can easily link many accounts on one IP — add a proxy to each after creating them.")}
            </p>
          </div>
        )}

        {plan.rows.length > 0 && (
          <section aria-label={t("Xem trước", "Preview")} className="rounded-tile bg-canvas-deep/60 p-2">
            <div className="flex items-center justify-between px-2 pb-2 pt-1 text-[12px] text-ink-2">
              <span>
                {plan.valid} {t("hồ sơ sẽ được tạo", "profiles will be created")}{plan.invalid ? t(` · ${plan.invalid} dòng bị bỏ qua`, ` · ${plan.invalid} rows skipped`) : ""}
                {plan.truncated ? t(` · ${plan.truncated} dòng vượt quá ${BULK_MAX}`, ` · ${plan.truncated} rows over the ${BULK_MAX} limit`) : ""}
              </span>
              {badChecks > 0 && <span className="text-bad-ink">{badChecks} {t("proxy kiểm lỗi — vẫn tạo được, sửa sau", "proxies failed the check — you can still create them and fix later")}</span>}
            </div>
            <ul className="scroll-area flex max-h-[300px] flex-col gap-1">
              {plan.rows.map((r, i) => (
                <PreviewRow key={`${r.line ?? "n"}-${i}`} row={r} state={states[i]} />
              ))}
            </ul>
          </section>
        )}
        {snap.env.mode === "demo" && <p className="text-[12px] text-ink-3">{t("Bản xem trước: hồ sơ tạo ra chỉ nằm trong bộ nhớ trang và mất khi tải lại.", "Preview: profiles created here live only in this page's memory and disappear on reload.")}</p>}
      </div>
    </Dialog>
  );
}

function PreviewRow({ row, state }: { row: BulkRow; state: RowState | undefined }) {
  const t = useStudioText();
  const check = state?.check;
  return (
    <li className={cx("flex items-center gap-3 rounded-field px-2.5 py-2", row.error ? "bg-bad/5" : "bg-surface/80")}>
      {row.error ? (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bad/10 text-bad-ink">
          <XCircle className="size-4" aria-hidden />
        </span>
      ) : (
        <Avatar index={row.avatar} size={32} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
          {row.error ? <span className="text-bad-ink">{t("Dòng", "Row")} {row.line} {t("bị bỏ qua", "skipped")}</span> : row.name}
          {row.line !== null && !row.error && <span className="text-[11px] font-normal text-ink-3">{t("dòng", "row")} {row.line}</span>}
        </div>
        <div className="truncate font-mono text-[12px] text-ink-3" title={row.display}>
          {row.display}
        </div>
      </div>
      <div className="max-w-[45%] shrink-0 text-right text-[12px]">
        {row.error ? (
          <span className="text-bad-ink">{row.error}</span>
        ) : state?.status === "creating" || state?.status === "checking" ? (
          <span className="inline-flex items-center gap-1.5 text-ink-2">
            <CircleDashed className="size-3.5 animate-spin" aria-hidden />
            {state.status === "creating" ? t("Đang tạo", "Creating") : t("Đang kiểm", "Checking")}
          </span>
        ) : state?.status === "done" ? (
          <span className="inline-flex items-center gap-1.5 text-ok-ink">
            <CheckCircle2 className="size-3.5" aria-hidden />
            {t("Đã tạo", "Created")}
          </span>
        ) : state?.status === "failed" ? (
          <span className="text-bad-ink">{state.error}</span>
        ) : check ? (
          <span className={cx("inline-flex items-center gap-1.5", check.ok ? "text-ok-ink" : "text-bad-ink")}>
            {check.ok ? <CheckCircle2 className="size-3.5" aria-hidden /> : <XCircle className="size-3.5" aria-hidden />}
            <span className="truncate">{check.ok ? `${check.countryCode ?? ""} · ${formatLatency(check.latencyMs)}` : check.error}</span>
          </span>
        ) : null}
      </div>
    </li>
  );
}

function ModeChip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cx("h-8 rounded-full px-3.5 text-[12px] font-medium transition-colors disabled:opacity-50", on ? "bg-ink text-on-ink" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}>
      {children}
    </button>
  );
}
