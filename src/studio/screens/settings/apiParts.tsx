/** Building blocks shared by the API & agent settings cards. */
import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { errorMessage, toast } from "../../context";
import { copyText } from "../../ui/copyText";
import { useStudioText } from "../../ui/Locale";
import { Button } from "../../ui/primitives";

export function Card({ icon, title, desc, aside, children }: { icon: ReactNode; title: string; desc?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  const t = useStudioText();
  return (
    <section className="glass-card rounded-panel p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-ink">
            <span className="flex size-7 items-center justify-center rounded-full bg-brand-soft text-brand-ink" aria-hidden>
              {icon}
            </span>
            {title}
          </h2>
          {desc && <p className="mt-1 text-[13px] text-ink-2">{desc}</p>}
        </div>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function CopyButton({ text, label = "Sao chép", size = "sm" }: { text: string; label?: string; size?: "sm" | "md" }) {
  const t = useStudioText();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <Button
      size={size}
      variant="secondary"
      icon={done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      onClick={() =>
        void copyText(text)
          .then(() => setDone(true))
          .catch((e) => toast({ tone: "bad", title: t("Chưa sao chép được", "Could not copy"), body: t(errorMessage(e)) }))
      }
    >
      {done ? t("Đã chép", "Copied") : t(label, label === "Sao chép" ? "Copy" : label)}
    </Button>
  );
}
