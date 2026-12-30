/** Demo-only translations; domain rules and user-supplied values remain unchanged. */
import { StudioError } from "../api";
import { translateZh } from "../ui/i18n";

export const DEMO_EN: Record<string, string> = {
  "普通 Chrome 无法通过应用控制 — 请直接在 Chrome 窗口中操作": "Standard Chrome cannot be controlled from the app — use the Chrome window directly",
  "中国": "China",
  "上海": "Shanghai",
  "美国": "United States",
  "新加坡": "Singapore",
  "日本": "Japan",
  "东京": "Tokyo",
  "代理拒绝连接（407）— 请检查用户名和密码": "Proxy refused the connection (407) — check your username and password",
  "晨云": "Morning Cloud",
  "风景频道 — 主账号": "Landscape channel — main account",
  "Flow — 日出项目": "Flow — Sunrise Project",
  "Flow — 场景 02": "Flow — Scene 02",
  "Google 账号": "Google Account",
  "海风工作室": "Ocean Studio",
  "8 秒短视频": "8-second short videos",
  "Flow — 雨夜都市": "Flow — Rainy City",
  "Flow — 场景编辑": "Flow — Scene Editor",
  "美食频道": "Food Channel",
  "Flow — 素材库": "Flow — Library",
  "短片 01": "Short Film 01",
  "刚添加，正在登录": "Just added, signing in",
  "玩具测评": "Toy Reviews",
  "漫游旅行": "Chill Travels",
  "旧代理已过期": "Old proxy expired",
  "代理无法连接 — Chrome 已停止以防止泄露真实 IP": "Proxy connection failed — Chrome stopped to protect your real IP",
  "C:\\Users\\(示例)\\Documents\\Flow Studio": "C:\\Users\\Demo\\Videos\\GFlow4AI",
  "未找到配置文件": "Profile not found",
  "无法读取本机数据库（示例）": "Could not read the local database (sample)",
  "信息无效": "Invalid details",
  "请先关闭此配置文件的 Chrome 再删除": "Close this profile's Chrome before deleting it",
  "此配置文件尚未配置代理": "This profile has no proxy",
  "代理无法连接，因此未打开 Chrome": "Proxy connection failed, so Chrome was not opened",
  "无法将时间/语言与 IP 匹配 — 未打开 Chrome": "Could not match time/language to the IP — Chrome was not opened",
  "登录 – Google 账号": "Sign in – Google Account",
  "此配置文件的 Chrome 已关闭": "This profile's Chrome is closed",
  "普通 Chrome（登录中）无法收纳到应用内 — 请完成登录后点击“完成”": "Standard Chrome (signing in) cannot be parked in the app — finish signing in, then click Done",
  "操作无效": "Invalid action",
  "普通 Chrome 未附加应用控制 — 请先登录并点击“完成”，再以工作模式打开后检查": "Standard Chrome has no app controls — finish signing in, click Done, then open it for work and check again",
  "请先打开 Chrome": "Open Chrome first",
  "这是最后一个标签页 — 如需完全关闭请使用“关闭 Chrome”": "This is the last tab — use Close Chrome to close it completely",
  "暂无可平铺的工作 Chrome 窗口 — 普通 Chrome（登录中）无法从应用排列": "No Chrome windows are open for work — standard Chrome (signing in) cannot be arranged from the app",
  "此音色暂无试听样本": "No preview is available for this voice",
  "Google 检测到异常活动 — 请打开 Flow 检查后点击“恢复运行”": "Google detected unusual activity — open Flow to check, then click Resume",
  "林阿姨": "Auntie Lin",
  "巷口卖面条的阿姨，和蔼爱笑，说话语速缓慢温和。": "A kind, cheerful noodle vendor at the end of the lane who speaks slowly and warmly.",
  "陈大叔": "Uncle Chen",
  "开观光三轮车的大叔，性格开朗，爱讲老街故事。": "A cheerful pedicab driver who loves telling stories about the old town.",
  "低沉温暖的男声，略带沙哑": "A deep, warm male voice with a slightly husky tone",
  "上车吧孩子，叔带你逛一圈老街！": "Hop on, I'll take you for a ride around the old town!",
  "木桌上冒着热气的早间咖啡特写，晨光洒入，缓慢推镜": "Close-up of a steaming morning coffee on a wooden table in warm sunrise light, slow camera pan",
  "俯拍一碗热气腾腾的牛肉面，自然光": "Overhead view of a steaming bowl of beef noodle soup in natural light",
  "微笑的摊主递出一份刚出炉的法棍三明治": "A smiling street vendor hands a freshly baked baguette sandwich to a customer",
  "芭蕉叶上金黄酥脆的煎饼": "Crispy golden savory crepes on a banana leaf",
  "黄昏时分古镇老街的传统小吃摊": "A traditional street food stall in the old town at sunset",
  "街边冰茶，胶片摄影风格": "Sidewalk iced tea, shot in a film photography style",
  "@林阿姨端着一碗热腾腾的面条，笑着说：“热面来啦，快趁热吃吧！”": "@Auntie Lin carries a steaming bowl of noodles and says, “Hot noodles, fresh and ready! Enjoy!”",
  "无人机航拍日出时分的梯田云海": "Drone shot over terraced fields and clouds at sunrise",
  "Flow 报价 100 积分，超出单次任务 20 积分上限（可在设置中修改）": "Flow quoted 100 credits, exceeding the 20-credit per-job cap (change it in Settings)",
  "雨点落在铁皮屋顶上，暖黄灯光下升腾起薄雾": "Rain falls on a corrugated metal roof, mist rising in the warm yellow light",
  "应用已点击生成但未收到 Flow 回复 — 无法确认 Flow 是否已接收请求": "The app clicked Generate but received no response from Flow — submission is uncertain",
  "脚本 Agent": "Script Agent",
  "Claude.ai 远程": "Claude.ai remote",
  "水彩海报：纸船顺着雨后的老街漂流": "Watercolor poster: a paper boat floating down a rainy street",
  "纸船顺着雨后水渠漂流，电影感画面": "A paper boat floating along a rain-filled gutter, cinematic style",
  "清晨餐桌上热气腾腾的面条与早点": "A breakfast table with steaming bowls of noodles",
  "古镇夜晚的暖色灯笼倒映在河面上": "Warm old-town lanterns at night, reflected in the river",
  "古镇老街": "old town",
  "稻田": "rice fields",
  "水上集市": "floating market",
  "灯塔": "lighthouse",
  "未找到任务": "Job not found",
  "素材库中未找到此成品": "This result was not found in the library",
  "正在使用普通 Chrome 登录 — 完成后点击“完成”即可让应用使用此配置文件": "Standard Chrome is open for sign-in — click Done to let the app use this profile",
  "尚未登录 Google": "Not signed in to Google",
  "队列已暂停": "The queue is paused",
  "等待空闲配置文件": "Waiting for an available profile",
  "引用的角色已被删除 — 请移除对应的 @ 提及": "A character was deleted — remove its @ mention",
  "角色不存在": "Character no longer available",
  "素材库中未找到此视频": "This video was not found in the library",
  "已从 Flow 重新下载（示例）— 未重新生成，0 积分": "Downloaded again from Flow (sample) — no new generation, 0 credits",
  "已取消。Flow 已接收请求，积分已扣除且可能仍会完成生成；重试将仅下载成品。": "Cancelled. Flow accepted the request, so credits were charged and generation may still finish; Retry will only download the result.",
  "已取消。": "Cancelled.",
  "无法确认 Flow 上次是否已接收请求。请在 Flow 中检查；如无成品，请点击“重新生成”（可能消耗积分）。": "It is unclear whether Flow accepted the previous request. Check Flow; if there is no result, click Generate again (may cost credits).",
  "仅重新下载成品，不会重新生成": "Download results only, without generating again",
  "请重新选择视频": "Select the video again",
  "未找到角色": "Character not found",
  "请重新选择肖像图片": "Select the portrait again",
  "所选配置文件已不存在": "A selected profile no longer exists",
  "旧版 n8n": "Old n8n",
  "/mcp · tools/call flow_generate": "/mcp · tools/call flow_generate",
  "/mcp · tools/list": "/mcp · tools/list",
  "请先启用本机 API 服务器，远程访问连接将自动启动": "Start the local API server first, and the remote connection will start automatically",
  "端口已被占用": "Port is busy",
  "密钥信息无效": "Invalid key details",
  "未找到密钥": "Key not found",
  "请输入公网域名（例如 flow.example.com）": "Enter a public domain (e.g. flow.example.com)",
  "请粘贴来自 Cloudflare 的隧道 Token": "Paste the tunnel token from Cloudflare",
};

