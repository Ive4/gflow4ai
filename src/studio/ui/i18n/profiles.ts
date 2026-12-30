import type { Pattern } from "./types";

/**
 * Text produced by profile, proxy, network, identity, bulk-add and time-format rules (src/studio/domain) and by
 * shared UI helpers that throw errors. UI copy itself uses t(zh, en) and is not repeated here.
 */
export const EXACT: Record<string, string> = {
  "星光": "Starlight",
  // domain/profile.ts — validation
  "请输入配置文件名称": "Give the profile a name",
  "名称包含不允许的字符": "The name has characters that aren't allowed",
  "已存在同名配置文件": "A profile with this name already exists",
  "请选择一个头像": "Choose an avatar",
  // domain/profile.ts — session and Chrome status
  "可能已登录": "Looks signed in",
  "需要登录 Google": "Needs Google sign-in",
  "会话状态未知": "Session unknown",
  "普通 Chrome 已打开": "Plain Chrome is open",
  "Chrome 已打开": "Chrome is open",
  "正在打开 Chrome": "Opening Chrome",
  "正在关闭": "Closing",
  "Chrome 出错": "Chrome error",
  "Chrome 已关闭": "Chrome is closed",
  "出错": "Error",
  "代理出错": "Proxy error",
  "正在打开…": "Opening…",
  "正在登录": "Signing in",
  "需要登录": "Needs sign-in",
  "已打开": "Open",
  "Chrome 休眠 · Flow 运行中": "Chrome resting · Flow working",
  "就绪": "Ready",
  "已关闭": "Closed",
  // domain/proxy.ts — parsing errors
  "请输入代理": "Enter a proxy",
  "代理不能包含空格": "The proxy can't contain spaces",
  "缺少代理地址": "The proxy address is missing",
  "代理用户名或密码编码有误": "The proxy username or password is wrongly encoded",
  "@ 之前缺少代理用户名": "The proxy username before @ is missing",
  "请使用 host:port 格式，例如 1.2.3.4:8080": "Use host:port, for example 1.2.3.4:8080",
  "端口必须是 1 到 65535 之间的数字": "The port must be a number from 1 to 65535",
  "代理同时包含 user@ 和 :user:pass — 请只使用其中一种格式": "The proxy has both user@ and :user:pass — use only one form",
  "请使用 host:port:user:pass 格式": "Use host:port:user:pass",
  // domain/network.ts
  "请选择有效的时区，例如 America/New_York": "Choose a valid time zone, for example America/New_York",
  "请选择一种语言": "Choose a language",
  "尚未检查代理，暂时无法确定时区": "The proxy hasn't been checked yet, so the time zone is unknown",
  "尚未检查代理，暂时无法确定语言": "The proxy hasn't been checked yet, so the language is unknown",
  "未知国家/地区": "unknown country",
  "本机时间": "This PC's time",
  "Chrome 默认语言": "Chrome's language",
  // domain/identity.ts
  "未知": "Unknown",
  "无法读取": "Couldn't read",
  "网站看到的 IP": "IP websites see",
  "此配置文件未使用代理 — 这是本机 IP。": "This profile uses no proxy — this is your PC's IP.",
  "IP 检测页在 Chrome 中未响应 — 请稍后重试。": "The IP check page didn't respond in Chrome — try again later.",
  "网站看到的正是代理 IP。": "Websites see the proxy's IP.",
  "IP 与代理检查时不同，但属于同一国家/地区 — 代理会按连接轮换 IP。": "A different IP than the proxy check, but the same country — the proxy rotates IPs per connection.",
  "网站看到的 IP 与代理 IP 不同 — Chrome 可能未走此代理。": "Websites see a different IP than the proxy — Chrome may not be going through this proxy.",
  "国家/地区": "Country",
  "根据本机 IP 判断。": "From this PC's IP.",
  "数据不足，无法比对国家/地区。": "Not enough data to compare countries.",
  "与打开 Chrome 时的国家/地区一致。": "Same country as when Chrome opened.",
  "IP 所属国家/地区已与打开 Chrome 时不同 — 时间和语言仍沿用旧地区。请关闭后重新打开 Chrome。":
    "The IP moved to another country since Chrome opened — time and language still follow the old one. Close and reopen Chrome.",
  "时区": "Time zone",
  "此配置文件使用本机时间。": "The profile uses this PC's time.",
  "网站看到的正是此配置文件的时区。": "Websites see the profile's time.",
  "网站看到的时区与配置文件不一致 — 请关闭后重新打开 Chrome。": "Websites see a different time than the profile — close and reopen Chrome.",
  "语言": "Language",
  "此配置文件沿用 Chrome 默认语言。": "The profile keeps Chrome's language.",
  "网站看到的正是此配置文件的语言。": "Websites see the profile's language.",
  "页面语言与配置文件不一致 — 请关闭后重新打开 Chrome。": "The page language differs from the profile — close and reopen Chrome.",
  "无法测试": "Couldn't test",
  "浏览器无法运行 WebRTC 测试。": "The browser couldn't run the WebRTC test.",
  "未暴露地址": "No address exposed",
  "未使用代理 — WebRTC 可看到本机网络。": "No proxy — WebRTC sees this PC's network.",
  "WebRTC 未暴露代理之外的 IP。": "WebRTC exposes no IP outside the proxy.",
  "WebRTC 暴露了代理之外的地址 — 请关闭后重新打开 Chrome 以应用 WebRTC 策略。":
    "WebRTC exposes an address outside the proxy — close and reopen Chrome to apply the WebRTC policy.",
  "网站看到的 IP、国家/地区、时区和语言均与配置文件一致。": "Websites see the profile's IP, country, time and language.",
  "此配置文件未使用代理 — 网站看到的是本机网络。": "This profile uses no proxy — websites see this PC's network.",
  // domain/bulk.ts
  "账号": "Account",
  "无代理 · 本机 IP": "No proxy · this PC's IP",
  "与上方某行代理重复": "Same proxy as a row above",
  // domain/format.ts
  "暂无": "never",
  "刚刚": "just now",
  // context.tsx
  "发生未知错误 — 请稍后重试": "Something went wrong — try again later",
  "操作失败": "Couldn't do that",
  // ui/captureFrame.ts
  "无法截取画面帧": "Couldn't capture the frame",
  "此电脑无法绘制画面帧": "This PC couldn't draw the frame",
  "视频加载超时 — 请重试": "The video took too long to load — try again",
  "无法打开视频以获取最后一帧": "Couldn't open the video to take its last frame",
  "视频没有画面": "The video has no picture",
  "无法打开图片": "Couldn't open the image",
  // ui/copyText.ts
  "无法复制 — 请选中文字后按 Ctrl+C": "Couldn't copy — select the text and press Ctrl+C",
  // ui/Avatar.tsx — avatar names
  "场记板": "Clapperboard",
  "摄像机": "Camera",
  "胶片卷": "Film reel",
  "星星": "Star",
  "月亮": "Moon",
  "播放键": "Play button",
  "电影票": "Movie ticket",
  "云朵": "Cloud",
};

