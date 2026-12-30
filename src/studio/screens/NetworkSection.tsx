import { useStudioText } from "../ui/Locale";
import { AlertTriangle, CheckCircle2, Clock3, Info } from "lucide-react";
import { useId, useMemo } from "react";
import type { ProxyCheck } from "../api";
import { allTimeZones, describeIdentity, LANGUAGE_PRESETS, languageLabel, resolveNetwork, type FollowMode, type NetworkErrors, type NetworkPrefs } from "../domain/network";
import { cx, Field, Segmented, SelectInput, TextInput } from "../ui/primitives";

/**
 * "时间与语言" block of the profile editor. Default is to follow the proxy's exit; the preview is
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
    { value: "proxy", label: t("跟随代理 IP", "Follow proxy IP"), hint: hasProxy ? t(`${label}跟随代理 IP 所在国家/地区`, `${label} follows the proxy IP's country`) : t("此配置文件未使用代理，将沿用本机设置", "This profile has no proxy, so it uses this PC's values") },
    { value: "fixed", label: t("固定选择", "Fixed") },
    { value: "system", label: kind === "tz" ? t("跟随本机", "Follow this PC") : t("Chrome 默认", "Chrome default") },
  ];

  const setTz = (mode: FollowMode, v: string | null = value.timezone.value) => onChange({ ...value, timezone: { mode, value: mode === "fixed" ? v : null } });
  const setLang = (mode: FollowMode, v: string | null = value.language.value) => onChange({ ...value, language: { mode, value: mode === "fixed" ? (v ?? "en-US") : null } });

  return (
    <section className="rounded-tile bg-canvas-deep/60 p-4" aria-labelledby={`${ids.tz}-h`}>
      <div id={`${ids.tz}-h`} className="flex items-center gap-2 text-[13px] font-medium text-ink">
        <Clock3 className="size-4 text-ink-2" aria-hidden />
        {t("Chrome 中的时间与语言", "Time & language in Chrome")}
      </div>
      <p className="mt-1 text-[12px] leading-snug text-ink-2">{t("避免网站看到“美国 IP 却配北京时间”的矛盾情况。Chrome 仍是真实浏览器，仅调整这两项参数。", "So websites don't see “a US IP with a Beijing clock”. Chrome stays real Chrome; only these values are set.")}</p>

      <div className="mt-3.5 flex flex-col gap-4">
        <Field label={t("时区", "Time zone")} htmlFor={value.timezone.mode === "fixed" ? ids.tz : undefined} error={errors.timezone ? t(errors.timezone) : undefined}>
          <Segmented size="sm" label={t("时区来源", "Time zone source")} value={value.timezone.mode} options={modes(t("时间", "Time"), "tz")} onChange={(m) => setTz(m)} />
          {value.timezone.mode === "fixed" && (
            <>
              <TextInput
                id={ids.tz}
                list={ids.zones}
                value={value.timezone.value ?? ""}
                onChange={(e) => setTz("fixed", e.target.value)}
                placeholder={t("例如：America/New_York", "Example: America/New_York")}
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
          label={t("网页与 Chrome 菜单语言", "Website and Chrome menu language")}
          htmlFor={value.language.mode === "fixed" ? ids.lang : undefined}
          error={errors.language ? t(errors.language) : undefined}
          hint={value.language.mode === "system" ? t("保留此配置文件 Chrome 中已设置的语言。", "Keeps the language already set in this profile's Chrome.") : t("Chrome 菜单会同步切换以匹配目标地区。如希望保留中文，请选择“Chrome 默认”。", "Chrome's menus switch to match, like a computer in that country. Choose “Chrome default” to keep your current language.")}
        >
          <Segmented size="sm" label={t("语言来源", "Language source")} value={value.language.mode} options={modes(t("语言", "Language"), "lang")} onChange={(m) => setLang(m)} />
          {value.language.mode === "fixed" && (
            <SelectInput id={ids.lang} value={value.language.value ?? "en-US"} onChange={(e) => setLang("fixed", e.target.value)} invalid={!!errors.language}>
              {LANGUAGE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(languageLabel(p.id))}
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
            <span>{t("打开 Chrome 时，应用会先通过代理检测 IP，再按对应国家/地区设置时间与语言。点击“检查代理”即可预览。", "When Chrome opens, the app checks the IP through the proxy, then sets time and language for that country. Click “Check proxy” to preview.")}</span>
          </>
        ) : preview.ok ? (
          <>
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok-ink" aria-hidden />
            <span>
              {t("打开 Chrome 时：", "When opening Chrome:")} <span className="font-medium text-ink">{t(describeIdentity(preview.value))}</span>
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t(preview.error)}</span>
          </>
        )}
      </div>
      )}
    </section>
  );
}