const RULES: [RegExp, string][] = [
  [/^更早的轮次 #(.*)（示例）：(.*)$/, "Older turn #$1 (sample): $2"],
  [/^正在准备角色 (.*)$/, "Preparing character $1"],
  [/^已有 (.*) 个配置文件正在生成（最多同时 (.*) 个）$/, "$1 profiles are generating (up to $2 at once)"],
  [/^已打开 (.*)\/(.*) 个 Chrome — 请关闭部分窗口或在设置中调高上限$/, "$1/$2 Chrome windows are open — close some or raise the limit in Settings"],
  [/^(.*)。未打开 Chrome 以避免时间\/语言与 IP 不一致。$/, "$1. Chrome was not opened to avoid a time/language mismatch with the IP."],
  [/^端口 (.*) 已被占用 — 请选择其他端口或关闭占用该端口的应用$/, "Port $1 is busy — choose another port or close the application using it"],
  [/^最多同时启用 (.*) 个密钥 — 请先吊销旧密钥$/, "Up to $1 active keys are allowed — revoke an old key"],
];

export function demoText(locale: "en" | "zh" = "zh"): (text: string) => string {
  return (text) => {
    if (locale !== "en") return text;
    if (DEMO_EN[text]) return DEMO_EN[text];
    for (const [pattern, replacement] of RULES) if (pattern.test(text)) return text.replace(pattern, replacement);
    return translateZh(text);
  };
}

export function demoError(locale: "en" | "zh" = "zh"): typeof StudioError {
  if (locale === "zh") return StudioError;
  const t = demoText(locale);
  return class extends StudioError {
    constructor(message: string, code = "error", fields?: Record<string, string>) {
      super(t(message), code, fields && Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, t(value)])));
    }
  };
}
