/** Tiny, pure parser for guide bodies (shared by the website and the app). */
export type Inline =
  | { k: "text"; v: string }
  | { k: "bold"; v: string }
  | { k: "code"; v: string }
  | { k: "link"; v: string; slug: string; href: string };

export type Block =
  | { k: "p"; v: Inline[] }
  | { k: "ul"; v: Inline[][] }
  | { k: "code"; v: string };

const INLINE = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of src.matchAll(INLINE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ k: "text", v: src.slice(last, i) });
    if (m[1] !== undefined) out.push({ k: "bold", v: m[1] });
    else if (m[2] !== undefined) out.push({ k: "code", v: m[2] });
    else if (m[3] !== undefined && m[4] !== undefined) {
      const href = m[4];
      const slug = href.startsWith("/docs/") ? href.slice(6).replace(/[#?].*$/, "") : "";
      out.push({ k: "link", v: m[3], slug, href });
    }
    last = i + m[0].length;
  }
  if (last < src.length) out.push({ k: "text", v: src.slice(last) });
  return out;
}

export function parseBody(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r/g, "").split("\n");
  let para: string[] = [];
  let list: string[] = [];
  let code: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ k: "p", v: parseInline(para.join(" ")) });
    if (list.length) blocks.push({ k: "ul", v: list.map(parseInline) });
    if (code.length) blocks.push({ k: "code", v: code.join("\n") });
    para = [];
    list = [];
    code = [];
  };
  for (const raw of lines) {
    if (/^( {4}|\t)/.test(raw) && raw.trim()) {
      if (!code.length) flush();
      code.push(raw.replace(/^( {4}|\t)/, ""));
      continue;
    }
    if (code.length) flush();
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (/^[-•] /.test(line)) {
      if (para.length) {
        blocks.push({ k: "p", v: parseInline(para.join(" ")) });
        para = [];
      }
      list.push(line.slice(2));
      continue;
    }
    if (list.length) {
      blocks.push({ k: "ul", v: list.map(parseInline) });
      list = [];
    }
    para.push(line);
  }
  flush();
  return blocks;
}

/** Plain text of a body, for search. */
export function plainText(src: string): string {
  return src.replace(/\*\*|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
