import type { GuideArticle } from "../types";

export const SETTINGS: GuideArticle[] = [
  {
    "slug": "settings-overview",
    "chapter": "settings",
    "order": 1,
    "title": {
      "en": "Review settings",
      "zh": "检查设置"
    },
    "summary": {
      "en": "Locate browser, automation, storage, and agent settings before running batches.",
      "zh": "在批量运行任务前，先熟悉浏览器、自动化、存储与 Agent 相关设置。"
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "zh": "打开桌面端应用，而不是带示例数据的网页预览。"
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "zh": "明确该配置文件要使用的 Google 账号和网络线路。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Review general settings",
          "zh": "检查常规设置"
        },
        "body": {
          "en": "Open **Settings → General**. **Live previews** controls thumbnail refresh; less frequent capture reduces capture work. **Frosted glass** offers **Full**, **Light**, and **Flat**; the lighter choices suit virtual machines or RDP.\n\nUnder **Data and security**, inspect vault availability and use **Open folder** to locate app data.\n\nChanges save immediately; there is no global Save button. Language defaults to Chinese and changes only the app interface, not websites or Chrome. When the settings tabs are focused, use Left/Right, Home or End to select tabs; turning thumbnail refresh off does not disconnect the app.",
          "zh": "打开**设置 → 常规**。**实时预览**用于控制缩略图刷新频率，降低截取频率可减轻系统负载。**毛玻璃效果**提供**完整**、**轻度**与**扁平**三档，较轻的档位更适合虚拟机或远程桌面（RDP）环境。\n\n在**数据与安全**下，可检查凭据保险库是否可用，并通过**打开文件夹**定位应用数据目录。\n\n所有更改均会立即保存，无需点击全局保存按钮。界面语言默认为中文，且仅改变应用界面，不会影响网站或 Chrome 语言。当焦点位于设置选项卡栏时，可使用左/右方向键、Home 或 End 键切换选项卡；关闭缩略图刷新不会断开应用连接。"
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Review Chrome behavior",
          "zh": "检查 Chrome 行为设置"
        },
        "body": {
          "en": "In **Chrome**, check browser detection, **Sign in to Google with**, and **Keep working Chrome inside the app**. Plain sign-in always opens visibly; controlled Chrome can be kept out of the way.\n\n**Maximum open at once** limits open Chrome instances. It is different from the number of profiles creating concurrently.\n\nOpen Chrome is limited to 1–24. This is separate from the 1–20 profiles generating at once. Plain sign-in remains visible even if working Chrome is kept inside the app.",
          "zh": "在 **Chrome** 选项卡中，检查浏览器路径检测、**登录 Google 时使用**以及**在应用内静默运行工作 Chrome**。普通登录窗口始终可见；受控工作 Chrome 则可收在后台避免干扰。\n\n**同时打开数量上限**限制可同时打开的 Chrome 实例数量，这与并发生成的配置文件数量是两个独立的概念。\n\n同时打开的 Chrome 数量上限为 1–24，与可同时生成的 1–20 个配置文件互不相同。即使开启了在应用内静默运行工作 Chrome，用于登录的普通 Chrome 仍会以可见窗口打开。"
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Review automation safeguards",
          "zh": "检查自动化安全护栏"
        },
        "body": {
          "en": "In **Automation**, review:\n- **Credits cap per job** and **Daily credits cap (per profile)**.\n- **Profiles generating at once** and **Jobs at once per profile**.\n- **Pause between jobs** and **Open Chrome automatically when needed**.\n- **Agree to Flow's image-rights question automatically** (on by default): when an input image is uploaded and Flow asks whether you have the rights to it, the app agrees for you in any Flow language. Only use images you have the rights to; turn it off to answer yourself.\n- **Close Chrome after its work** (15 seconds by default) and **Close unused Chrome** (10 minutes by default): a profile with no running or waiting jobs has its Chrome closed to free memory, and the app reopens it when new work arrives. Chrome is not closed while you view its screen or after you take it out.\n\nA daily cap of 0 means no daily app cap. Per-profile parallel jobs apply only with **Close Chrome**. Start conservatively and see [jobs per profile](/docs/jobs-per-profile).\n\nThe per-job cap accepts 0–1000 credits and the daily per-profile cap 0–100000, using this computer’s calendar day. Only the daily zero explicitly means unlimited. Jobs per profile is 1–4 with closed waiting; otherwise one. Items per working project is 10–200: the app starts a new project daily or sooner at the item limit. Pause choices are 5, 10, 20 or 40 seconds with ±20% variation.",
          "zh": "在**自动化**选项卡中，请检查以下各项：\n- **单任务积分上限**与**每日积分上限（按配置文件）**。\n- **同时生成的配置文件数**与**每个配置文件并发任务数**。\n- **任务间隔时间**与**需要时自动打开 Chrome**。\n- **自动同意 Flow 的图片版权确认**（默认开启）：当上传输入图片且 Flow 询问你是否拥有该图片使用权时，无论 Flow 当前为何种语言，应用都会代为确认。请仅使用你拥有合法权利的图片；如需手动回答，可关闭此项。\n- **任务完成后关闭 Chrome**（默认 15 秒）与**关闭闲置 Chrome**（默认 10 分钟）：当某个配置文件没有正在运行或等待中的任务时，应用会关闭其 Chrome 以释放内存，有新任务到达时再自动重开。当你正在查看该画面或已将窗口调出桌面时，不会自动关闭 Chrome。\n\n每日上限设为 0 表示应用不设每日积分上限。单配置文件多任务并发仅在启用**关闭 Chrome** 等待模式时生效。建议先保守配置，并参阅[每个配置文件的并发任务](/docs/jobs-per-profile)。\n\n单任务上限范围为 0–1000 积分，按配置文件的每日上限范围为 0–100000（按本机自然日计算）；仅每日上限的 0 明确表示不限制。在关闭 Chrome 等待模式下，每个配置文件可设 1–4 个并发任务，其他模式下为 1 个。每个工作项目的条目上限为 10–200：应用会按天新建项目，或在达到条目上限时提前新建。间隔时间可选 5、10、20 或 40 秒，并带有 ±20% 随机波动。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Locate results and optional integrations",
          "zh": "确认保存路径与可选集成"
        },
        "body": {
          "en": "Under **Save folder**, use **Open** to inspect the current destination and **Change folder** to choose another. Do not assume changing the destination relocates older files.\n\n**API & agent** configures local clients; follow [Connect an agent](/docs/connect-overview) before issuing keys. **About** shows the version and whether you are in a sample-data web preview.",
          "zh": "在**保存文件夹**下，点击**打开**可查看当前保存位置，点击**更改文件夹**可选择新目录。注意更改目录并不会自动迁移历史文件。\n\n**API 与 Agent** 用于配置本地客户端；签发密钥前请先阅读[连接 AI Agent](/docs/connect-overview)。**关于**页面会显示版本号，并标明当前是否为带示例数据的网页预览。"
        }
      },
      {
        "title": {
          "en": "Choose how accepted video waits",
          "zh": "选择已受理视频的等待方式"
        },
        "body": {
          "en": "In While Flow generates video, choose Keep Flow open, Light Chrome or Close Chrome. Light mode keeps a small page; closed mode can monitor and download through the profile’s route with no browser image. Only supported accepted jobs use these modes; recovery follows the same accepted job rather than generating again. See [waiting with Chrome off](/docs/chrome-off-waiting) before increasing parallel jobs.",
          "zh": "在**Flow 生成视频期间**中，可选择**保持 Flow 打开**、**轻量 Chrome** 或**关闭 Chrome**。轻量模式仅保留一个精简页面；关闭模式则在不显示浏览器画面的情况下，通过该配置文件的网络线路监控进度并下载成品。仅符合条件的已受理任务会使用这些模式；异常恢复会继续跟踪同一个已受理任务，而不会重新生成。提高并发任务数前，请先查看[关闭 Chrome 等待](/docs/chrome-off-waiting)。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Protect optional API access",
          "zh": "保护可选的 API 访问"
        },
        "body": {
          "en": "Use API & agent only if you need local clients, then follow [Connect an agent](/docs/connect-overview). A newly created API key is shown once: copy it to a private location, set limits and revoke it if exposed. This integration is optional for Studio.",
          "zh": "仅在需要接入本地客户端时启用 **API 与 Agent**，并遵循[连接 AI Agent](/docs/connect-overview)的步骤。新建的 API 密钥只会完整显示一次：请将其复制到私密位置、设置好上限，若发生泄露请立即吊销。对于日常使用工作室，此项集成完全可选。"
        },
        "shot": "settings-api"
      }
    ],
    "success": {
      "en": "You know the active browser, output location, and automation limits before sending work.",
      "zh": "在提交任务之前，你已清楚当前使用的浏览器、输出保存位置以及自动化限制。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the per-profile job control disabled?",
          "zh": "为什么“每个配置文件并发任务数”无法调整？"
        },
        "a": {
          "en": "It applies only when **While Flow generates video** is set to **Close Chrome**. Other waiting modes currently use one job per profile.",
          "zh": "该选项仅在**Flow 生成视频期间**设为**关闭 Chrome** 时生效。其他等待模式目前每个配置文件固定同时运行 1 个任务。"
        }
      },
      {
        "q": {
          "en": "Does changing a cap add Google credits?",
          "zh": "修改积分上限会增加 Google 积分吗？"
        },
        "a": {
          "en": "No. These settings constrain app submission; Google controls the account’s actual credits and access.",
          "zh": "不会。这些设置仅用于约束应用内的任务提交行为；账号的实际积分余额与使用权限由 Google 控制。"
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "zh": "应该在哪里查看当前状态？"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "zh": "重复操作前，请先返回原配置文件卡片和队列查看状态。仔细阅读可见的错误提示，保留已被受理的任务。"
        }
      }
    ],
    "related": [
      "chrome-off-waiting",
      "credits-and-cost",
      "updates-backup",
      "connect-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:general"
  },
  {
    "slug": "updates-backup",
    "chapter": "settings",
    "order": 2,
    "title": {
      "en": "Updates and backup",
      "zh": "更新与备份"
    },
    "summary": {
      "en": "Back up local data and results before replacing the portable program files.",
      "zh": "在替换便携版程序文件之前，先备份本地数据与输出结果。"
    },
    "before": [
      {
        "en": "Have the new release ZIP from the official download page.",
        "zh": "已从官方下载页获取新版本的发布包（ZIP 或安装程序）。"
      },
      {
        "en": "Have a private backup destination with enough space for app data and result files.",
        "zh": "准备好空间充足的私密备份位置，用于存放应用数据与输出文件。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Locate both storage locations",
          "zh": "确定两处存储位置"
        },
        "body": {
          "en": "In **Settings → General → Data and security**, use **Open folder** and record the actual data location. In **Automation → Save folder**, use **Open** and record the results location too.\n\nThese may be separate from the extracted program folder. Backing up only `FlowStudio.exe` does not back up profiles or outputs.\n\nDesktop defaults to Documents/Flow Studio for results; always use the actual displayed path if it differs. Data lives under Electron userData, separately from the portable executable.",
          "zh": "在**设置 → 常规 → 数据与安全**中点击**打开文件夹**，记下实际的数据目录位置。再到**自动化 → 保存文件夹**点击**打开**，同时记下输出结果的保存位置。\n\n这两个目录可能与解压后的程序文件夹分开存放。仅备份 `FlowStudio.exe` 并不会备份你的配置文件或输出成品。\n\n桌面版默认将输出结果保存到 `Documents/Flow Studio`，如你曾修改过路径，请始终以界面实际显示的路径为准。应用数据位于 Electron 的 `userData` 目录中，独立于便携版可执行文件。"
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Finish work and close before copying",
          "zh": "完成当前任务并关闭应用后再复制"
        },
        "body": {
          "en": "Let active jobs finish and inspect any accepted jobs still needing attention before updating. Close the app and its managed Chrome processes before copying the data, so files are not changing during backup.\n\nCopy the data directory and result directory to your private backup destination. Verify that the copies contain the expected files.",
          "zh": "更新前，请先等待进行中的任务完成，并处理好仍需关注的已受理任务。复制数据前务必关闭应用及其托管的所有 Chrome 进程，避免备份过程中文件持续变动。\n\n将数据目录与结果目录复制到私密备份位置，并检查备份副本是否完整包含所需文件。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Install the new release",
          "zh": "安装新版本"
        },
        "body": {
          "en": "There is no auto-update or in-app update button. With the app closed, download the new installer from the download page, check its published SHA-256, and run it over the old install. If you use the portable ZIP instead, extract the entire new ZIP into a writable program folder and launch `FlowStudio.exe`.\n\nEither way, do not delete the data or results folders when replacing program files; profiles, queue and library live outside them and are kept.",
          "zh": "应用不提供自动更新，也没有内置更新按钮。关闭应用后，从下载页获取新版安装程序，核对官方公布的 SHA-256 校验值，然后直接覆盖安装即可。如果使用的是便携版 ZIP，请将整个新版 ZIP 解压到具有写入权限的程序文件夹中并启动 `FlowStudio.exe`。\n\n无论采用哪种方式，替换程序文件时都不要删除数据目录或结果目录；配置文件、队列和素材库保存在程序目录之外，会自动保留。"
        }
      },
      {
        "title": {
          "en": "Verify before resuming a batch",
          "zh": "恢复批量任务前先完成验证"
        },
        "body": {
          "en": "Check **Settings → About**, profile cards, Queue history, and Library files. Open the results folder and try one small job before resuming a batch.\n\nKeep the backup until verification is complete. Treat profile backups as sensitive; Windows-protected secrets are machine-bound, so copying them is not a guaranteed migration to another PC.",
          "zh": "检查**设置 → 关于**中的版本号，以及配置文件卡片、队列历史和素材库文件。打开结果文件夹并先试跑一个小任务，确认无误后再恢复批量生成。\n\n在全部验证完成之前请保留备份。配置文件备份属于敏感数据，请妥善保管；由 Windows 加密保护的凭据与当前电脑绑定，直接复制并不保证能迁移到另一台电脑。"
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Keep a full backup before migration",
          "zh": "迁移升级前保留完整备份"
        },
        "body": {
          "en": "Opening an older database creates a migration `.bak` before upgrading its schema. That is a database-only safety copy, not a full backup of Chrome cookies, profiles or media. Older app versions reject a newer schema; do not treat downgrading the executable as a safe restore. Windows-protected secrets may require the same Windows user and machine.",
          "zh": "打开旧版数据库时，应用会在升级数据结构前自动生成一份 `.bak` 迁移副本。但这只是数据库本身的安全副本，并不涵盖 Chrome Cookie、配置文件或媒体文件。旧版应用会拒绝打开较新结构的数据库，因此切勿将“降级程序文件”当作安全回滚方式。受 Windows 保护的凭据通常还需要相同的 Windows 用户和设备才能解密。"
        }
      }
    ],
    "success": {
      "en": "The new version opens with your expected profiles and result files, and a private backup is retained.",
      "zh": "新版本正常打开且完整保留了你的配置文件与输出文件，同时你也留有私密备份。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does deleting the program remove all my data?",
          "zh": "删除程序文件会清除我的全部数据吗？"
        },
        "a": {
          "en": "Not necessarily. Profiles and Library files can live outside the program directory. Identify their actual locations before removal.",
          "zh": "不一定。配置文件和素材库文件通常存放在程序目录之外。如需彻底清理，请先确认它们的实际位置。"
        }
      },
      {
        "q": {
          "en": "Can I open an upgraded database in an older app?",
          "zh": "可以用旧版应用打开已经升级过的数据库吗？"
        },
        "a": {
          "en": "Do not assume compatibility. The specification includes schema migrations and older-version rejection for newer databases. Keep a pre-update backup rather than relying on downgrading in place.",
          "zh": "请勿假定兼容。应用包含数据库结构迁移机制，旧版本会拒绝加载更新后的数据库结构。务必保留更新前的完整备份，而不要指望直接降级覆盖。"
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "zh": "应该在哪里查看当前状态？"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "zh": "重复操作前，请先返回原配置文件卡片和队列查看状态。仔细阅读可见的错误提示，保留已被受理的任务。"
        }
      }
    ],
    "related": [
      "install",
      "safety-and-data",
      "library-browse"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:about"
  }
];
