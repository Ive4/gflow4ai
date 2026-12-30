import type { GuideArticle } from "../types";

export const HELP: GuideArticle[] = [
  {
    "slug": "troubleshooting",
    "chapter": "help",
    "order": 1,
    "title": {
      "en": "Troubleshoot without duplicate work",
      "zh": "排查故障并避免重复生成"
    },
    "summary": {
      "en": "Find the failing stage before changing profiles or resubmitting an accepted job.",
      "zh": "在更换配置文件或重新提交已受理的任务前，先定位出错阶段。"
    },
    "before": [
      {
        "en": "Keep the original job and profile identifiable.",
        "zh": "能够明确识别原始任务与所属配置文件。"
      },
      {
        "en": "Record the visible error without exposing passwords, cookies, or API keys.",
        "zh": "记录界面显示的错误信息，同时避免泄露密码、Cookie 或 API 密钥。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check app and browser first",
          "zh": "先检查应用与浏览器"
        },
        "body": {
          "en": "If the app will not open, verify that the whole portable ZIP was extracted and launch `FlowStudio.exe` outside the ZIP. Review [installation](/docs/install) for unsigned-package warnings.\n\nIf the app opens but Chrome does not, inspect **Settings → Chrome → Browser** and select **Choose chrome.exe** if needed.\n\nIf the open-browser limit is reached, close an idle profile or adjust the 1–24 limit in Chrome settings. If creation reports “Profile created, but Chrome couldn't open”, repair the existing card; do not add it again.",
          "zh": "如果应用无法打开，请确认已将便携版 ZIP 完整解压，并从解压后的文件夹中启动 `FlowStudio.exe`。有关未签名软件包的系统提示，请参阅[安装指南](/docs/install)。\n\n如果应用可以打开但无法启动 Chrome，请检查**设置 → Chrome → 浏览器**，必要时点击**选择 chrome.exe** 手动指定路径。\n\n若达到浏览器同时打开数量上限，请关闭闲置配置文件或在 Chrome 设置中调整 1–24 上限。若新建时提示“配置文件已创建，但无法打开 Chrome”，请直接修复已有卡片，不要重复添加。"
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Separate network and account checks",
          "zh": "区分网络问题与账号问题"
        },
        "body": {
          "en": "On the original profile, use More actions → Check proxy, Check Google session and, for controlled running Chrome, Check identity. Compare the IP and time/language report rather than removing a required proxy just to suppress its error. Finish Google MFA or CAPTCHA yourself.\n\nA 401/403 while reading accepted-job status alone does not prove a broken proxy or Google logout: the app returns to Flow to track that job. If Google actually asks you to sign in again in Chrome, complete sign-in there.",
          "zh": "在原配置文件上，点击**更多操作 → 检查代理**、**检查 Google 会话**，若受控 Chrome 正在运行，还可点击**检查身份信息**。对比 IP 及时间/语言报告，切勿为了消除报错而随意移除必需的代理。Google 的双重验证（MFA）或人机验证（CAPTCHA）需由你亲自完成。\n\n读取已受理任务状态时出现单次 401/403 并不一定说明代理故障或 Google 已退出登录：应用会自动回到 Flow 页面继续跟踪该任务。只有当 Google 在 Chrome 中明确要求重新登录时，才需要在窗口中完成登录。"
        },
        "shot": "profile-menu"
      },
      {
        "title": {
          "en": "Read Queue before retrying",
          "zh": "重试前先查看队列"
        },
        "body": {
          "en": "Find the job in [Queue](/docs/queue-overview) and read its reason. A queued job may be waiting for a profile, credit cap, concurrency slot, or an open Chrome when auto-start is off.\n\nFor an accepted job, inspect or recover the original result before using [retry or cancel](/docs/retry-cancel). A tracking deadline does not establish that Flow failed.\n\nClosing Chrome is not the same as cancelling a job. For accepted but not fully saved work, recovery resumes/downloads with no new generation credit. If every accepted output was already saved, Generate again… asks for confirmation and may cost credits again; read the dialog before proceeding.",
          "zh": "在[队列](/docs/queue-overview)中找到该任务并查看具体原因。排队中的任务可能正在等待空闲配置文件、积分上限、并发名额，或在关闭自动打开选项时等待你手动开启 Chrome。\n\n对于已被受理的任务，在使用[重试或取消](/docs/retry-cancel)之前，请先检查或恢复原始成品。超过跟踪时限并不等于 Flow 生成失败。\n\n关闭 Chrome 并不等同于取消任务。对于已受理但尚未完整保存的任务，恢复流程只会继续跟踪并下载，不会额外消耗生成积分。若所有已受理的输出均已保存，点击**重新生成…** 会弹出确认提示并可能再次扣减积分，请务必先阅读提示再决定是否继续。"
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Check outputs and collect a safe report",
          "zh": "检查输出并整理脱敏排错信息"
        },
        "body": {
          "en": "Inspect [Library](/docs/library-browse) and the actual **Save folder**. Distinguish generation failure from download failure; reopening the original Flow project can help inspect what already exists.\n\nWhen asking for help, include the app version, operation/model, approximate time, visible message, and whether Flow accepted the job. Remove proxy passwords, Google credentials, cookies, and API keys from screenshots.",
          "zh": "检查[素材库](/docs/library-browse)以及实际的**保存文件夹**。注意区分生成失败与下载失败；重新打开原 Flow 项目有助于确认云端是否已有成品。\n\n寻求协助时，请提供应用版本、操作类型/模型、大致时间、界面提示信息以及 Flow 是否已受理该任务。截图前请务必遮挡代理密码、Google 凭据、Cookie 与 API 密钥。"
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Share only a redacted log excerpt",
          "zh": "仅分享脱敏后的日志片段"
        },
        "body": {
          "en": "Open the data folder from Settings → General and inspect `logs/main.log`; logging rotates at 2 MB with two backups. Share only the relevant redacted lines around the failure, with version, time and job context. Never upload the whole database, Chrome cookie folder, API keys or a full profile backup.",
          "zh": "通过**设置 → 常规**打开数据文件夹并查看 `logs/main.log`；日志文件在达到 2 MB 时自动轮转，并保留两份归档。请仅截取故障时间点附近的相关脱敏日志行，并附上版本、时间与任务上下文。切勿上传整个数据库、Chrome Cookie 文件夹、API 密钥或完整的配置文件备份。"
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "You have isolated the failing stage and a safe next action without blindly submitting the same work again.",
      "zh": "你已准确锁定故障阶段并确定了安全的后续步骤，避免盲目重复提交同一任务。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Can I continue if the proxy fails?",
          "zh": "代理出错时可以继续运行吗？"
        },
        "a": {
          "en": "Repair or check the configured proxy first. The app does not silently switch a proxy profile to your real IP.",
          "zh": "请先检查或修复已配置的代理。应用不会在后台静默将带代理的配置文件切换为你的真实 IP。"
        }
      },
      {
        "q": {
          "en": "Chrome closed while Flow was working. Did the app crash?",
          "zh": "Flow 生成过程中 Chrome 关闭了，是应用崩溃了吗？"
        },
        "a": {
          "en": "Check the waiting mode. **Close Chrome** intentionally closes eligible app-managed browsers after acceptance and valid status checks. Follow the same Queue entry.",
          "zh": "请检查等待模式设置。在**关闭 Chrome** 模式下，应用会在任务获受理且状态校验通过后主动关闭符合条件的托管浏览器。继续在队列中跟踪同一条任务即可。"
        }
      },
      {
        "q": {
          "en": "Should I resend when downloads fail?",
          "zh": "下载失败时应该重新发送生成请求吗？"
        },
        "a": {
          "en": "First inspect the accepted job and its original Flow result. Download recovery can use the original profile; creating again is a separate request and can consume credits.",
          "zh": "请先检查已受理的任务及其原始 Flow 成品。下载恢复可直接通过原配置文件完成；重新生成则是全新的请求，可能会再次消耗积分。"
        }
      }
    ],
    "related": [
      "profile-status",
      "retry-cancel",
      "chrome-off-waiting",
      "download-results"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "faq",
    "chapter": "help",
    "order": 2,
    "title": {
      "en": "Frequently asked questions",
      "zh": "常见问题"
    },
    "summary": {
      "en": "Review the account, billing, storage, and automation boundaries before using the app.",
      "zh": "在使用应用前，先了解账号、计费、存储与自动化边界。"
    },
    "before": [
      {
        "en": "Use a Windows x64 PC with internet access.",
        "zh": "使用一台可联网的 Windows x64 电脑。"
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "zh": "已安装 Google Chrome，并拥有具备 Flow 访问权限的个人 Google 账号。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Understand who provides generation",
          "zh": "了解生成能力的提供方"
        },
        "body": {
          "en": "Google Flow generates results using your own Google account. GFlow4AI operates Flow through Chrome; it does not grant Google access, credits, or exemptions from account checks.\n\nThere is no separate Flow Studio account to sign in to.\n\nA likely signed-in profile is a cookie-based hint, not proof of Flow eligibility. Open Flow in that profile to check the actual account.",
          "zh": "所有成品均由 Google Flow 使用你自己的 Google 账号生成。GFlow4AI 仅通过 Chrome 协助操作 Flow，不提供 Google 账号权限、额外积分或免检豁免。\n\n无需注册或登录单独的 Flow Studio 账号。\n\n界面提示“可能已登录”仅是基于 Cookie 的初步判断，不能证明账号具备 Flow 使用资格。请在该配置文件中打开 Flow 核实实际账号状态。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Read costs before scaling up",
          "zh": "扩大批量前先核对成本"
        },
        "body": {
          "en": "Model, operation, and output count matter. The app reads Flow’s displayed creation price before submission and applies local caps; those caps do not replace Google’s balance or policies.\n\nReview [credit and cost](/docs/credits-and-cost) and test a small request before increasing concurrency.",
          "zh": "模型、操作类型与输出数量都会影响消耗。应用会在提交前读取 Flow 页面显示的生成价格并套用本地上限；但本地上限不能替代 Google 的实际余额或平台规则。\n\n建议先阅读[积分与费用](/docs/credits-and-cost)，并在提高并发前先用小规模任务测试。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Know what stays on the PC",
          "zh": "了解哪些数据保存在本机"
        },
        "body": {
          "en": "App settings, profile data, and local records are kept on this PC; output files use the results folder. Google sign-in and Flow work still need internet access.\n\nUse [safety and data](/docs/safety-and-data) before sharing files or backups. Keeping local data does not make cookies or API keys safe to publish.\n\nThe portable executable, app data and result files occupy separate folders. In a new profile form choose a proxy explicitly or No proxy for the machine network; an empty proxy entry is not direct mode.",
          "zh": "应用设置、配置文件数据与本地记录均保存在本机；输出成品存放在保存文件夹中。Google 登录与 Flow 生成本身仍需联网。\n\n分享文件或备份前，请先阅读[安全与数据](/docs/safety-and-data)。数据保存在本地并不意味着可以公开 Cookie 或 API 密钥。\n\n便携版可执行文件、应用数据与输出文件分别位于独立文件夹中。新建配置文件时，请明确填写代理或选择**不使用代理**以走本机网络；留空代理输入框并不等同于直连模式。"
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Choose manual work or agent access",
          "zh": "按需选择手动操作或 Agent 接入"
        },
        "body": {
          "en": "You can work in Studio without configuring an agent. Local MCP and REST are optional and use API keys for client access.\n\nStart with [Connect an agent](/docs/connect-overview) only when you need it, set appropriate limits, and keep the desktop app available for local work.",
          "zh": "你完全可以在不配置任何 Agent 的情况下直接使用工作室。本地 MCP 与 REST 均为可选项，通过 API 密钥向客户端授权。\n\n仅在确实需要时再参考[连接 AI Agent](/docs/connect-overview)进行配置，设置合理的限额，并保持桌面端应用处于运行状态。"
        },
        "shot": "settings-api"
      }
    ],
    "success": {
      "en": "You understand the account and network requirements and can choose the appropriate guide for your next task.",
      "zh": "你已清楚账号与网络要求，并能为下一步任务选择合适的指南。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Can I use the website preview to create with my account?",
          "zh": "能用网页预览登录自己的账号生成内容吗？"
        },
        "a": {
          "en": "The web preview displays sample data. Use the Windows desktop app for real profiles and work.",
          "zh": "不能。网页预览仅展示示例数据，真实配置文件与生成任务请使用 Windows 桌面端应用。"
        }
      },
      {
        "q": {
          "en": "Can several accounts be used?",
          "zh": "可以同时使用多个账号吗？"
        },
        "a": {
          "en": "Profiles provide separate Chrome data and optional proxies. Each still needs its own Google sign-in and Flow access; rotation does not bypass account restrictions.",
          "zh": "可以。每个配置文件拥有独立的 Chrome 数据目录与可选代理，且仍需各自登录 Google 并具备 Flow 权限；轮换机制不会绕过账号本身的限制。"
        }
      },
      {
        "q": {
          "en": "Does closing Chrome always cancel a video?",
          "zh": "关闭 Chrome 一定会取消视频生成吗？"
        },
        "a": {
          "en": "No. Qualified accepted jobs can be tracked with Chrome closed. Use the app’s waiting mode and job status rather than manually closing browsers during submission.",
          "zh": "不会。符合条件的已受理任务可以在关闭 Chrome 后继续跟踪。请使用应用内置的等待模式与任务状态功能，不要在提交过程中手动关闭浏览器。"
        }
      },
      {
        "q": {
          "en": "Are updates automatic?",
          "zh": "应用会自动更新吗？"
        },
        "a": {
          "en": "The portable public package does not auto-update. Back up data and results, close the app, then replace the program files.",
          "zh": "公开发布的便携版不会自动更新。请先备份数据与输出结果，关闭应用后再替换程序文件。"
        }
      }
    ],
    "related": [
      "what-is-gflow4ai",
      "credits-and-cost",
      "rotation",
      "connect-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "studio"
  }
];
