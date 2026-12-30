import { translateZh } from "./index";
import type { Pattern } from "./types";

/**
 * Text produced by composer, Flow job, character, light-wait and scheduling rules (src/studio/domain). UI copy itself
 * uses t(zh, en) and is not repeated here.
 */
export const EXACT: Record<string, string> = {
  // composer.ts — profile readiness for jobs
  "尚未登录 Google": "Not signed in to Google",
  "正在登录（普通 Chrome）": "Signing in (Plain Chrome)",
  "Chrome 已打开": "Chrome is open",
  "就绪 — 应用将自动打开 Chrome": "Ready — the app opens Chrome itself",
  "会话状态未知 — 应用将在运行时检查": "Session unknown — the app checks when the job runs",
  // composer.ts — follow-up prompts and send blockers
  "请输入接下来发生的内容": "Describe what happens next",
  "请描述如何编辑视频": "Describe how to change the video",
  "Flow 使用 Omni 1.2 Flash 延长视频，增加 4 秒": "Flow extends with Omni 1.2 Flash, adding 4 seconds",
  "Flow 使用 Omni 1.2 Flash 编辑视频": "Flow edits the video with Omni 1.2 Flash",
  "Flow 使用 Omni 1.2 Flash 编辑视频；生成前会重新核对积分": "Flow edits the video with Omni 1.2 Flash; the price is read again before generating",
  "暂无配置文件 — 请先添加配置文件并登录 Google": "No profiles yet — add a profile and sign in to Google first",
  "暂无已登录 Google 的配置文件": "No profile is signed in to Google yet",
  "请至少选择 1 个配置文件": "Choose at least 1 profile",
  "请重新选择与模型匹配的时长": "Choose a duration supported by the model",
  "请输入提示词": "Enter a prompt",
  "请添加首帧图片": "Add a start frame",
  "首尾帧模式不能使用角色 — 请移除帧图片或移除 @角色": "Frames can't use characters — remove the frames or the @character",
  "请勾选“我有权使用此视频”后再发送": "Tick “I have the right to use this video” to send",
  // composer.ts — output actions
  "延长": "Extend",
  "编辑视频": "Edit video",
  "用作首帧": "Use as start frame",
  "用作元素": "Use as ingredient",
  "在文件夹中显示": "Show in folder",
  "在 Flow 中打开": "Open in Flow",
  // composer.ts — turn status and chips
  "等待中": "Waiting",
  "已完成": "Completed",
  "出错": "Error",
  "已取消": "Cancelled",
  "图片": "Image",
  "视频 · 文生视频": "Video · From text",
  "视频 · 首尾帧": "Video · Frames",
  "视频 · 元素组合": "Video · Ingredients",
  "同步角色": "Character sync",
  "8 秒": "8 s",
  // composer.ts — suggestion prompts
  "特写镜头：木桌上一杯热气腾腾的拿铁咖啡，清晨阳光洒入窗边，镜头缓缓平移":
    "Close-up of a steaming latte on a wooden table, morning sunlight through the window, slow camera pan",
  "水彩风格海报：纸船顺着雨夜江南古镇的河道漂流，岸边暖黄灯笼倒映水面":
    "Watercolor-style poster: paper boats drifting along a rainy Jiangnan canal at night, warm yellow lanterns reflecting on the water",
  "面馆老奶奶端着一碗热腾腾的拉面，笑着说：“热面来啦，趁热吃！”":
    "An elderly noodle-shop owner carries a steaming bowl of noodles and says with a smile, “Hot noodles here, enjoy while it's hot!”",
  // flow.ts — model blurbs
  "快速、精美、免费": "Fast, good-looking, free",
  "最新、细节最丰富、免费": "Newest, most detailed, free",
  "细节最丰富、免费": "Most detailed, free",
  "最轻量、免费": "Lightest, free",
  "3–15 秒 · 超过 10 秒需付费套餐": "3–15 s · over 10 s needs a paid plan",
  "实惠，可选 360p/720p 与 4–10 秒": "Cheap, choose 360p/720p and 4–10 seconds",
  "8 秒 720p，支持延长": "8 s at 720p, can be extended",
  "8 秒 720p，画质更佳": "8 s at 720p, better quality",
  "8 秒 720p，画质最佳，价格较高": "8 s at 720p, best quality, expensive",
  "Omni 1.2: 11/11/2026 · 旧模型: 03/11/2026, Pro": "Omni 1.2: 11/11/2026 · older models: 03/11/2026, Pro",
  // flow.ts — job kinds
  "文生图": "Image from text",
  "文生视频": "Video from text",
  "图生视频": "Video from image",
  "元素生视频": "Video from ingredients",
  "高清放大版": "Upscaled copy",
  "延长视频": "Extend video",
  // flow.ts — validation
  "Veo 3.1 Quality 不支持元素组合": "Veo 3.1 Quality can't use Ingredients",
  "请选择生成类型": "Choose what to create",
  "角色无效": "Invalid character",
  "请选择与当前类型匹配的模型": "Choose a model that fits what you're creating",
  "所选类型不支持此画面比例": "This aspect ratio isn't available for the chosen type",
  "输出数量须在 1 到 4 之间": "Outputs must be from 1 to 4",
  "分辨率无效": "Invalid resolution",
  "时长无效": "Invalid duration",
  "Omni 1.2 延长仅支持 3–10 秒": "Omni 1.2 extend accepts 3–10 seconds",
  "需要首帧图片": "A start frame is needed",
  "尾帧图片无效": "Invalid end-frame image",
  "Flow 仅支持对 Veo 视频放大至 1080p": "Flow only offers 1080p for Veo videos",
  "Flow 仅支持对 Omni 360p 视频放大至 720p": "Flow only offers 720p for Omni 360p videos",
  "请选择 1080p 或 720p": "Choose 1080p or 720p",
  "每次仅可高清放大一个视频": "Upscale one video at a time",
  "缺少 Flow 中的原视频信息": "The original video is missing in Flow",
  "请选择要编辑的视频": "Choose the video to edit",
  "参考图片无效": "Invalid reference image",
  "元素图片无效": "Invalid ingredient image",
  "视频最大支持 1 GB": "Videos can be at most 1 GB",
  "无法读取视频时长": "Couldn't read the video's length",
  "延长、编辑和高清放大需从素材库中的视频发起": "Extend, edit and upscale are started from a video in the Library",
  "同步角色需从角色页面发起": "Character sync is started from the Characters screen",
  "请至少输入 1 条提示词": "Enter at least 1 prompt",
  "请选择角色": "Choose characters",
  // flow.ts — profile pauses and price gates
  "Flow 要求在此配置文件中确认图片使用权 — 请打开该配置文件的 Chrome，若你拥有权限请手动点击同意，然后点击继续运行；或在设置中开启“自动同意图片使用权”":
    "Flow is asking to confirm image rights on this profile — open the profile's Chrome, click agree yourself if you have the rights, then click Resume, or enable “Auto-agree to image rights” in Settings",
  "Google 已退出登录 — 请重新登录后点击继续运行": "Google signed this profile out — sign in again, then click Resume",
  "Google 报告异常活动 — 请打开 Flow 检查后点击继续运行": "Google reported unusual activity — check in Flow, then click Resume",
  "15 分钟内连续出错 3 次 — 已暂停此配置文件，请检查 Chrome 后点击继续运行":
    "3 errors in 15 minutes — the profile is paused; check its Chrome, then click Resume",
  "生成前无法读取 Flow 报价 — 为避免意外消耗积分，已停止点击生成":
    "Couldn't read Flow's price before creating — nothing was clicked, so no credits were spent unexpectedly",
  // flow.ts — stages
  "正在打开 Flow": "Opening Flow",
  "正在打开项目": "Opening project",
  "正在选择设置": "Choosing settings",
  "正在准备素材": "Preparing assets",
  "正在附加图片": "Attaching images",
  "正在输入提示词": "Typing the prompt",
  "正在核对积分": "Checking the price",
  "正在提交生成": "Sending to Flow",
  "Flow 生成中": "Flow is generating",
  "正在下载到本地": "Downloading",
  // flow.ts — follow-up availability
  "视频尚未生成完成": "The video isn't finished yet",
  "缺少 Flow 中的视频 ID — 无法重新打开": "The video's Flow ID is missing — it can't be reopened",
  "仅视频支持高清放大": "Only videos have upscaled copies",
  "Omni 720p 视频已是 Flow 支持的最高画质": "An Omni 720p video is already Flow's highest quality",
  "Flow 暂不支持高清放大此视频": "Flow has no upscale for this video",
  "无法创建高清放大任务": "Couldn't create an upscaled copy",
  "Flow 仅支持延长已生成的 Veo 或 Omni 1.2 视频": "Flow can only extend finished Veo or Omni 1.2 videos",
  "无法延长此视频": "This video can't be extended",
  "仅支持编辑已生成的 Flow 视频": "Only finished Flow videos can be edited",
  "无法编辑此视频": "This video can't be edited",
  // character.ts — voices
  "女": "Female",
  "男": "Male",
  "中性": "Neutral",
  "Flow 自动选择": "Flow chooses",
  "请输入角色名称": "Enter the character's name",
  "请选择肖像图": "Choose a portrait image",
  "肖像图无效": "Invalid portrait image",
  "全身图无效": "Invalid full-body image",
  "请选择一个预设音色": "Choose a preset voice",
  "请选择基础音色": "Choose a base voice",
  "请输入示例台词": "Enter a sample line",
  "请选择音色": "Choose a voice",
  "未创建": "Not created",
  "就绪": "Ready",
  "需要更新": "Needs update",
  "创建失败": "Creation failed",
  // lightwait.ts — wait modes and fallbacks
  "完整 Chrome": "Full Chrome",
  "轻量 Chrome": "Light Chrome",
  "已关闭 Chrome": "Chrome closed",
  "Flow 已生成新片段 — 已重新打开 Flow 仅用于合并并下载完整场景（不会重新生成）":
    "Flow finished the new clip — Flow is reopened only to join and download the whole scene (nothing is recreated)",
  "Flow 未接受轻量状态读取会话 — 已重新打开 Flow 继续跟进此任务（不会重新生成）":
    "Flow refused the light status read — Flow is reopened to keep following this job (nothing is recreated)",
  "Flow 返回内容与预期不符 — 已重新打开 Flow 继续跟进此任务（不会重新生成）":
    "Flow answered unexpectedly — Flow is reopened to keep following this job (nothing is recreated)",
  "读取状态时网络不稳定 — 已重新打开 Flow 继续跟进此任务（不会重新生成）":
    "The network was unstable while reading the status — Flow is reopened to keep following this job (nothing is recreated)",
  "Flow 生成耗时较长 — 已重新打开 Flow 继续跟进此任务（不会重新生成）": "Flow is taking long — Flow is reopened to keep following this job (nothing is recreated)",
  "尚未收到 Flow 状态回报 — 将继续保持 Flow 打开以跟进此任务": "Flow hasn't reported a status yet — Flow stays open for this job",
  "试读未通过 — 将继续保持 Flow 打开以跟进此任务": "The test read didn't pass — Flow stays open for this job",
  "轻量通道下载失败 — 已重新打开 Flow 下载此任务成品（不会重新生成）": "The light download failed — Flow is reopened to download this job (nothing is recreated)",
  "你已打开该配置文件的 Chrome — 将在 Flow 页面中跟进此任务": "You opened the profile's Chrome — this job is followed in Flow",
  "已关闭轻量等待模式 — 将继续在 Flow 页面中跟进此任务（不会重新生成）": "Light wait was turned off — this job keeps being followed in Flow (nothing is recreated)",
  // schedule.ts
  "原配置文件已被删除": "The original profile was deleted",
  "此任务的配置文件已被删除": "This job's profile was deleted",
  "所选分组中已无可用配置文件": "No profiles are left in the chosen group",
  "等待空闲配置文件": "Waiting for a free profile",
  // QueueScreen / TurnCard origins and day labels
  "来自工作室": "From Studio",
  "多条提示词": "Several prompts",
  "批量提示词": "Several prompts",
  "今天": "Today",
  "昨天": "Yesterday",
};

