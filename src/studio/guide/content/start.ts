import type { GuideArticle } from "../types";

export const START: GuideArticle[] = [
  {
    "slug": "what-is-gflow4ai",
    "chapter": "start",
    "order": 1,
    "title": {
      "en": "What is GFlow4AI?",
      "zh": "什么是 GFlow4AI？"
    },
    "summary": {
      "en": "Understand the desktop app, your Google accounts, and the path from prompt to local results.",
      "zh": "了解桌面应用、你的 Google 账号，以及从提示词到本地成品的完整流程。"
    },
    "before": [
      {
        "en": "Use a Windows x64 PC with internet access.",
        "zh": "使用可联网的 Windows x64 电脑。"
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "zh": "安装 Google Chrome，并准备你自己的、具备 Flow 访问权限的 Google 账号。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Separate the app from Flow",
          "zh": "区分应用与 Flow"
        },
        "body": {
          "en": "GFlow4AI (the app shows Flow Studio) operates Google Flow through Chrome using your own Google accounts. It is not a replacement model or a source of Google accounts. Google controls account access and the credits available there.\n\nUse the Windows desktop app for real work; the website preview uses sample data and does not connect your Google accounts.",
          "zh": "GFlow4AI（应用内显示为 Flow Studio）通过 Chrome 使用你自己的 Google 账号操作 Google Flow。它不是替代模型，也不提供 Google 账号。账号访问权限和可用积分由 Google 决定。\n\n实际创作请使用 Windows 桌面应用；网页预览仅使用示例数据，不会连接你的 Google 账号。"
        },
        "shot": "studio-home"
      },
      {
        "title": {
          "en": "Understand profiles and local work",
          "zh": "了解配置文件与本地运行方式"
        },
        "body": {
          "en": "Each profile has its own Chrome data directory and can have its own proxy. Studio sends work to Queue; finished outputs appear in Library. Local characters and voices can be prepared for use with Flow.\n\nA profile name is a label inside the app, not a Google email address.\n\nA likely signed-in session is only a cookie-based hint, not confirmation of Flow access. Studio does not require enabling the optional local API.",
          "zh": "每个配置文件都有独立的 Chrome 数据目录，并可配置各自的代理。工作室会将任务发送到队列，完成的成品会显示在素材库中。你也可以在本地准备好角色与音色，供 Flow 使用。\n\n配置文件名称只是应用内的标签，不是 Google 邮箱地址。\n\n“可能已登录”的会话状态仅基于 Cookie 推断，并不代表已确认具备 Flow 访问权限。使用工作室也不需要开启可选的本地 API。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Choose a starting path",
          "zh": "选择起步路径"
        },
        "body": {
          "en": "Follow [installation](/docs/install), then [add a profile](/docs/add-profile). Try one small Studio request before a batch.\n\nAgent integration is optional: [Connect an agent](/docs/connect-overview) describes local MCP and REST access with API keys.",
          "zh": "请先按照[安装指南](/docs/install)完成安装，然后[添加配置文件](/docs/add-profile)。批量运行前，建议先在工作室里试跑一个小任务。\n\n连接 AI Agent 是可选项：[连接 Agent](/docs/connect-overview) 介绍了如何通过 API 密钥使用本地 MCP 和 REST 接口。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Follow a job to its files",
          "zh": "跟踪任务直到生成文件"
        },
        "body": {
          "en": "Open Queue to follow acceptance, generation and saving, then Library to inspect saved outputs. Supported accepted video jobs can continue while Chrome rests or closes; a closed browser alone does not mean a cancelled job.",
          "zh": "打开队列即可跟踪任务的接收、生成和保存进度，完成后可在素材库中查看已保存的成品。对于受支持的已接收视频任务，Chrome 休眠或关闭期间任务仍可继续；仅看到浏览器关闭并不表示任务已取消。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "You can distinguish Google Flow, a local profile, a queued job, and a saved output.",
      "zh": "你能够清楚区分 Google Flow、本地配置文件、队列中的任务以及已保存的成品。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does creating a profile sign me in?",
          "zh": "创建配置文件会自动登录吗？"
        },
        "a": {
          "en": "No. A profile creates a separate Chrome data folder. Sign in yourself in that profile’s Chrome window.",
          "zh": "不会。配置文件只会创建一个独立的 Chrome 数据文件夹，你需要亲自在该配置文件对应的 Chrome 窗口中登录。"
        }
      },
      {
        "q": {
          "en": "Do I need a Flow Studio account?",
          "zh": "我需要注册 Flow Studio 账号吗？"
        },
        "a": {
          "en": "There is no separate Flow Studio account. Use your own Google account in the profile’s Chrome window.",
          "zh": "不需要，没有单独的 Flow Studio 账号。直接在配置文件的 Chrome 窗口中使用你自己的 Google 账号即可。"
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "zh": "我应该在哪里查看当前状态？"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "zh": "重复操作前，请先回到原配置文件卡片和队列查看当前状态。仔细阅读显示的错误提示，并保留已被接收的任务。"
        }
      }
    ],
    "related": [
      "install",
      "first-launch",
      "credits-and-cost",
      "connect-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "studio"
  },
  {
    "slug": "install",
    "chapter": "start",
    "order": 2,
    "title": {
      "en": "Install on Windows",
      "zh": "在 Windows 上安装"
    },
    "summary": {
      "en": "Download the one-click installer, get past the SmartScreen warning, and open GFlow4AI for the first time.",
      "zh": "下载一键安装程序、通过 SmartScreen 警告，并首次打开 GFlow4AI。"
    },
    "before": [
      {
        "en": "Use a Windows 10/11 64-bit PC with internet access and about 500 MB of free disk space.",
        "zh": "使用可联网的 Windows 10/11 64 位电脑，并预留约 500 MB 可用磁盘空间。"
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "zh": "安装 Google Chrome，并准备你自己的、具备 Flow 访问权限的 Google 账号。"
      },
      {
        "en": "If the app is running, close it before installing or upgrading.",
        "zh": "如果应用正在运行，请先关闭后再安装或升级。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Download the installer",
          "zh": "下载安装程序"
        },
        "body": {
          "en": "Open the [download page](https://gflow4ai.andrewbabo.com/download) and choose **Download installer** to get the `.exe` setup file. The page lists the version, size and SHA-256 of every package.\n\nThe installer is the recommended choice: one double-click installs the app, creates Start menu and desktop shortcuts, and can be removed from Windows Settings. The portable ZIP below it is only for people who prefer extracting and running by hand.",
          "zh": "打开[下载页](https://gflow4ai.andrewbabo.com/zh/download)并点击**下载安装程序**以获取 `.exe` 安装文件。页面列出了每个安装包的版本号、大小和 SHA-256 校验值。\n\n推荐使用安装程序：双击即可完成安装，自动创建开始菜单和桌面快捷方式，也可在 Windows 设置中卸载。下方的便携 ZIP 包仅适合希望手动解压运行的用户。"
        },
        "shot": "download-page"
      },
      {
        "title": {
          "en": "Verify the file before running",
          "zh": "运行前校验文件"
        },
        "body": {
          "en": "The beta is not code-signed, so compare the file’s SHA-256 with the value published on the download page before running it. Open PowerShell in your Downloads folder and run:",
          "zh": "测试版尚未进行代码签名，因此在运行前请先将文件的 SHA-256 与下载页公布的数值进行比对。在 Downloads 文件夹中打开 PowerShell 并运行："
        },
        "code": {
          "lang": "powershell",
          "caption": {
            "en": "The Hash column must match the SHA-256 on the download page exactly.",
            "zh": "Hash 列的值必须与下载页上的 SHA-256 完全一致。"
          },
          "text": "Get-FileHash \"$env:USERPROFILE\\Downloads\\GFlow4AI-*-Setup-win-x64.exe\""
        }
      },
      {
        "title": {
          "en": "Get past the SmartScreen warning",
          "zh": "通过 SmartScreen 警告"
        },
        "body": {
          "en": "When you open the file, Windows may show **Windows protected your PC**. This appears because the beta has no code-signing certificate, not because the file changed. After the hash matches, click **More info**, then **Run anyway**.\n\nWindows owns this dialog and its options depend on your system. Do not disable security protections or bypass your organization’s policy; if execution is blocked, ask your administrator.",
          "zh": "打开安装文件时，Windows 可能会提示**Windows 已保护你的电脑**。这是因为测试版没有代码签名证书，并非文件被篡改。确认哈希值一致后，点击**更多信息**，然后点击**仍要运行**。\n\n该弹窗由 Windows 控制，具体选项取决于你的系统配置。请勿关闭安全防护或绕过组织策略；如果运行被阻止，请联系管理员。"
        }
      },
      {
        "title": {
          "en": "Follow the setup wizard",
          "zh": "按照安装向导操作"
        },
        "body": {
          "en": "Pick your language, read the notes, keep **Create a desktop shortcut** ticked if you want one, and click **Install**. No admin rights are needed: the app installs into your own user folder at `%LOCALAPPDATA%\\Programs\\GFlow4AI`.\n\nWhen the wizard finishes, leave **Open GFlow4AI** ticked to launch it right away. The installer only touches its own program folder; your profiles, queue, settings and library live elsewhere and are never modified.",
          "zh": "选择语言并阅读说明，如需桌面图标请保持勾选**创建桌面快捷方式**，然后点击**安装**。整个过程无需管理员权限，应用会安装到你自己的用户目录 `%LOCALAPPDATA%\\Programs\\GFlow4AI`。\n\n向导完成时，保持勾选**打开 GFlow4AI**即可立即启动。安装程序只会修改自身程序目录；你的配置文件、队列、设置和素材库位于其他位置，不会被改动。"
        }
      },
      {
        "title": {
          "en": "Confirm the first launch",
          "zh": "确认首次启动"
        },
        "body": {
          "en": "Open GFlow4AI from the desktop or Start menu shortcut. In **Settings → About**, check the displayed version matches the download page. In **Settings → Chrome**, check the browser is detected and use **Choose chrome.exe** if needed.\n\nThe executable stays named `FlowStudio.exe` after the GFlow4AI branding change; the shortcuts point to it. Continue with [first launch](/docs/first-launch).",
          "zh": "通过桌面或开始菜单快捷方式打开 GFlow4AI。在**设置 → 关于**中检查显示的版本号是否与下载页一致。在**设置 → Chrome**中确认已检测到浏览器，如有需要可点击**选择 chrome.exe**。\n\n品牌更名为 GFlow4AI 后，可执行文件名称仍为 `FlowStudio.exe`，快捷方式会指向该文件。接下来请阅读[首次启动](/docs/first-launch)。"
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Switching from the portable ZIP",
          "zh": "从便携 ZIP 版切换"
        },
        "body": {
          "en": "If you used the portable ZIP before, just close it and run the installer. Both builds share the same data folder, so your profiles, proxies, queue and library reappear as soon as the installed app opens.\n\nDo not run the ZIP copy and the installed copy at the same time. After checking the installed app works, you can delete the old extracted folder; this never deletes your data, which lives outside it.",
          "zh": "如果你之前使用过便携 ZIP 版，只需先关闭它，然后运行安装程序即可。两个版本共用同一个数据文件夹，打开安装版后，你的配置文件、代理、队列和素材库都会立即恢复。\n\n请勿同时运行 ZIP 版和安装版。确认安装版运行正常后，你可以删除旧的解压目录；由于数据存放在目录之外，这样做不会删除你的数据。"
        }
      },
      {
        "title": {
          "en": "Updating and uninstalling later",
          "zh": "后续更新与卸载"
        },
        "body": {
          "en": "There is no auto-update: when a new version appears on the download page, close the app and run the new installer over the old one. Your data is kept because it lives outside the program folder.\n\nTo remove the app, use **Windows Settings → Apps → GFlow4AI → Uninstall**. Uninstalling removes only the program; profiles, settings and the library stay on the machine until you delete them yourself. See [updates and backup](/docs/updates-backup) for the careful routine.",
          "zh": "应用不支持自动更新：下载页发布新版本时，关闭应用并直接运行新安装程序覆盖安装即可。数据位于程序目录之外，因此会被完整保留。\n\n如需卸载，请前往 **Windows 设置 → 应用 → GFlow4AI → 卸载**。卸载只会删除程序文件；配置文件、设置和素材库会保留在电脑上，直到你手动删除。完整流程请参阅[更新与备份](/docs/updates-backup)。"
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "GFlow4AI opens from its shortcut, Settings → About shows the current version, and Chrome is detected.",
      "zh": "可以通过快捷方式正常打开 GFlow4AI，设置 → 关于显示当前版本号，且已成功检测到 Chrome。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "SmartScreen shows no “Run anyway” button. What now?",
          "zh": "SmartScreen 没有显示“仍要运行”按钮怎么办？"
        },
        "a": {
          "en": "Your organization’s policy is blocking unsigned apps. Do not disable protection; ask your administrator, or verify the SHA-256 and use the portable ZIP if your policy allows it.",
          "zh": "这说明组织策略阻止了未签名应用。请勿关闭安全防护；请联系管理员，或在策略允许的情况下校验 SHA-256 后使用便携 ZIP 版。"
        }
      },
      {
        "q": {
          "en": "Does uninstalling delete my profiles and library?",
          "zh": "卸载会删除我的配置文件和素材库吗？"
        },
        "a": {
          "en": "No. The uninstaller removes only the program folder. App data stays in `%APPDATA%\\Flow Studio` and results stay in your save folder until you delete them yourself.",
          "zh": "不会。卸载程序只会删除程序目录。应用数据保留在 `%APPDATA%\\Flow Studio`，成品保留在你设置的保存文件夹中，直到你自行删除。"
        }
      },
      {
        "q": {
          "en": "Can I keep using the portable ZIP instead?",
          "zh": "我可以继续使用便携 ZIP 版吗？"
        },
        "a": {
          "en": "Yes. Extract the whole ZIP to a writable folder and run `FlowStudio.exe` from there, never from inside the archive. Both builds share the same data; just never run both at once.",
          "zh": "可以。请将整个 ZIP 解压到可写目录，然后从解压后的目录运行 `FlowStudio.exe`，切勿直接在压缩包内运行。两个版本共享同一份数据，注意不要同时打开即可。"
        }
      }
    ],
    "related": [
      "first-launch",
      "updates-backup",
      "safety-and-data"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:about"
  },
  {
    "slug": "first-launch",
    "chapter": "start",
    "order": 3,
    "title": {
      "en": "Your first launch",
      "zh": "首次启动"
    },
    "summary": {
      "en": "Check Chrome, create a profile, and test one small request before scaling up.",
      "zh": "检查 Chrome、创建一个配置文件，并在扩大规模前先测试一个小任务。"
    },
    "before": [
      {
        "en": "Use a Windows x64 PC with internet access.",
        "zh": "使用可联网的 Windows x64 电脑。"
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "zh": "安装 Google Chrome，并准备你自己的、具备 Flow 访问权限的 Google 账号。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check the environment",
          "zh": "检查运行环境"
        },
        "body": {
          "en": "Open **Settings → Chrome** and check **Browser**. If Chrome is not found, use **Choose chrome.exe** to select your installed Google Chrome.\n\nUse the desktop app for real accounts; the website preview uses sample data.",
          "zh": "打开**设置 → Chrome**并检查**浏览器**状态。如果未找到 Chrome，请点击**选择 chrome.exe**手动指定已安装的 Google Chrome。\n\n真实账号请在桌面应用中使用；网页预览仅包含示例数据。"
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Add and sign in to one profile",
          "zh": "添加并登录一个配置文件"
        },
        "body": {
          "en": "Follow [add a profile](/docs/add-profile). Choose your proxy explicitly, or **No proxy** for the machine’s network. Use **Create and open to sign in**, then enter your Google credentials directly in Chrome.\n\nWith plain Chrome sign-in, finish with **Done** on the profile card.\n\nNames must be unique ignoring case, at most 60 characters; notes allow 200. Password-protected proxies require the Windows vault. If Chrome fails to open after creation, keep and repair the saved profile rather than adding it again.",
          "zh": "按照[添加配置文件](/docs/add-profile)的步骤操作。明确选择你的代理，或选择**不使用代理**以使用本机网络。点击**创建并打开登录**，然后在 Chrome 中直接输入你的 Google 账号信息。\n\n使用普通 Chrome 登录时，完成后请点击配置文件卡片上的**完成**。\n\n名称不能重复（不区分大小写），最多 60 个字符；备注最多 200 个字符。带密码的代理需要 Windows 凭据保护可用。如果创建后 Chrome 打开失败，请保留并修复已保存的配置文件，不要重复新建。"
        },
        "shot": "profiles-empty"
      },
      {
        "title": {
          "en": "Review limits before sending",
          "zh": "发送前检查限额"
        },
        "body": {
          "en": "In **Settings → Automation**, review **Credits cap per job** and **Daily credits cap (per profile)**. These are app safeguards, not extra Google credit.\n\nStart with a small [image request](/docs/create-image) or [video request](/docs/create-video). Review the selected model, output count, and cost before sending.",
          "zh": "在**设置 → 自动化**中检查**单任务积分上限**和**每日积分上限（每个配置文件）**。这些是应用内的安全护栏，并非 Google 额外赠送的积分。\n\n建议先从一个小的[图片生成任务](/docs/create-image)或[视频生成任务](/docs/create-video)开始，发送前核对所选模型、输出数量和预估消耗。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Follow the same job to completion",
          "zh": "跟踪同一任务直至完成"
        },
        "body": {
          "en": "Use [Queue](/docs/queue-overview) to inspect progress and [Library](/docs/library-browse) to find saved results. If progress stops, inspect the message and the original profile before submitting again.\n\nA waiting or recovery message alone does not prove Flow failed to create the output.\n\nCheck Flow access in the original profile: the app’s likely signed-in status does not prove entitlement or available credits. A new generation may cost credits.",
          "zh": "通过[队列](/docs/queue-overview)查看进度，完成后在[素材库](/docs/library-browse)查找已保存的成品。如果进度停滞，请先查看提示信息和原配置文件，再决定是否重新提交。\n\n仅出现等待或恢复提示，并不代表 Flow 生成失败。\n\n请在原配置文件中确认 Flow 权限：应用显示的“可能已登录”状态不代表账号拥有权限或剩余积分。重新发起生成可能会再次消耗积分。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "One signed-in profile can run a test job, and you know where to inspect its result.",
      "zh": "一个已登录的配置文件可以正常跑通测试任务，并且你知道在哪里查看成品。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does creating a profile sign me in?",
          "zh": "创建配置文件会自动登录吗？"
        },
        "a": {
          "en": "No. A profile creates a separate Chrome data folder. Sign in yourself in that profile’s Chrome window.",
          "zh": "不会。配置文件只会创建一个独立的 Chrome 数据文件夹，你需要亲自在该配置文件对应的 Chrome 窗口中登录。"
        }
      },
      {
        "q": {
          "en": "Why does a queued job not start?",
          "zh": "为什么队列中的任务没有开始？"
        },
        "a": {
          "en": "Check the profile’s sign-in and network, credit caps, and available concurrency. If **Open Chrome automatically when needed** is off, only profiles whose Chrome is open can receive work.",
          "zh": "请检查配置文件的登录状态、网络、积分上限和可用并发数。如果关闭了**需要时自动打开 Chrome**，则只有已打开 Chrome 的配置文件才会承接任务。"
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "zh": "我应该在哪里查看当前状态？"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "zh": "重复操作前，请先回到原配置文件卡片和队列查看当前状态。仔细阅读显示的错误提示，并保留已被接收的任务。"
        }
      }
    ],
    "related": [
      "add-profile",
      "sign-in-google",
      "queue-overview",
      "settings-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "safety-and-data",
    "chapter": "start",
    "order": 4,
    "title": {
      "en": "Safety and local data",
      "zh": "安全与本地数据"
    },
    "summary": {
      "en": "Understand Google sign-in, local profile data, proxy secrets, and agent access.",
      "zh": "了解 Google 登录、本地配置文件数据、代理凭据和 Agent 访问权限。"
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "zh": "打开桌面应用，而不是使用示例数据的网页预览。"
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "zh": "明确该配置文件应使用的 Google 账号和网络线路。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Sign in only in Chrome",
          "zh": "仅在 Chrome 中登录"
        },
        "body": {
          "en": "The app does not store your Google password or 2FA code. Enter these directly into Google’s page in the correct profile’s Chrome. Plain Chrome sign-in does not attach app control while you type your password.\n\nGoogle may still require MFA, CAPTCHA, or another account check; complete it yourself.\n\nThis describes the app’s credential handling, not an absence of sensitive data: Chrome can persist cookies and other authentication state in its profile folder.",
          "zh": "应用不会保存你的 Google 密码或双重验证码。请在正确配置文件的 Chrome 中直接向 Google 页面输入这些信息。使用普通 Chrome 登录时，输入密码期间应用不会挂载控制。\n\nGoogle 仍可能要求多因素验证（MFA）、验证码（CAPTCHA）或其他账号安全检查，需要你亲自完成。\n\n以上说明的是应用对凭据的处理方式，并不意味着本地没有敏感数据：Chrome 仍会在配置文件目录中保存 Cookie 和其他登录态信息。"
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Treat profile folders as sensitive",
          "zh": "妥善保管配置文件目录"
        },
        "body": {
          "en": "Each profile keeps cookies and history in its own local directory. Open **Settings → General → Data and security → Open folder** to locate app data. Do not post that folder or a backup publicly.\n\nThe app works locally, but creating and downloading through Google Flow still requires network communication with Google and media services.",
          "zh": "每个配置文件都会在各自的本地目录中保存 Cookie 和浏览历史。打开**设置 → 常规 → 数据与安全 → 打开文件夹**即可定位应用数据。切勿公开分享该目录或备份文件。\n\n虽然应用在本地运行，但通过 Google Flow 生成和下载成品仍需与 Google 及媒体服务进行网络通信。"
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Protect proxy and agent credentials",
          "zh": "保护代理和 Agent 凭据"
        },
        "body": {
          "en": "Proxy passwords are encrypted using Windows on this machine. If the vault is unavailable, password-protected proxies are blocked. A proxy failure does not trigger a silent switch to your real IP.\n\nLocal MCP/REST access uses separate API keys for applications. Give keys only to trusted clients and review [agent limits](/docs/agent-limits).\n\nWindows DPAPI protects proxy passwords, not every database field or media file. The proxy route is not a guarantee that all Chrome background DNS traffic is blocked.",
          "zh": "代理密码使用本机 Windows 系统机制加密保存。如果加密保护不可用，带密码的代理将被阻止保存。代理失效时，应用不会静默回退到你的真实 IP。\n\n本地 MCP/REST 接口为外部应用使用独立的 API 密钥。请仅向可信客户端提供密钥，并查阅[Agent 限制](/docs/agent-limits)。\n\nWindows DPAPI 保护的是代理密码，而非全部数据库字段或媒体文件。配置代理线路也不能保证拦截 Chrome 所有的后台 DNS 流量。"
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Back up before changing program files",
          "zh": "变更程序文件前先备份"
        },
        "body": {
          "en": "Follow [updates and backup](/docs/updates-backup). Include both the app data directory and the actual results folder. Removing the program folder does not necessarily remove stored profiles or Library files.\n\nDo not assume a backup of Windows-encrypted secrets will work on another machine.",
          "zh": "请参照[更新与备份](/docs/updates-backup)执行备份，同时包含应用数据目录和实际的成品保存文件夹。删除程序目录并不会一并删除已保存的配置文件或素材库文件。\n\n请勿默认通过 Windows 加密的凭据备份能直接迁移到另一台电脑使用。"
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Delete only after checking",
          "zh": "确认后再删除"
        },
        "body": {
          "en": "Finish work and close the profile’s Chrome, then use its menu to delete the profile. Confirm the named profile or keep it; deletion removes its Chrome directory and metadata and has no undo. Back up sensitive data privately first.",
          "zh": "等待任务完成并关闭该配置文件的 Chrome 后，再通过菜单删除配置文件。在确认框中核对配置文件名称后决定删除或保留；删除会移除其 Chrome 目录与元数据且无法撤销。操作前请先私密备份敏感数据。"
        },
        "shot": "profile-menu"
      }
    ],
    "success": {
      "en": "You know which data is sensitive, where to find it, and what to protect before sharing or updating.",
      "zh": "你清楚哪些数据属于敏感信息、存放在哪里，以及在分享或更新前需要保护哪些内容。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does local-only mean no internet is used?",
          "zh": "本地运行意味着完全不联网吗？"
        },
        "a": {
          "en": "No. Settings and stored app data are local; Google sign-in, Flow generation, and media downloads require network access.",
          "zh": "不是。设置与应用数据保存在本地，但 Google 登录、Flow 生成以及媒体下载都需要联网。"
        }
      },
      {
        "q": {
          "en": "Can I continue if the proxy fails?",
          "zh": "代理失败时可以继续使用吗？"
        },
        "a": {
          "en": "Repair or check the configured proxy first. The app does not silently switch a proxy profile to your real IP.",
          "zh": "请先检查或修复已配置的代理。应用不会将配置了代理的配置文件静默切换到你的真实 IP。"
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "zh": "我应该在哪里查看当前状态？"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "zh": "重复操作前，请先回到原配置文件卡片和队列查看当前状态。仔细阅读显示的错误提示，并保留已被接收的任务。"
        }
      }
    ],
    "related": [
      "updates-backup",
      "proxy-setup",
      "api-keys",
      "agent-limits"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:general"
  }
];
