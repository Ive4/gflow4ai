import type { L } from "./types";

/**
 * Screenshots the guide may show under a step. Articles reference these ids only; the capture tool
 * (docs/website/tools/capture-guide-shots.py) takes every id in English and Chinese from the shared Studio UI
 * with sample data, blurs proxies/IPs/emails/keys/paths, and the website maps them to images (src/site/guideShots.ts).
 */
export interface ShotSpec {
  id: string;
  /** What must be on screen when the picture is taken. */
  state: L;
  /** Caption and alt text. */
  alt: L;
}

const s = (id: string, state: [string, string], alt: [string, string]): ShotSpec => ({ id, state: { en: state[0], zh: state[1] }, alt: { en: alt[0], zh: alt[1] } });

export const SHOT_CATALOG: readonly ShotSpec[] = [
  // Start
  s("download-page", ["The website download page with the installer card. (Captured from the site, not the Studio UI.)", "网站下载页及安装程序卡片。（截取自网站，非工作室界面。）"], ["The download page: installer and portable ZIP with version, size and SHA-256", "下载页：包含版本号、文件大小和 SHA-256 的安装程序与便携 ZIP 包"]),
  s("studio-home", ["Studio with sample turns and the prompt box.", "带有示例对话轮次和提示词输入框的工作室界面。"], ["Studio, the main screen: past turns above, the prompt box below", "工作室主界面：上方为历史轮次，下方为提示词输入框"]),
  // Profiles
  s("profiles-empty", ["Profiles screen with no profiles.", "尚未添加配置文件的配置文件页面。"], ["The empty Profiles screen with its two buttons", "空白的配置文件页面及其两个添加按钮"]),
  s("profiles-list", ["Profiles screen with several profile cards.", "包含多个配置文件卡片的配置文件页面。"], ["Profile cards with session, Chrome and proxy status", "显示会话、Chrome 和代理状态的配置文件卡片"]),
  s("profile-add", ["Add a Google profile dialog with a name and a proxy typed.", "已填写名称和代理的添加 Google 配置文件弹窗。"], ["Adding a profile: name, avatar and proxy", "添加配置文件：名称、头像和代理"]),
  s("profile-proxy-check", ["Add profile dialog after Check proxy shows the country and latency.", "点击检查代理后显示国家/地区与延迟的添加配置文件弹窗。"], ["The proxy check result inside the profile form", "配置文件表单内的代理检查结果"]),
  s("profile-network", ["Profile form scrolled to Time & language in Chrome.", "滚动到 Chrome 中的时间与语言区域的配置文件表单。"], ["Time zone and language choices of a profile", "配置文件的时区和语言选项"]),
  s("profile-menu", ["A profile card with its More actions menu open.", "展开更多操作菜单的配置文件卡片。"], ["The More actions menu of a profile card", "配置文件卡片的更多操作菜单"]),
  s("profile-identity", ["Check identity result for a running profile.", "正在运行的配置文件的身份检查结果。"], ["What websites see from a profile's Chrome", "网站从此配置文件的 Chrome 中看到的信息"]),
  s("bulk-menu", ["Profiles screen with the Bulk menu open.", "展开批量操作菜单的配置文件页面。"], ["The Bulk menu on the Profiles screen", "配置文件页面的批量操作菜单"]),
  s("bulk-add", ["Add many profiles dialog with a pasted proxy list and the preview.", "已粘贴代理列表并显示预览的批量添加配置文件弹窗。"], ["Creating many profiles from a proxy list", "从代理列表批量创建配置文件"]),
  s("viewer", ["Live viewer of a running profile with its tabs and details.", "正在运行的配置文件的实时查看器，包含标签页和详情。"], ["Watching and controlling one profile's Chrome", "查看并控制单个配置文件的 Chrome"]),
  s("viewer-plain", ["Viewer of a profile signing in with Plain Chrome.", "正在通过普通 Chrome 登录的配置文件查看器。"], ["A profile signing in with Plain Chrome", "使用普通 Chrome 登录的配置文件"]),
  // Studio
  s("composer-image", ["Studio prompt box in Image mode with a prompt typed.", "处于图片模式且已输入提示词的工作室提示词输入框。"], ["Writing an image prompt", "编写图片提示词"]),
  s("composer-video", ["Studio prompt box in Video mode with a prompt typed.", "处于视频模式且已输入提示词的工作室提示词输入框。"], ["Writing a video prompt, with its credit estimate", "编写视频提示词并查看预估积分"]),
  s("composer-settings", ["Model & settings panel open for a video.", "为视频打开的模型与设置面板。"], ["Choosing the model, way, quality, length, ratio and outputs", "选择模型、生成方式、画质、时长、比例和输出数量"]),
  s("composer-frames", ["Video · Frames with a start frame attached.", "已附加首帧的视频 · 首尾帧模式。"], ["Making a video from a start frame", "从首帧生成视频"]),
  s("composer-character", ["The @ character picker open in the prompt box.", "在提示词输入框中打开的 @ 角色选择器。"], ["Adding a character with @", "使用 @ 添加角色"]),
  s("composer-profiles", ["The profile picker of the prompt box open.", "展开的提示词输入框配置文件选择器。"], ["Choosing which profiles may take the job", "选择可承接任务的配置文件"]),
  s("turn-done", ["A finished turn with its outputs and actions.", "带有成品和操作按钮的已完成轮次。"], ["A finished turn: outputs, chips and actions", "已完成轮次：输出成品、标签与操作"]),
  s("output-menu", ["A finished video's action menu open (Extend, Edit, Upscale…).", "展开的已完成视频操作菜单（延长、编辑、高清放大…）。"], ["Follow-up actions on a finished video", "已完成视频的后续操作"]),
  s("extend-composer", ["Prompt box carrying a video to extend.", "已附加待延长视频的提示词输入框。"], ["Extending a finished video", "延长已完成的视频"]),
  // Characters
  s("characters-list", ["Characters & voices with sample characters.", "包含示例角色的角色与音色页面。"], ["Characters kept on this PC", "保存在本机的角色"]),
  s("character-new", ["New character drawer with name, description and portrait.", "填写了名称、描述和肖像的新建角色抽屉。"], ["Creating a character", "创建角色"]),
  s("character-voices", ["Character drawer on Preset voices with the voice list.", "显示预设音色列表的角色抽屉。"], ["Picking a preset voice", "选择预设音色"]),
  s("character-status", ["Character drawer scrolled to Status by profile.", "滚动到各配置文件状态区域的角色抽屉。"], ["Where each character is ready", "查看每个角色在哪些配置文件中已就绪"]),
  s("character-sync", ["Sync to profiles dialog for a character.", "角色的同步到配置文件弹窗。"], ["Syncing a character to profiles ahead of time", "提前将角色同步到配置文件"]),
  // Queue
  s("queue-list", ["Queue with running, waiting, failed and finished jobs.", "包含运行中、等待中、失败和已完成任务的队列页面。"], ["The Queue: every job, its stage and its profile", "队列：每项任务、当前阶段及所属配置文件"]),
  s("queue-problems", ["Queue filtered to Failed / cancelled.", "按失败/已取消筛选的队列视图。"], ["Failed and cancelled jobs with their reasons", "失败和已取消的任务及其原因"]),
  s("queue-confirm", ["Generate this job again? confirmation for an uncertain job.", "不确定状态任务的“重新生成此任务？”确认弹窗。"], ["Confirming a paid re-generation", "确认可能消耗积分的重新生成"]),
  // Library
  s("library-grid", ["Library grid of images and videos.", "展示图片与视频的素材库网格。"], ["The Library", "素材库"]),
  s("library-lightbox", ["One Library item open with its details and actions.", "打开单个素材库条目的详情与操作视图。"], ["One result open in the Library", "在素材库中打开单条成品"]),
  // Browsers
  s("browsers-wall", ["Browsers wall with live profile screens.", "显示实时配置文件画面的浏览器墙。"], ["Every running profile live at once", "同时实时查看所有运行中的配置文件"]),
  // Settings
  s("settings-general", ["Settings › General with the language switch.", "包含语言切换选项的设置 › 常规页面。"], ["Settings › General", "设置 › 常规"]),
  s("settings-chrome", ["Settings › Chrome.", "设置 › Chrome 页面。"], ["Settings › Chrome: sign-in mode and window", "设置 › Chrome：登录方式与窗口设置"]),
  s("settings-auto", ["Settings › Automation.", "设置 › 自动化页面。"], ["Settings › Automation: caps, concurrency and waiting", "设置 › 自动化：上限、并发数与等待方式"]),
  s("settings-api", ["Settings › API & agent with the server on and keys.", "服务已开启并配有密钥的设置 › API 与 Agent 页面。"], ["Settings › API & agent", "设置 › API 与 Agent"]),
  s("settings-api-key", ["New API key dialog.", "新建 API 密钥弹窗。"], ["Creating an API key with its limits", "创建带有限制的 API 密钥"]),
  s("settings-api-agents", ["API & agent scrolled to the MCP and agent setup section.", "滚动到 MCP 与 Agent 配置区域的 API 与 Agent 页面。"], ["Ready-to-copy MCP setup for AI agents", "可直接复制的 AI Agent MCP 配置"]),
  s("settings-api-remote", ["API & agent › Remote access with the Cloudflare quick link running (sample).", "正在运行 Cloudflare 临时链接的 API 与 Agent › 远程访问页面（示例）。"], ["Remote access running: public and MCP addresses, ready-to-copy connections", "远程访问运行中：公网地址、MCP 地址与可直接复制的连接配置"]),
  s("settings-api-remote-named", ["Remote access with Your own domain selected and its form.", "选择自定义域名并展示表单的远程访问页面。"], ["Your own domain: hostname, tunnel token and the Cloudflare steps", "自定义域名：主机名、隧道令牌及 Cloudflare 配置步骤"]),
  s("settings-api-apps", ["API & agent scrolled to API keys and Connected apps (sample), remote access on.", "远程访问开启状态下滚动到 API 密钥与已连接应用的 API 与 Agent 页面（示例）。"], ["Keys with Remote use and apps connected by OAuth", "启用远程使用的密钥及通过 OAuth 连接的应用"]),
  s("settings-about", ["Settings › About.", "设置 › 关于页面。"], ["Settings › About", "设置 › 关于"]),
];

export const SHOT_IDS: readonly string[] = SHOT_CATALOG.map((x) => x.id);
export const shotSpec = (id: string) => SHOT_CATALOG.find((x) => x.id === id);
