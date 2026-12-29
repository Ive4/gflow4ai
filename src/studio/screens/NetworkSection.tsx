import { useStudioText } from "../ui/Locale";
import { AlertTriangle, CheckCircle2, Clock3, Info } from "lucide-react";
import { useId, useMemo } from "react";
import type { ProxyCheck } from "../api";
import { allTimeZones, describeIdentity, LANGUAGE_PRESETS, languageLabel, resolveNetwork, type FollowMode, type NetworkErrors, type NetworkPrefs } from "../domain/network";
import { cx, Field, Segmented, SelectInput, TextInput } from "../ui/primitives";

/**
 * "Giờ & ngôn ngữ" block of the profile editor. Default is to follow the proxy's exit; the preview is
 * computed with the same rule the app applies right before Chrome opens.
 */
export function NetworkSection({
  value,
  onChange,
  errors,
  hasProxy,
  check,
}: {
  value: NetworkPrefs;
  onChange: (next: NetworkPrefs) => void;
  errors: NetworkErrors;
  hasProxy: boolean;
  /** Latest successful check for the proxy shown in the dialog, if any. */
  check: ProxyCheck | null;
}) {
  const t = useStudioText();
  const ids = { tz: useId(), lang: useId(), zones: useId() };
  const zones = useMemo(() => allTimeZones(), []);
  const needsCheck = hasProxy && !check?.ok && (value.timezone.mode === "proxy" || value.language.mode === "proxy");
  const preview = needsCheck ? null : resolveNetwork(value, { hasProxy, check: check?.ok ? check : null });
  // An invalid fixed value is already shown under its own field.
  const showPreview = !errors.timezone && !errors.language;

  const modes = (label: string, kind: "tz" | "lang"): { value: FollowMode; label: string; hint?: string }[] => [
    { value: "proxy", label: t("Theo IP proxy", "Follow proxy IP"), hint: hasProxy ? t(`${label} theo nước của IP proxy`, `${label} follows the proxy IP's country`) : t("Hồ sơ không có proxy nên dùng của máy", "This profile has no proxy, so it uses this PC's values") },
    { value: "fixed", label: t("Chọn cố định", "Fixed") },
    { value: "system", label: kind === "tz" ? t("Theo máy", "Follow this PC") : t("Như Chrome", "Chrome default") },
  ];

  const setTz = (mode: FollowMode, v: string | null = value.timezone.value) => onChange({ ...value, timezone: { mode, value: mode === "fixed" ? v : null } });
  const setLang = (mode: FollowMode, v: string | null = value.language.value) => onChange({ ...value, language: { mode, value: mode === "fixed" ? (v ?? "en-US") : null } });

  return (
    <section className="rounded-tile bg-canvas-deep/60 p-4" aria-labelledby={`${ids.tz}-h`}>
      <div id={`${ids.tz}-h`} className="flex items-center gap-2 text-[13px] font-medium text-ink">
        <Clock3 className="size-4 text-ink-2" aria-hidden />
        {t("Giờ & ngôn ngữ trong Chrome", "Time & language in Chrome")}
      </div>
      <p className="mt-1 text-[12px] leading-snug text-ink-2">{t("Để trang web không thấy cảnh “IP Mỹ mà đồng hồ Việt Nam”. Chrome vẫn là Chrome thật, chỉ chỉnh những giá trị này.", "So websites don't see “a US IP with a Vietnam clock”. Chrome stays real Chrome; only these values are set.")}</p>

      <div className="mt-3.5 flex flex-col gap-4">
        <Field label={t("Múi giờ", "Time zone")} htmlFor={value.timezone.mode === "fixed" ? ids.tz : undefined} error={errors.timezone}>
          <Segmented size="sm" label={t("Cách chọn múi giờ", "Time zone source")} value={value.timezone.mode} options={modes(t("Giờ", "Time"), "tz")} onChange={(m) => setTz(m)} />
          {value.timezone.mode === "fixed" && (
            <>
              <TextInput
                id={ids.tz}
                list={ids.zones}
                value={value.timezone.value ?? ""}
                onChange={(e) => setTz("fixed", e.target.value)}
                placeholder={t("Ví dụ: America/New_York", "Example: America/New_York")}
                spellCheck={false}
                autoComplete="off"
                className="font-mono"
                invalid={!!errors.timezone}
              />
              <datalist id={ids.zones}>
                {zones.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </>
          )}
        </Field>

        <Field
          label={t("Ngôn ngữ trang web và menu Chrome", "Website and Chrome menu language")}
          htmlFor={value.language.mode === "fixed" ? ids.lang : undefined}
          error={errors.language}
          hint={value.language.mode === "system" ? t("Giữ nguyên ngôn ngữ đang cài trong Chrome của hồ sơ.", "Keeps the language already set in this profile's Chrome.") : t("Menu Chrome đổi theo cho khớp, như máy ở nước đó. Chọn “Như Chrome” nếu muốn giữ tiếng Việt.", "Chrome's menus switch to match, like a computer in that country. Choose “Chrome default” to keep your current language.")}
        >
          <Segmented size="sm" label={t("Cách chọn ngôn ngữ", "Language source")} value={value.language.mode} options={modes(t("Ngôn ngữ", "Language"), "lang")} onChange={(m) => setLang(m)} />
          {value.language.mode === "fixed" && (
            <SelectInput id={ids.lang} value={value.language.value ?? "en-US"} onChange={(e) => setLang("fixed", e.target.value)} invalid={!!errors.language}>
              {LANGUAGE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {languageLabel(p.id)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
      </div>

      {showPreview && (
      <div role="status" className={cx("mt-3.5 flex items-start gap-2 rounded-field px-3 py-2.5 text-[13px] leading-snug", preview && !preview.ok ? "bg-bad-soft text-bad-ink" : "bg-surface text-ink-2")}>
        {preview === null ? (
          <>
            <Info className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden />
            <span>{t("Khi mở Chrome, app kiểm IP qua proxy rồi đặt giờ/ngôn ngữ theo nước đó. Bấm “Kiểm proxy” để xem trước.", "When Chrome opens, the app checks the IP through the proxy, then sets time and language for that country. Click “Check proxy” to preview.")}</span>
          </>
        ) : preview.ok ? (
          <>
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok-ink" aria-hidden />
            <span>
              {t("Khi mở Chrome:", "When opening Chrome:")} <span className="font-medium text-ink">{t(describeIdentity(preview.value))}</span>
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{preview.error}</span>
          </>
        )}
      </div>
      )}
    </section>
  );
}
