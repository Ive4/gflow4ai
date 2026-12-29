import { Loader2 } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import type { Tone } from "../domain/profile";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export const TONE: Record<Tone, { pill: string; dot: string; text: string }> = {
  ok: { pill: "bg-ok-soft text-ok-ink", dot: "bg-ok", text: "text-ok-ink" },
  warn: { pill: "bg-warn-soft text-warn-ink", dot: "bg-warn", text: "text-warn-ink" },
  bad: { pill: "bg-bad-soft text-bad-ink", dot: "bg-bad", text: "text-bad-ink" },
  idle: { pill: "bg-idle-soft text-ink-2", dot: "bg-idle", text: "text-ink-2" },
  live: { pill: "bg-live-soft text-brand-ink", dot: "bg-live", text: "text-brand-ink" },
  brand: { pill: "bg-brand-soft text-brand-ink", dot: "bg-brand", text: "text-brand-ink" },
};

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet" | "brand";
const VARIANT: Record<Variant, string> = {
  primary: "bg-brand text-on-ink hover:bg-brand-ink active:bg-brand/90 shadow-soft",
  secondary: "glass-card text-ink hover:bg-surface",
  ghost: "text-ink hover:bg-ink/5 active:bg-ink/10",
  danger: "bg-bad text-on-ink hover:bg-bad/90",
  quiet: "text-ink-2 hover:text-ink hover:bg-ink/5",
  brand: "bg-brand text-on-ink hover:bg-brand-ink",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant | undefined;
  size?: "sm" | "md" | "lg" | undefined;
  loading?: boolean | undefined;
  icon?: ReactNode | undefined;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background,color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
        size === "sm" ? "h-8 px-3 text-[13px]" : size === "lg" ? "h-12 px-6 text-base" : "h-10 px-4 text-sm",
        VARIANT[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: Variant | undefined;
  size?: "xs" | "sm" | "md" | "lg" | undefined;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "ghost", size = "md", className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40",
        size === "xs" ? "size-7" : size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-10",
        VARIANT[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

export function Pill({ tone, children, className, icon, pulse }: { tone: Tone; children: ReactNode; className?: string | undefined; icon?: ReactNode | undefined; pulse?: boolean | undefined }) {
  return (
    <span className={cx("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium", TONE[tone].pill, className)}>
      {icon ?? <span className={cx("size-1.5 rounded-full", TONE[tone].dot, pulse && "animate-pulse-dot")} aria-hidden />}
      {children}
    </span>
  );
}

export function Spinner({ className, label }: { className?: string | undefined; label?: string | undefined }) {
  return <Loader2 className={cx("size-4 animate-spin text-ink-2", className)} aria-label={label} role={label ? "status" : undefined} aria-hidden={label ? undefined : true} />;
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean | undefined }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 disabled:opacity-40", checked ? "bg-ink" : "bg-ink/15")}
    >
      <span className={cx("inline-block size-5 rounded-full bg-surface shadow transition-transform duration-150", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

/** WAI-ARIA radio group: one Tab stop; arrows / Home / End move and select. */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  size = "md",
}: {
  value: T;
  options: { value: T; label: ReactNode; icon?: ReactNode | undefined; disabled?: boolean | undefined; hint?: string | undefined; count?: number | undefined }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md" | undefined;
}) {
  const enabled = options.filter((o) => !o.disabled);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir && e.key !== "Home" && e.key !== "End") return;
    if (!enabled.length) return;
    e.preventDefault();
    const i = Math.max(0, enabled.findIndex((o) => o.value === value));
    const next = e.key === "Home" ? enabled[0] : e.key === "End" ? enabled[enabled.length - 1] : enabled[(i + dir + enabled.length) % enabled.length];
    if (!next) return;
    if (next.value !== value) onChange(next.value);
    e.currentTarget.querySelector<HTMLElement>(`[data-value="${String(next.value)}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cx("inline-flex items-center rounded-full bg-ink/5 p-1", size === "sm" ? "h-9" : "h-10")}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          data-value={String(o.value)}
          disabled={o.disabled}
          title={o.hint}
          onClick={() => onChange(o.value)}
          className={cx(
            "inline-flex h-full items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40",
            value === o.value ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
          )}
        >
          {o.icon}
          {o.label}
          {o.count != null && <span className={cx("tabular rounded-full px-1.5 text-[11px]", value === o.value ? "bg-ink/6 text-ink" : "text-ink-3")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean | undefined }>(function TextInput({ className, invalid, ...rest }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(
        "h-11 w-full rounded-field border bg-surface px-3.5 text-sm text-ink transition-[border,box-shadow] placeholder:text-ink-3 focus:outline-none focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--color-brand-soft)]",
        invalid ? "border-bad" : "border-line-strong",
        className,
      )}
      {...rest}
    />
  );
});

export const SelectInput = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean | undefined }>(function SelectInput({ className, invalid, ...rest }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(
        "h-11 w-full rounded-field border bg-surface px-3 text-sm text-ink transition-[border,box-shadow] focus:outline-none focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--color-brand-soft)]",
        invalid ? "border-bad" : "border-line-strong",
        className,
      )}
      {...rest}
    />
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean | undefined }>(function TextArea({ className, invalid, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(
        "w-full resize-none rounded-field border bg-surface px-3.5 py-2.5 text-sm text-ink transition-[border,box-shadow] placeholder:text-ink-3 focus:outline-none focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--color-brand-soft)]",
        invalid ? "border-bad" : "border-line-strong",
        className,
      )}
      {...rest}
    />
  );
});

export function Field({ label, hint, error, children, htmlFor, aside }: { label: string; hint?: ReactNode | undefined; error?: string | undefined | null; children: ReactNode; htmlFor?: string | undefined; aside?: ReactNode | undefined }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p className="text-[13px] text-bad-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] leading-snug text-ink-2">{hint}</p>
      ) : null}
    </div>
  );
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Modal dialog: portal, scrim, focus trap, Esc to close, focus restore. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 560,
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode | undefined;
  children?: ReactNode | undefined;
  footer?: ReactNode | undefined;
  width?: number | undefined;
  dismissable?: boolean | undefined;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useLayoutEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = panel.current;
    const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    return () => prev?.focus?.();
  }, [open]);

  if (!open || !mounted) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && dismissable) {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="studio-root fixed inset-0 z-[80] flex items-center justify-center bg-transparent p-6" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 animate-fade bg-scrim backdrop-blur-[2px]" onClick={dismissable ? onClose : undefined} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        style={{ maxWidth: width }}
        className="glass-strong relative flex max-h-[min(860px,calc(100vh-48px))] w-full animate-rise flex-col rounded-panel"
      >
        <div className="px-7 pb-2 pt-6">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {description && (
            <p id={descId} className="mt-1 text-sm text-ink-2">
              {description}
            </p>
          )}
        </div>
        <div className="scroll-area min-h-0 flex-1 px-7 py-3">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 px-7 pb-6 pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export interface MenuItem {
  label: string;
  icon?: ReactNode | undefined;
  onSelect: () => void;
  danger?: boolean | undefined;
  disabled?: boolean | undefined;
  hint?: string | undefined;
}

/** Small popup menu anchored to its trigger (right-aligned). */
export function Menu({ trigger, items, label }: { trigger: (props: { onClick: () => void; "aria-expanded": boolean; "aria-haspopup": "menu" }) => ReactNode; items: MenuItem[]; label: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      root.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? []);
    const i = list.indexOf(document.activeElement as HTMLElement);
    list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
  };
  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      {trigger({ onClick: () => setOpen((v) => !v), "aria-expanded": open, "aria-haspopup": "menu" })}
      {open && (
        <div role="menu" aria-label={label} className="glass-pop absolute right-0 top-full z-50 mt-1.5 min-w-52 animate-rise rounded-tile p-1.5">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              disabled={it.disabled}
              title={it.hint}
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
              className={cx(
                "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13px] font-medium outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                it.danger ? "text-bad-ink hover:bg-bad-soft focus-visible:bg-bad-soft" : "text-ink hover:bg-ink/5 focus-visible:bg-ink/5",
              )}
            >
              <span className="flex size-4 items-center justify-center" aria-hidden>
                {it.icon}
              </span>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-2">{children}</kbd>;
}

const OVERLAY_STACK: symbol[] = [];

/**
 * Modal surface without Dialog's header/footer chrome (lightbox, drawer): portal, scrim, focus trap, Esc closes,
 * focus returns to whatever opened it (AC-UI-02).
 */
export function Overlay({
  open,
  onClose,
  label,
  children,
  placement = "center",
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  placement?: "center" | "right" | undefined;
  className?: string | undefined;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => setMounted(true), []);
  useLayoutEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = panel.current;
    (el?.querySelector<HTMLElement>("[data-autofocus]") ?? el)?.focus();
    return () => prev?.focus?.();
  }, [open]);
  // Esc closes the top-most overlay even when focus left it (a click on a video, a re-rendered tile).
  useEffect(() => {
    if (!open) return;
    const me = Symbol("overlay");
    OVERLAY_STACK.push(me);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || OVERLAY_STACK[OVERLAY_STACK.length - 1] !== me) return;
      e.preventDefault();
      close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      OVERLAY_STACK.splice(OVERLAY_STACK.indexOf(me), 1);
    };
  }, [open]);
  if (!open || !mounted) return null;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") return; // handled once by the window listener above
    if (e.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  return createPortal(
    <div className={cx("studio-root fixed inset-0 z-[80] flex bg-transparent", placement === "right" ? "justify-end" : "items-center justify-center p-6")} onKeyDown={onKeyDown}>
      <div className="absolute inset-0 animate-fade bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cx("relative outline-none", placement === "right" ? "glass-strong m-3 flex w-[min(560px,calc(100vw-24px))] animate-rise flex-col rounded-panel" : "animate-rise", className)}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Anchored popup for pickers (composer settings, profile chooser, @ mentions): Esc and outside clicks close it and
 * focus goes back to the trigger. `placement` puts it above (composer at the bottom) or below the trigger.
 */
export function Popover({
  open,
  onClose,
  anchor,
  label,
  children,
  placement = "top-start",
  className,
}: {
  open: boolean;
  onClose: () => void;
  /** The element that opened it (focus returns here). */
  anchor: RefObject<HTMLElement | null>;
  label: string;
  children: ReactNode;
  placement?: "top-start" | "top-end" | "bottom-start" | "bottom-end" | undefined;
  className?: string | undefined;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Runs once per opening (not on every render, which would pull focus back while typing in the popover).
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || anchor.current?.contains(t)) return;
      close.current();
    };
    document.addEventListener("mousedown", onDown);
    const first = box.current?.querySelector<HTMLElement>("[data-autofocus]") ?? box.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? box.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      // Focus goes back to whatever opened it, unless the user already moved it somewhere else.
      const now = document.activeElement;
      if (!now || now === document.body || !now.isConnected) (opener?.isConnected ? opener : anchor.current)?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open) return null;
  const pos = {
    "top-start": "bottom-full left-0 mb-2",
    "top-end": "bottom-full right-0 mb-2",
    "bottom-start": "top-full left-0 mt-2",
    "bottom-end": "top-full right-0 mt-2",
  }[placement];
  return (
    <div
      ref={box}
      role="dialog"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className={cx("glass-pop absolute z-50 animate-rise rounded-panel", pos, className)}
    >
      {children}
    </div>
  );
}

/** Small round chip button used in the composer row and spec chips. */
export const Chip = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean | undefined; tone?: "plain" | "brand" | "violet" | undefined }>(function Chip(
  { active, tone = "plain", className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        "inline-flex h-9 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium transition-[background,border,color] duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        active ? "border-ink bg-ink text-on-ink" : tone === "brand" ? "border-transparent bg-brand-soft text-brand-ink hover:bg-brand-soft/80" : tone === "violet" ? "border-transparent bg-spark-2/12 text-ink hover:bg-spark-2/18" : "border-line-strong bg-surface/80 text-ink hover:bg-surface",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

/** Shimmering placeholder block (loading skeleton). */
export function Skeleton({ className }: { className?: string | undefined }) {
  return <div className={cx("shimmer-bg rounded-tile", className)} aria-hidden />;
}
