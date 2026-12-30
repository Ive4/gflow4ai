import { describe, it, expect } from "vitest";
import { translateZh } from "./index";

describe("desktop main-process messages", () => {
  const cases: [string, string][] = [
    ["不允许访问", "Not allowed"],
    ["通道不存在", "Channel not found"],
    ["无效请求", "Invalid request"],
    ["Chrome 尚未就绪", "Chrome is not ready"],
    ["Chrome 尚未运行", "Chrome is not running"],
    ["新标签页", "New tab"],
    ["已取消", "Cancelled"],
    ["等待超时", "Timed out"],
    ["等待超时：打开 Flow 页面", "Timed out: opening Flow"],
    ["下载的文件不是视频", "Downloaded file is not a video"],
    ["连接中途中断", "Connection interrupted"],
    ["代理返回错误代码 407", "Proxy returned error code 407"],
    ["服务器返回错误代码 503", "Server returned code 503"],
    ["Flow 报错（RAI）", "Flow error (RAI)"],
    ["下载不完整（12/99 字节）", "Incomplete download (12/99 bytes)"],
    ["正在创建角色 Alice", "Building character Alice"],
    ["图片 a.png 超过 20 MB", "Image a.png exceeds 20 MB"],
    ["a.gif 不是 JPG/PNG/WebP 图片", "a.gif is not a JPG/PNG/WebP image"],
    ["无法读取图片 a.png", "Could not read image a.png"],
    ["无法读取 a.mov", "Could not read a.mov"],
    ["Chrome 意外退出（代码 9）", "Chrome exited unexpectedly (code 9)"],
    ["Chrome 未及时响应 Page.enable", "Chrome did not respond to Page.enable in time"],
    ["Flow 正在高清放大至 1080p", "Flow is upscaling to 1080p"],
    ["正在 Flow 中选择 720p 版本", "Selecting the 720p version in Flow"],
    ["音色样本服务器返回错误代码 404", "Voice sample server returned code 404"],
    ["数据由更新版本的 Flow Studio 创建（schema 10）", "Data was created by a newer Flow Studio version (schema 10)"],
    ["因错误冷却至 12:34", "Cooling down after an error until 12:34"],
    ["轻量 Chrome · 将于 12:34:56 再次检查", "Light Chrome · check again at 12:34:56"],
    ["Flow 未对此视频提供 1080p 选项", "Flow has no 1080p option for this video"],
    ["未检测到明显水印 — 已保留原文件", "No clear logo found — original kept"],
    ["去水印后的视频时长为 3.50 秒，与原视频 4.03 秒不一致 — 已保留原文件", "The cleaned video is 3.50 s long, unlike the original's 4.03 s — original kept"],
    ["Flow 未保存角色 Alice 的名称、音色", "Flow did not save name, voice for character Alice"],
    ["Flow 界面与预期不符：未找到提示词输入框", "Flow's UI changed: could not find the prompt box"],
    ["端口 47831 已被占用 — 请选择其他端口或关闭占用该端口的应用", "Port 47831 is busy — choose another port or close the app using it"],
    ["密钥“n8n”今日已用/预占 95/100 积分；此任务需要 10 积分。", "Key “n8n” has used/reserved 95/100 credits today; this job needs 10 credits."],
    ["此操作需要“characters”权限；请在设置 → API 与 Agent 中创建具备该权限的新密钥。", "This action requires the “characters” scope; create a new key with that scope in Settings → API & agent."],
    ["去水印仅支持不超过 400 MB 的文件。", "Logo removal supports files up to 400 MB."],
    ["提交状态未确认", "Submit state uncertain"],
    ["需要确认再次扣费", "Confirmation required for paid retry"],
    ["仅支持将图片输出转为参考素材", "Only image outputs can be used as references"],
    ["An unknown external error", "An unknown external error"],
  ];
  it.each(cases)("translates %s", (zh, en) => expect(translateZh(zh)).toBe(en));
});

describe("credit amounts", () => {
  it("formats Chinese credits and pluralises in English", () => {
    expect(translateZh("3,188 积分")).toBe("3,188 credits");
    expect(translateZh("≈ 12 积分")).toBe("≈ 12 credits");
    expect(translateZh("1 积分")).toBe("1 credit");
    expect(translateZh("0 积分")).toBe("0 credits");
  });
});