const LIGHT_KIND: Record<string, string> = {
  "文生视频": "video from a prompt",
  "首尾帧": "start/end frames",
  "元素组合": "ingredients",
  "编辑 Flow 生成的视频": "editing a video Flow made",
  "延长视频": "extending a video",
};
const outputs = (n: string) => `${n} output${n === "1" ? "" : "s"}`;

export const PATTERNS: Pattern[] = [
  [/^配置文件 (.+) 尚未登录 Google$/, (n) => `Profile ${n} isn't signed in to Google`],
  [/^单次最多 (\d+) 条提示词$/, (n) => `At most ${n} prompts at a time`],
  [/^图片最多支持 (\d+) 个参考项（图片 \+ 角色）$/, (n) => `Images take at most ${n} references (images + characters)`],
  [/^单次最多添加 (\d+) 个任务（当前为 (\d+) 个）$/, (n, c) => `At most ${n} jobs at once (currently ${c})`],
  [/^每个任务约 (\d+) 积分，超出上限 (\d+) — 应用将在点击生成前暂停$/, (p, c) => `Each job is ~${p} credits, above the ${c} cap — the app will stop before creating`],
  [/^(\S+) 高清版 · 0 积分$/, (r) => `${r} copy · 0 credits`],
  [/^(\S+) 高清版$/, (r) => `${r} copy`],
  [/^(\d+)\/(\d+) 已完成 · (\d+) 运行中$/, (d, n, r) => `${d}/${n} done · ${r} running`],
  [/^(\d+)\/(\d+) 已完成 · (\d+) 等待中$/, (d, n, q) => `${d}/${n} done · ${q} waiting`],
  [/^(\d+) 个任务失败$/, (n) => `${n} job${n === "1" ? "" : "s"} failed`],
  [/^(\d+)\/(\d+) 已完成((?: · \d+ 失败)?)((?: · \d+ 已取消)?)$/, (d, n, f, c) => `${d}/${n} done${f.replace(/ · (\d+) 失败/, " · $1 failed")}${c.replace(/ · (\d+) 已取消/, " · $1 cancelled")}`],
  [/^(\d+) 秒$/, (n) => `${n} s`],
  [/^最多 (\d+) 个元素$/, (n) => `At most ${n} ingredients`],
  [/^Veo 最多支持 (\d+) 个槽位（角色占 (\d+) 个）$/, (n, c) => `Veo takes at most ${n} parts (a character counts as ${c})`],
  [/^请选择 1–(\d+) 个角色进行同步$/, (n) => `Choose 1–${n} characters to sync`],
  [/^提示词最多 (\d+) 个字符: "(.+)"$/, (n, p) => `Prompts can be at most ${n} characters: "${p}"`],
  [/^提示词最多 (\d+) 个字符$/, (n) => `Prompts can be at most ${n} characters`],
  [/^最多 (\d+) 个参考项$/, (n) => `At most ${n} references`],
  [/^Flow 仅支持 (\S+) 视频（当前文件为 \.(.*)）$/, (exts, ext) => `Flow only accepts ${exts} videos (this file is .${ext})`],
  [/^视频最长支持 (\d+) 秒$/, (n) => `Videos can be at most ${n} seconds`],
  [/^Flow 仅会使用前 (\d+) 秒$/, (n) => `Flow only uses the first ${n} seconds`],
  [/^(.+) 需要 (\d+) 积分，超出上限 (\d+)$/, (l, p, c) => `${translateZh(l)} needs ${p} credits, above the ${c} cap`],
  [/^Flow 报价 (\d+) 积分，超出单任务 (\d+) 积分上限（可在设置中修改）$/, (p, c) => `Flow quoted ${p} credits, above the ${c}-credit cap per job (change it in Settings)`],
  [/^Flow 报价 (\d+)（预估 (\d+)） · Flow 扣除了 (\d+)，已记录 (\d+)$/, (c, e, d, r) => `Flow charged ${c} (estimate ${e}) · Flow deducted ${d}, recorded ${r}`],
  [/^Flow 报价 (\d+)（预估 (\d+)）$/, (c, e) => `Flow charged ${c} (estimate ${e})`],
  [/^Flow 扣除了 (\d+)，已记录 (\d+)$/, (d, c) => `Flow deducted ${d}, recorded ${c}`],
  [/^Flow 仅生成了 (\d+)\/(\d+) 个成品 — 其余未能生成（Flow 通常会自动退还积分）$/, (m, n) => `Flow made only ${m} of ${n} outputs — Flow couldn't make the rest (it usually refunds those credits)`],
  [/^此配置文件今日已用 (\d+)\/(\d+) 积分 — 此任务需要 (\d+) 积分$/, (s, c, p) => `The profile used ${s}/${c} credits today — this job needs ${p}`],
  [/^当前已是 (\S+) 版本$/, (r) => `This is already the ${r} copy`],
  [/^名称最多 (\d+) 个字符$/, (n) => `Names can be at most ${n} characters`],
  [/^已存在角色“(.+)”$/, (n) => `A character named “${n}” already exists`],
  [/^性格描述最多 (\d+) 个字符$/, (n) => `Personality can be at most ${n} characters`],
  [/^音色描述最多 (\d+) 个字符$/, (n) => `Voice descriptions can be at most ${n} characters`],
  [/^示例台词最多 (\d+) 个字符$/, (n) => `Sample lines can be at most ${n} characters`],
  [/^(.+) 的音色$/, (n) => `${n} voice`],
  [/^(.+) · 自定义$/, (b) => `${b} · custom`],
  [/^当前适用于(.+)。其他任务仍会保持 Flow 页面打开以确保稳妥。$/, (segs) =>
    `Currently applies to ${segs
      .split("；")
      .map((s) => {
        const kind = Object.keys(LIGHT_KIND).find((k) => s.startsWith(k + " "));
        const rest = kind ? s.slice(kind.length + 1) : s;
        return `${kind ? LIGHT_KIND[kind] : ""} ${rest.replace(/\(1 个输出\)/g, "(1 output)").replace(/\(1–(\d+) 个输出\)/g, "(1–$1 outputs)")}`.trim();
      })
      .join("; ")}. Other jobs keep Flow open to be safe.`],
  [/^将于 (.+) 重试$/, (c) => `Retrying at ${c}`],
  [/^API 密钥“(.+)”今日已用 (\d+)\/(\d+) 积分 — 此任务需要 (\d+) 积分$/, (n, s, c, p) => `API key “${n}” used ${s}/${c} credits today — this job needs ${p}`],
  [/^已达到 (\d+) 个配置文件同时运行的上限$/, (n) => `Already ${n} jobs running at once`],
  [/^等待配置文件 (.+)（原视频位于此处）$/, (n) => `Waiting for profile ${n} (the original video is there)`],
  [/^等待配置文件 (.+)$/, (n) => `Waiting for profile ${n}`],
  [/^配置文件 (.+) 今日已用 (\d+)\/(\d+) 积分 — 此任务需要 (\d+) 积分$/, (n, s, c, p) => `Profile ${n} used ${s}/${c} credits today — this job needs ${p}`],
  [/^配置文件 (.+) 剩余 (\d+) 积分，此任务需要 (\d+) 积分$/, (n, c, p) => `Profile ${n} has ${c} credits left, this job needs ${p}`],
  [/^没有配置文件有足够积分（需要 (\d+) 积分）$/, (p) => `No profile has enough credits (needs ${p})`],
  [/^所有配置文件均已达到每日 (\d+) 积分上限 — 此任务需要 (\d+) 积分$/, (c, p) => `Every profile reached the ${c} credits/day cap — this job needs ${p}`],
  [/^没有配置文件有足够积分或剩余每日额度（需要 (\d+) 积分）$/, (p) => `No profile has enough credits or daily cap left (needs ${p})`],
  [/^暂无可用配置文件（(.+?)：(.+)）$/, (n, why) => `No profile is ready yet (${n}: ${translateZh(why)})`],
  [/^配置文件 (.+?)：(.+)$/, (n, why) => `Profile ${n}: ${translateZh(why)}`],
  [/^来自 (API|MCP)(?: · (.+))?$/, (via, who) => `From ${via}${who ? ` · ${who}` : ""}`],
  [/^(.+) · (\d{2}:\d{2})$/, (day, time) => `${day === "今天" ? "Today" : day === "昨天" ? "Yesterday" : day} · ${time}`],
  [/^(\d+) 个输出$/, (n) => outputs(n)],
];