/** Simplified Chinese country and language names produced by Intl.DisplayNames(["zh-CN"]) → English. */
let names: Map<string, string> | null = null;
function displayNames(): Map<string, string> {
  if (names) return names;
  names = new Map();
  try {
    const zhR = new Intl.DisplayNames(["zh-CN"], { type: "region" });
    const enR = new Intl.DisplayNames(["en"], { type: "region" });
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of A)
      for (const b of A) {
        const code = a + b;
        const z = zhR.of(code);
        const e = enR.of(code);
        if (z && e && z !== code) names.set(z, e);
      }
    const zhL = new Intl.DisplayNames(["zh-CN"], { type: "language" });
    const enL = new Intl.DisplayNames(["en"], { type: "language" });
    const tags = ["en", "en-US", "en-GB", "en-AU", "en-CA", "en-IN", "vi", "vi-VN", "ja", "ja-JP", "ko", "ko-KR", "zh", "zh-TW", "zh-CN", "zh-HK", "th", "th-TH", "id", "id-ID", "ms", "ms-MY", "de", "de-DE", "fr", "fr-FR", "es", "es-ES", "es-MX", "pt", "pt-BR", "pt-PT", "it", "it-IT", "nl", "nl-NL", "ru", "ru-RU", "pl", "pl-PL", "tr", "tr-TR", "ar", "hi", "hi-IN", "fil", "fil-PH", "sv", "da", "nb", "fi", "cs", "uk", "he", "el", "hu", "ro"];
    for (const tag of tags) {
      const z = zhL.of(tag);
      const e = enL.of(tag);
      if (z && e && z !== tag) names.set(z, e);
    }
  } catch {
    /* Intl without display names: leave names untranslated */
  }
  return names;
}
const name = (v: string) => displayNames().get(v) ?? v;

