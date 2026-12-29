/**
 * The OAuth consent page (docs/build-2.3 AC-OAU-04), served by the app on its remote address. Self-contained:
 * no external script, style, image or font, so nothing a registered client chooses reaches the browser except
 * escaped text. Colours mirror the studio tokens (src/studio/studio.css) as literal values because this page
 * is rendered by the main process, outside the React bundle.
 */
import type { ApiScope } from "../../../../src/studio/api";

export type ConsentLocale = "vi" | "en";

export const consentLocale = (acceptLanguage: string | undefined): ConsentLocale => (/^\s*vi\b/i.test(acceptLanguage ?? "") ? "vi" : "en");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const T = {
  vi: {
    tag: "GFlow4AI · Kết nối agent",
    title: (app: string) => `${app} muốn dùng GFlow4AI của bạn`,
    lead: "Ứng dụng này sẽ gửi việc tạo ảnh/video tới app GFlow4AI trên máy Windows của bạn, dùng tài khoản Google Flow và credit của bạn.",
    back: "Sau khi cho phép, trình duyệt quay về",
    perms: "Quyền xin",
    keyLabel: "Dán khoá API có bật “Dùng từ xa”",
    keyHint: "Tạo trong app: Cài đặt › API & agent › Tạo khoá, bật Dùng từ xa. Ứng dụng nhận đúng quyền và trần credit của khoá này; thu hồi khoá là ngắt luôn.",
    allow: "Cho phép",
    deny: "Từ chối",
    warn: "Chỉ cho phép khi chính bạn vừa bấm kết nối trong ứng dụng này. Không dán khoá nếu ai đó gửi link này cho bạn.",
    expires: "Trang này hết hạn sau 10 phút.",
    scope: { read: "Xem trạng thái, model, việc và tải kết quả của chính kết nối", generate: "Tạo ảnh/video, sửa/nối/nâng chất lượng (tốn credit), huỷ việc", characters: "Tạo và sửa nhân vật dùng chung trong app" } as Record<ApiScope, string>,
    errorTitle: "Không kết nối được",
    doneTitle: "Đã từ chối",
    doneBody: "Bạn có thể đóng trang này.",
  },
  en: {
    tag: "GFlow4AI · Agent connection",
    title: (app: string) => `${app} wants to use your GFlow4AI`,
    lead: "This app will send image/video jobs to the GFlow4AI app on your Windows computer, using your Google Flow accounts and credits.",
    back: "After you allow it, your browser returns to",
    perms: "Requested permissions",
    keyLabel: "Paste an API key with “Remote use” turned on",
    keyHint: "Create one in the app: Settings › API & agent › Create key, with Remote use on. The app gets exactly this key's permissions and credit cap; revoking the key disconnects it.",
    allow: "Allow",
    deny: "Deny",
    warn: "Only allow this if you just pressed connect in this app yourself. Never paste a key because someone sent you this link.",
    expires: "This page expires in 10 minutes.",
    scope: { read: "View status, models, jobs and download this connection's results", generate: "Create images/videos, edit/extend/upscale (uses credits), cancel jobs", characters: "Create and edit shared characters in the app" } as Record<ApiScope, string>,
    errorTitle: "Cannot connect",
    doneTitle: "Denied",
    doneBody: "You can close this page.",
  },
};

