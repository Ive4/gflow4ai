import { useState, type ReactNode } from "react";
import { guideArticle, parseBody, parseInline, pick, type GuideArticle, type GuideCode, type GuideLocale, type Inline } from "./index";

/**
 * Renders one guide article with neutral `guide-*` classes.
 * The website styles them in site.css, the app in studio.css.
 */
export type LinkRenderer = (slug: string, label: string, key: string) => ReactNode;
/** Renders a step's screenshot (the website); the offline app passes none. */
export type ShotRenderer = (shotId: string, step: number) => ReactNode;

/** Anchor of step n (1-based), shared by the article and any table of contents. */
export const stepAnchor = (n: number) => `step-${n}`;

const T = {
  before: { en: "Before you start", vi: "Trước khi bắt đầu" },
  steps: { en: "Steps", vi: "Các bước" },
  success: { en: "When it worked", vi: "Khi đã xong" },
  trouble: { en: "If something goes wrong", vi: "Nếu gặp trục trặc" },
  related: { en: "Related guides", vi: "Bài liên quan" },
  tip: { en: "Tip", vi: "Mẹo" },
  warn: { en: "Important", vi: "Lưu ý" },
  copy: { en: "Copy", vi: "Sao chép" },
  copied: { en: "Copied", vi: "Đã chép" },
  copyFail: { en: "Select and copy", vi: "Hãy bôi đen để chép" },
} as const;

function CodeBlock({ code, locale, link, base }: { code: GuideCode; locale: GuideLocale; link: LinkRenderer; base: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const copy = () => {
    const done = (ok: boolean) => {
      setState(ok ? "ok" : "fail");
      setTimeout(() => setState("idle"), 1800);
    };
    if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(code.text).then(() => done(true), () => done(false));
    else done(false);
  };
  return (
    <figure className="guide-codeblock">
      <figcaption>
        <span className="guide-code-lang">{code.lang}</span>
        {code.caption && (
          <span className="guide-code-caption">
            <Inlines v={parseInline(pick(code.caption, locale))} link={link} base={`${base}-cap`} />
          </span>
        )}
        <button type="button" className="guide-copy" onClick={copy} aria-live="polite">
          {pick(state === "ok" ? T.copied : state === "fail" ? T.copyFail : T.copy, locale)}
        </button>
      </figcaption>
      <pre className="guide-code">
        <code>{code.text}</code>
      </pre>
    </figure>
  );
}

function Inlines({ v, link, base }: { v: Inline[]; link: LinkRenderer; base: string }) {
  return (
    <>
      {v.map((x, i) => {
        const key = `${base}-${i}`;
        if (x.k === "bold") return <strong key={key}>{x.v}</strong>;
        if (x.k === "code") return <code key={key}>{x.v}</code>;
        if (x.k === "link") {
          if (x.slug && guideArticle(x.slug)) return link(x.slug, x.v, key);
          if (/^https?:\/\//.test(x.href))
            return (
              <a key={key} href={x.href} target="_blank" rel="noreferrer">
                {x.v}
              </a>
            );
          return <span key={key}>{x.v}</span>;
        }
        return <span key={key}>{x.v}</span>;
      })}
    </>
  );
}

export function GuideBody({ src, link, base = "b" }: { src: string; link: LinkRenderer; base?: string }) {
  return (
    <>
      {parseBody(src).map((b, i) => {
        const key = `${base}-${i}`;
        if (b.k === "ul")
          return (
            <ul key={key}>
              {b.v.map((li, j) => (
                <li key={j}>
                  <Inlines v={li} link={link} base={`${key}-${j}`} />
                </li>
              ))}
            </ul>
          );
        if (b.k === "code")
          return (
            <pre key={key} className="guide-code">
              <code>{b.v}</code>
            </pre>
          );
        return (
          <p key={key}>
            <Inlines v={b.v} link={link} base={key} />
          </p>
        );
      })}
    </>
  );
}

export function GuideArticleBody({ article: a, locale, link, extra, shot }: { article: GuideArticle; locale: GuideLocale; link: LinkRenderer; extra?: ReactNode; shot?: ShotRenderer }) {
  const p = (l: { en: string; vi: string }) => pick(l, locale);
  const related = a.related.map(guideArticle).filter((x): x is GuideArticle => !!x);
  return (
    <div className="guide-article">
      <p className="guide-summary">
        <Inlines v={parseInline(p(a.summary))} link={link} base="sum" />
      </p>
      {extra}
      {a.before.length > 0 && (
        <section className="guide-before" aria-labelledby="guide-before">
          <h2 id="guide-before">{p(T.before)}</h2>
          <ul>
            {a.before.map((b, i) => (
              <li key={i}>
                <Inlines v={parseInline(p(b))} link={link} base={`bf-${i}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="guide-steps">
        <h2 id="guide-steps" className="guide-sr">
          {p(T.steps)}
        </h2>
        <ol className="guide-steps">
          {a.steps.map((s, i) => (
            <li key={i} id={stepAnchor(i + 1)} className="guide-step">
              <h3>
                <span className="guide-step-n" aria-hidden>
                  {i + 1}
                </span>
                {p(s.title).replace(/^\d+[.)]\s*/, "")}
              </h3>
              <GuideBody src={p(s.body)} link={link} base={`s${i}`} />
              {s.code && <CodeBlock code={s.code} locale={locale} link={link} base={`c${i}`} />}
              {s.shot && shot ? shot(s.shot, i + 1) : null}
              {s.tip && (
                <div className="guide-callout guide-tip">
                  <strong>{p(T.tip)}</strong> <GuideBody src={p(s.tip)} link={link} base={`t${i}`} />
                </div>
              )}
              {s.warning && (
                <div className="guide-callout guide-warn">
                  <strong>{p(T.warn)}</strong> <GuideBody src={p(s.warning)} link={link} base={`w${i}`} />
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>
      <section className="guide-success" aria-labelledby="guide-success">
        <h2 id="guide-success">{p(T.success)}</h2>
        <GuideBody src={p(a.success)} link={link} base="ok" />
      </section>
      {a.troubleshoot.length > 0 && (
        <section aria-labelledby="guide-trouble">
          <h2 id="guide-trouble">{p(T.trouble)}</h2>
          <div className="guide-faq">
            {a.troubleshoot.map((x, i) => (
              <details key={i}>
                <summary>{p(x.q)}</summary>
                <GuideBody src={p(x.a)} link={link} base={`q${i}`} />
              </details>
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section aria-labelledby="guide-related">
          <h2 id="guide-related">{p(T.related)}</h2>
          <ul className="guide-related">
            {related.map((r) => (
              <li key={r.slug}>{link(r.slug, p(r.title), `rel-${r.slug}`)}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