const ago = (n: string, unit: string) => `${n} ${unit}${n === "1" ? "" : "s"} ago`;

export const PATTERNS: Pattern[] = [
  [/^名称最多 (\d+) 个字符$/, (n) => `Names can be at most ${n} characters`],
  [/^备注最多 (\d+) 个字符$/, (n) => `Notes can be at most ${n} characters`],
  [/^不支持代理类型 "(.+)" — 请使用 http、https 或 socks5$/, (s) => `Proxy type "${s}" isn't supported — use http, https or socks5`],
  [/^地址 "(.+)" 无效$/, (h) => `The address "${h}" isn't valid`],
  [/^无法确定代理 IP 的时区（(.+)）— 请在编辑配置文件中选择固定时区$/, (w) => `Couldn't work out the proxy IP's time zone (${name(w)}) — choose a fixed time zone in Edit profile`],
  [/^本机时间 \(([^)]+)\)$/, (off) => `This PC's time (${off})`],
  [/^本机时间( \([^)]+\))? · (.+)$/, (off, lang) => `This PC's time${off} · ${lang === "Chrome 默认语言" ? "Chrome's language" : name(lang)}`],
  [/^(.+?) 时间( \(UTC[^)]*\))? · (.+)$/, (city, off, lang) => `${city} time${off} · ${lang === "Chrome 默认语言" ? "Chrome's language" : name(lang)}`],
  [/^(.+?) 时间( \(UTC[^)]*\))?$/, (city, off) => `${city} time${off}`],
  [/^无法检查代理(?:：(.+))?。$/, (e) => (e ? `Couldn't check the proxy: ${e}.` : "Couldn't check the proxy.")],
  [/^(\d+) 个地址$/, (n) => `${n} address${n === "1" ? "" : "es"}`],
  [/^暴露了 (\d+) 个地址：(.+)$/, (n, list) => `${n} address${n === "1" ? "" : "es"} exposed: ${list}`],
  [/^有 (\d+) 项不匹配 — 请查看下方明细。$/, (n) => `${n} item${n === "1" ? "" : "s"} don't match — see each row below.`],
  [/^基本正常，但有 (\d+) 项需留意。$/, (n) => `OK, but ${n} item${n === "1" ? "" : "s"} need a second look.`],
  [/^(\d+) 秒前$/, (n) => ago(n, "second")],
  [/^(\d+) 分钟前$/, (n) => ago(n, "minute")],
  [/^(\d+) 小时前$/, (n) => ago(n, "hour")],
  [/^(\d+) 天前$/, (n) => ago(n, "day")],
];

/** Last resort after every exact entry and pattern: Simplified Chinese country/language names from Intl. */
export const FALLBACK = (zh: string): string => name(zh);