const CSS = `
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:28px 16px;font:15px/1.55 "Segoe UI",system-ui,-apple-system,sans-serif;color:oklch(0.2 0.012 165);
background:radial-gradient(1200px 600px at 10% -10%,oklch(0.95 0.04 163),transparent 60%),oklch(0.985 0.004 160);display:flex;justify-content:center;align-items:flex-start}
.card{width:100%;max-width:460px;background:oklch(1 0 0 / .92);border:1px solid oklch(0.2 0.012 165 / .1);border-radius:22px;padding:26px 24px;box-shadow:0 18px 44px oklch(0.2 0.03 165 / .1)}
.tag{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:oklch(0.40 0.10 163);font-weight:600}
.dot{width:22px;height:22px;border-radius:7px;background:linear-gradient(135deg,oklch(0.62 0.13 170),oklch(0.48 0.12 163));display:inline-block}
h1{font-size:20px;line-height:1.3;margin:14px 0 6px;letter-spacing:-.01em}
p{margin:8px 0;color:oklch(0.42 0.022 165)}
.box{margin:16px 0;border:1px solid oklch(0.2 0.012 165 / .08);border-radius:14px;padding:4px 14px;background:oklch(0.99 0.004 160)}
.row{display:flex;justify-content:space-between;gap:14px;padding:10px 0;font-size:14px}
.row+.row{border-top:1px solid oklch(0.2 0.012 165 / .08)}
.row b{text-align:right;word-break:break-all;font-weight:600}
ul{list-style:none;margin:4px 0 0;padding:0}
li{position:relative;padding:6px 0 6px 20px;font-size:14px;color:oklch(0.3 0.015 165)}
li:before{content:"";position:absolute;left:3px;top:13px;width:8px;height:8px;border-radius:50%;background:oklch(0.48 0.12 163)}
label{display:block;font-weight:600;font-size:14px;margin:18px 0 6px}
input[type=password]{width:100%;height:46px;border-radius:12px;border:1px solid oklch(0.2 0.012 165 / .2);padding:0 14px;font:14px ui-monospace,Consolas,monospace;background:oklch(1 0 0)}
input[type=password]:focus{outline:3px solid oklch(0.48 0.12 163 / .25);border-color:oklch(0.48 0.12 163)}
.hint{font-size:12.5px;color:oklch(0.47 0.022 165);margin-top:6px}
.err{margin:14px 0 0;padding:10px 12px;border-radius:12px;background:oklch(0.578 0.206 29 / .1);color:oklch(0.459 0.181 28.3);font-size:14px}
.warn{margin:16px 0 0;padding:10px 12px;border-radius:12px;background:oklch(0.8 0.12 85 / .16);color:oklch(0.42 0.08 70);font-size:13px}
.actions{display:flex;gap:10px;margin-top:20px}
button{flex:1;height:46px;border-radius:999px;border:0;font:600 15px "Segoe UI",system-ui,sans-serif;cursor:pointer}
.allow{background:oklch(0.48 0.12 163);color:oklch(1 0 0)}
.allow:hover{background:oklch(0.44 0.12 163)}
.deny{background:oklch(0.2 0.012 165 / .06);color:oklch(0.2 0.012 165)}
.foot{margin-top:14px;font-size:12px;color:oklch(0.49 0.022 165);text-align:center}
`;

function shell(locale: ConsentLocale, title: string, body: string): string {
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${esc(title)}</title><style>${CSS}</style></head><body><main class="card">${body}</main></body></html>`;
}

export interface ConsentPage {
  locale: ConsentLocale;
  consentId: string;
  clientName: string;
  redirectHost: string;
  scopes: ApiScope[];
  error?: string | null | undefined;
}

export function consentHtml(c: ConsentPage): string {
  const t = T[c.locale];
  const perms = c.scopes.map((s) => `<li>${esc(t.scope[s])}</li>`).join("");
  return shell(
    c.locale,
    t.title(c.clientName),
    `<div class="tag"><span class="dot" aria-hidden="true"></span>${esc(t.tag)}</div>
<h1>${esc(t.title(c.clientName))}</h1>
<p>${esc(t.lead)}</p>
<div class="box"><div class="row"><span>${esc(t.back)}</span><b>${esc(c.redirectHost)}</b></div><div class="row"><span>${esc(t.perms)}</span></div><ul>${perms}</ul><div style="height:8px"></div></div>
<form method="post" action="/oauth/authorize" autocomplete="off">
<input type="hidden" name="consent" value="${esc(c.consentId)}">
<label for="key">${esc(t.keyLabel)}</label>
<input id="key" name="key" type="password" inputmode="text" spellcheck="false" autocapitalize="off" placeholder="fsk_…" autofocus>
<div class="hint">${esc(t.keyHint)}</div>
${c.error ? `<div class="err" role="alert">${esc(c.error)}</div>` : ""}
<div class="warn">${esc(t.warn)}</div>
<div class="actions"><button class="deny" type="submit" name="action" value="deny">${esc(t.deny)}</button><button class="allow" type="submit" name="action" value="approve">${esc(t.allow)}</button></div>
</form>
<div class="foot">${esc(t.expires)}</div>`,
  );
}

export function messageHtml(locale: ConsentLocale, kind: "error" | "denied", detail?: string): string {
  const t = T[locale];
  const title = kind === "error" ? t.errorTitle : t.doneTitle;
  return shell(locale, title, `<div class="tag"><span class="dot" aria-hidden="true"></span>${esc(t.tag)}</div><h1>${esc(title)}</h1><p>${esc(detail ?? t.doneBody)}</p>`);
}

/** Security headers of every consent page; form posts may only go to us and on to the client's own origin. */
export function consentHeaders(redirectOrigin: string | null): Record<string, string> {
  return {
    "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; form-action 'self'${redirectOrigin ? " " + redirectOrigin : ""}; frame-ancestors 'none'; base-uri 'none'`,
    "x-frame-options": "DENY",
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
  };
}
