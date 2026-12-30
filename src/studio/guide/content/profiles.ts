import type { GuideArticle } from "../types";

export const PROFILES: GuideArticle[] = [
  {
    "slug": "add-profile",
    "chapter": "profiles",
    "order": 1,
    "title": {
      "en": "Add a Google profile",
      "zh": "添加 Google 配置文件"
    },
    "summary": {
      "en": "Create an isolated Chrome profile and choose how it connects.",
      "zh": "创建独立的 Chrome 配置文件并选择其网络连接方式。"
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
          "en": "Open the profile form",
          "zh": "打开配置文件表单"
        },
        "body": {
          "en": "In Profiles, click Add profile to open the Add Google profile dialog. Pick one of eight avatars, enter a Name and optionally a Note. A profile name is a local label, not a Google email.\n\nNames are normalized to NFC, repeated whitespace is collapsed, and uniqueness ignores case. Use at most 60 Unicode characters for the name and 200 for the note; remove control or invalid characters.",
          "zh": "在配置文件页面点击“添加配置文件”，打开“添加 Google 配置文件”弹窗。在八个头像中选一个，输入名称以及可选的备注。配置文件名称只是本地标签，不是 Google 邮箱。\n\n名称会进行 NFC 规范化并折叠连续空格，查重时不区分大小写。名称最多 60 个 Unicode 字符，备注最多 200 个字符；请去除控制字符或非法字符。"
        },
        "shot": "profile-add"
      },
      {
        "title": {
          "en": "Choose the network deliberately",
          "zh": "明确选择网络线路"
        },
        "body": {
          "en": "Choose **Use proxy** and paste the proxy supplied to you, or explicitly choose **No proxy**. Leaving an empty proxy field in proxy mode is not the same as selecting no proxy.\n\nFollow [proxy setup](/docs/proxy-setup) to validate the address and check connectivity.",
          "zh": "选择**使用代理**并粘贴服务商提供的代理地址，或明确选择**不使用代理**。在代理模式下把输入框留空，并不等同于选择不使用代理。\n\n请按照[代理设置](/docs/proxy-setup)验证地址格式并测试连通性。"
        },
        "shot": "profile-proxy-check"
      },
      {
        "title": {
          "en": "Set Chrome time and language",
          "zh": "设置 Chrome 时区与语言"
        },
        "body": {
          "en": "Before opening Chrome, edit Time & language in Chrome in the form. Time zone can follow the proxy IP, use a fixed IANA zone such as `America/New_York`, or use the system. Website and Chrome menu language can follow the proxy IP, use a preset, or keep Chrome’s language. Without a proxy, IP-following uses system values; a preview is not proof that an already running browser changed.",
          "zh": "在打开 Chrome 之前，可在表单中编辑“Chrome 中的时间与语言”。时区可设为跟随代理 IP、指定固定 IANA 时区（如 `America/New_York`）或跟随系统。网页和 Chrome 菜单语言可设为跟随代理 IP、选用预设，或保持 Chrome 原有语言。未配置代理时，“跟随 IP”会使用系统值；表单预览并不代表已运行的浏览器已切换生效。"
        },
        "shot": "profile-network"
      },
      {
        "title": {
          "en": "Save or open for sign-in",
          "zh": "保存或直接打开登录"
        },
        "body": {
          "en": "Choose **Save only** to create the profile without opening Chrome, or **Create and open to sign in** to create it and open Google sign-in.\n\nCheck the new card before creating another profile. If Chrome could not open after creation, the saved profile may already exist; do not create a duplicate to solve a browser error.\n\n“Profile created, but Chrome couldn't open” means creation succeeded but launch failed. Find the existing card and fix Chrome or its proxy.",
          "zh": "选择**仅保存**可在不打开 Chrome 的情况下创建配置文件，或选择**创建并打开登录**以立即创建并打开 Google 登录页。\n\n创建下一个配置文件前，请先查看刚生成的卡片。如果创建后 Chrome 打开失败，该配置文件可能已经保存成功；切勿为了排查浏览器报错而重复新建。\n\n提示“配置文件已创建，但无法打开 Chrome”表示保存已成功但启动失败。找到已有的卡片并修复 Chrome 或代理配置即可。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Complete Google sign-in",
          "zh": "完成 Google 登录"
        },
        "body": {
          "en": "Sign in in the newly opened Chrome window. If you saved only, use **Open to sign in** on the profile card. Follow [Google sign-in](/docs/sign-in-google) and finish any verification before sending a job.",
          "zh": "在新打开的 Chrome 窗口中登录。如果此前选择了仅保存，请点击配置文件卡片上的**打开登录**。发送任务前，请按照[登录 Google](/docs/sign-in-google)完成所有验证步骤。"
        },
        "shot": "viewer-plain"
      }
    ],
    "success": {
      "en": "A new profile card exists with the intended name and network choice.",
      "zh": "配置文件列表中出现带有预期名称和网络设置的新卡片。"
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
          "en": "Why can I not save?",
          "zh": "为什么无法保存？"
        },
        "a": {
          "en": "Read the field error. Check the name, explicitly choose a network mode, and correct any proxy or network preference validation error. Password proxies also require the Windows vault.",
          "zh": "请查看输入框下方的错误提示。检查名称是否合规、明确选择网络模式，并修正代理或网络偏好校验错误。带密码的代理还需要 Windows 加密保护处于可用状态。"
        }
      },
      {
        "q": {
          "en": "Why does validation reject the form?",
          "zh": "为什么表单校验不通过？"
        },
        "a": {
          "en": "Provide a name, keep it within 60 characters, remove invalid characters and avoid a duplicate. Keep the note within 200 characters and select an avatar; the form shows “Give the profile a name”, “Names can be at most 60 characters”, “The name has characters that aren't allowed”, “A profile with this name already exists”, “Notes can be at most 200 characters” or “Choose an avatar”.",
          "zh": "请填写不超过 60 个字符、无非法字符且不重复的名称，备注控制在 200 个字符以内，并选择一个头像；表单会分别提示“请为配置文件命名”、“名称最多 60 个字符”、“名称包含不允许的字符”、“已存在同名配置文件”、“备注最多 200 个字符”或“请选择一个头像”。"
        }
      }
    ],
    "related": [
      "sign-in-google",
      "proxy-setup",
      "bulk-add-profiles"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "sign-in-google",
    "chapter": "profiles",
    "order": 2,
    "title": {
      "en": "Sign in to Google",
      "zh": "登录 Google"
    },
    "summary": {
      "en": "Use the right Chrome window and hand it back to the app after plain sign-in.",
      "zh": "在正确的 Chrome 窗口中登录，并在普通 Chrome 登录完成后将其交还给应用。"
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
          "en": "Choose the sign-in mode",
          "zh": "选择登录方式"
        },
        "body": {
          "en": "In Settings → Chrome → Sign in to Google with, choose Plain Chrome or Controlled. Plain Chrome has no app control or live image while you enter credentials. It uses the profile’s proxy and language, but the system time; controlled Chrome follows the saved time zone preference, which may be proxy-based, fixed or system.",
          "zh": "在设置 → Chrome → 登录 Google 方式中，选择“普通 Chrome”或“受控 Chrome”。普通 Chrome 在你输入账号密码期间不挂载应用控制，也没有实时画面；它使用该配置文件的代理和语言，但时区沿用系统时间；受控 Chrome 则按保存的时区偏好生效（跟随代理、固定时区或系统时区）。"
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Open the intended profile",
          "zh": "打开目标配置文件"
        },
        "body": {
          "en": "Use **Open to sign in** on that profile’s card. Check the profile name before entering credentials; signing in to your everyday Chrome window does not sign in this separate app profile.\n\nA running signed-out card offers Sign in; the More actions menu also offers Google sign-in. Starting plain sign-in from controlled Chrome closes controlled Chrome first, so finish active work before switching.",
          "zh": "点击目标配置文件卡片上的**打开登录**。输入账号前请核对配置文件名称；在你日常使用的 Chrome 窗口中登录并不会同步到应用内独立的配置文件。\n\n运行中但未登录的卡片会显示“登录”按钮，“更多操作”菜单也提供 Google 登录入口。从受控 Chrome 切换启动普通登录会先关闭受控 Chrome，因此切换前请等待进行中的任务完成。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Complete checks directly with Google",
          "zh": "直接完成 Google 安全验证"
        },
        "body": {
          "en": "Enter your Google email and password in Chrome, then complete any MFA or CAPTCHA yourself. Do not put a password or verification code in a profile note, Studio prompt, or support message.\n\nConfirm that this account can access Flow. A successful Google sign-in alone does not grant Flow eligibility or credits.",
          "zh": "在 Chrome 中输入你的 Google 邮箱和密码，并亲自完成所有 MFA 多因素验证或 CAPTCHA 验证码。切勿将密码或验证码写入配置文件备注、工作室提示词或求助消息中。\n\n请确认该账号可以正常访问 Flow。仅成功登录 Google 并不会自动获得 Flow 使用资格或积分。"
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Hand plain Chrome back for work",
          "zh": "完成普通登录并交还应用使用"
        },
        "body": {
          "en": "After finishing plain sign-in, click **Done** on the profile card. The app closes plain Chrome, reads the saved session and leaves Chrome closed to keep the computer light; it opens the working Chrome by itself when a job is due, or when you click **Open Chrome**.\n\nInspect [profile status](/docs/profile-status), then run a small test instead of immediately submitting a large batch.\n\nThe session is read from the profile directory after plain Chrome has closed. The card then shows whether the profile is signed in.",
          "zh": "通过普通 Chrome 登录完成后，点击配置文件卡片上的**完成**。应用会关闭普通 Chrome、读取已保存的会话，并保持 Chrome 关闭以减轻系统占用；当轮到任务执行或你点击**打开 Chrome**时，应用会自动启动工作用 Chrome。\n\n检查[配置文件状态](/docs/profile-status)后，先运行一个小测试任务，而不要立即提交大批量任务。\n\n登录态会在普通 Chrome 关闭后从配置文件目录中读取，随后卡片会显示该配置文件是否已登录。"
        },
        "shot": "viewer"
      }
    ],
    "success": {
      "en": "The same profile opens in working Chrome and can access Flow with your intended account.",
      "zh": "同一配置文件可以在工作用 Chrome 中正常打开，并以预期账号访问 Flow。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is there no live preview while signing in?",
          "zh": "为什么登录时看不到实时画面？"
        },
        "a": {
          "en": "Plain Chrome sign-in is intentionally not controlled. Finish sign-in and choose **Done**, then **Open Chrome**, before using the controlled viewer.",
          "zh": "普通 Chrome 登录刻意不附加自动化控制。完成登录后点击**完成**，再点击**打开 Chrome**即可使用受控查看器。"
        }
      },
      {
        "q": {
          "en": "Google asks for verification again. Should I keep retrying?",
          "zh": "Google 再次要求验证，我应该一直重试吗？"
        },
        "a": {
          "en": "Complete the check yourself in the correct profile. The app does not bypass Google verification; repeated automated retries are not a substitute for completing it.",
          "zh": "请在对应配置文件中亲自完成验证。应用不会绕过 Google 验证，反复自动重试无法替代人工完成验证。"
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
      "profile-status",
      "live-viewer",
      "safety-and-data"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "proxy-setup",
    "chapter": "profiles",
    "order": 3,
    "title": {
      "en": "Set up a profile proxy",
      "zh": "配置配置文件代理"
    },
    "summary": {
      "en": "Enter a supported proxy, check it, and apply changes to the next Chrome launch.",
      "zh": "输入受支持的代理地址、执行连通性检查，并在下次启动 Chrome 时生效。"
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "zh": "打开桌面应用，而不是使用示例数据的网页预览。"
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "zh": "明确该配置文件应使用的 Google 账号和网络线路。"
      },
      {
        "en": "Have the proxy host, port, and any required credentials from your provider.",
        "zh": "准备好服务商提供的代理主机地址、端口以及所需认证信息。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Select the proxy mode",
          "zh": "选择代理模式"
        },
        "body": {
          "en": "In the profile form, use **Use proxy** for a new proxy. When editing a profile with an existing proxy, use **Keep current proxy** to keep it or **Change proxy** to replace it. Choose **No proxy** only if you intend to use the machine’s network.",
          "zh": "在配置文件表单中，配置新代理请选择**使用代理**。编辑已有代理的配置文件时，选择**保留当前代理**以维持不变，或选择**更换代理**以替换配置。只有在你确实打算使用本机网络时才选择**不使用代理**。"
        },
        "shot": "profile-add"
      },
      {
        "title": {
          "en": "Paste a supported address",
          "zh": "粘贴受支持的代理格式"
        },
        "body": {
          "en": "Supported forms include:\n- `host:port`\n- `host:port:user:pass`\n- `user:pass@host:port`\n- `http://host:port`, `https://host:port`, or `socks5://host:port`\n\nReplace placeholders with your real settings. Do not include spaces. Bracket an IPv6 host, for example `[::1]:8080`.\n\nPorts must be 1–65535. SOCKS aliases `socks` and `socks5h` are accepted; percent-encoded credentials must decode correctly. Parsing an address is separate from testing its connection.",
          "zh": "支持的格式包括：\n- `host:port`\n- `host:port:user:pass`\n- `user:pass@host:port`\n- `http://host:port`、`https://host:port` 或 `socks5://host:port`\n\n请将占位符替换为真实配置，不要包含空格。IPv6 主机需用方括号包裹，例如 `[::1]:8080`。\n\n端口必须在 1–65535 之间。支持 SOCKS 别名 `socks` 和 `socks5h`；经过百分号编码的凭据必须能正常解码。地址语法解析与实际连通性测试是两个独立步骤。"
        }
      },
      {
        "title": {
          "en": "Check before relying on it",
          "zh": "使用前先检查代理"
        },
        "body": {
          "en": "Use the proxy check offered in the form and inspect the returned result. Correct a failed connection or authentication check before sending work. A successful proxy check is not proof that Google has granted the account access to Flow.\n\nIf Windows encryption is unavailable, the app blocks saving a proxy password rather than storing it unprotected.\n\nConnectivity checking is optional for saving; valid syntax, valid network preferences and an available vault for passwords are not optional. A previous check result is historical, not a live guarantee of the browser’s route.",
          "zh": "使用表单内提供的代理检查功能并查看返回结果。发送任务前，请先修正连接失败或认证失败的问题。代理检查通过并不代表 Google 已向该账号授予 Flow 访问权限。\n\n如果 Windows 加密机制不可用，应用会阻止保存代理密码，而不会以未保护方式存储。\n\n保存配置文件时不强制先测连通性，但语法有效、网络偏好合法以及密码加密保护可用是必须满足的条件。历史检查结果仅反映当时状态，不能保证浏览器当前线路一直有效。"
        },
        "shot": "profile-proxy-check"
      },
      {
        "title": {
          "en": "Save and reopen Chrome",
          "zh": "保存并重新打开 Chrome"
        },
        "body": {
          "en": "Choose **Save changes** when editing. Proxy or network preference changes made while Chrome is running apply when Chrome is reopened. Wait for ongoing work to finish before closing its browser.\n\nIf the proxy fails later, repair that route; the app does not silently fall back to your real IP.",
          "zh": "编辑完成后点击**保存更改**。在 Chrome 运行期间修改的代理或网络偏好会在重新打开 Chrome 后生效。关闭该配置文件浏览器前，请先等待进行中的任务结束。\n\n如果代理后续失效，请修复该线路；应用不会静默回退到你的真实 IP。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Inspect the running identity",
          "zh": "检查运行中的身份信息"
        },
        "body": {
          "en": "On a controlled running profile, use the profile menu’s identity check and compare the reported IP, time zone and language with your intention. This inspects what Chrome exposes; it does not guarantee anonymity, anti-detection or Flow eligibility.",
          "zh": "在运行受控 Chrome 的配置文件上，使用菜单中的“检查身份”功能，将返回的 IP、时区和语言与你的预期配置进行核对。该操作仅用于检查 Chrome 对外暴露的信息，不构成匿名性、反检测或 Flow 资格保证。"
        },
        "shot": "profile-identity"
      }
    ],
    "success": {
      "en": "The profile saves the intended proxy and its reopened Chrome uses the updated configuration.",
      "zh": "配置文件已保存目标代理，且重新打开的 Chrome 使用了更新后的网络配置。"
    },
    "troubleshoot": [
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
          "en": "Why does the old route still appear?",
          "zh": "为什么显示的还是旧线路？"
        },
        "a": {
          "en": "Saving does not reconfigure an already running Chrome. Finish current work and reopen that profile’s Chrome after saving.",
          "zh": "保存配置不会即时改写已在运行的 Chrome。请在当前任务结束后，关闭并重新打开该配置文件的 Chrome。"
        }
      },
      {
        "q": {
          "en": "Can I share a screenshot of the proxy field?",
          "zh": "可以分享代理输入框的截图吗？"
        },
        "a": {
          "en": "Remove usernames, passwords, and other sensitive details first. Use masked information when asking for help.",
          "zh": "请先隐去用户名、密码和其他敏感信息。求助时仅提供脱敏后的内容。"
        }
      }
    ],
    "related": [
      "add-profile",
      "bulk-add-profiles",
      "safety-and-data"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "bulk-add-profiles",
    "chapter": "profiles",
    "order": 4,
    "title": {
      "en": "Add multiple profiles",
      "zh": "批量添加配置文件"
    },
    "summary": {
      "en": "Preview a batch of proxy or no-proxy profiles before creating them.",
      "zh": "在批量创建前预览带代理或不带代理的配置文件列表。"
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "zh": "打开桌面应用，而不是使用示例数据的网页预览。"
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "zh": "明确这些配置文件应使用的 Google 账号和网络线路。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the batch dialog",
          "zh": "打开批量创建弹窗"
        },
        "body": {
          "en": "In Profiles, open Bulk → Add many profiles from a proxy list. Enter Name prefix, up to 40 characters; the planner generates numbered names avoiding existing profile names. This creates local profiles, not Google accounts or authenticated sessions.",
          "zh": "在配置文件页面打开“批量操作 → 从代理列表批量添加配置文件”。输入名称前缀（最多 40 个字符），系统会自动生成带编号且避开重名的名称。这只会创建本地配置文件，不会创建 Google 账号或已登录会话。"
        },
        "shot": "bulk-menu"
      },
      {
        "title": {
          "en": "Choose list or no-proxy creation",
          "zh": "选择代理列表或无代理批量创建"
        },
        "body": {
          "en": "For proxy profiles choose **One proxy per line** and paste one proxy per line, without headings. Alternatively use the no-proxy mode and specify the count; these profiles use the machine’s IP.\n\nThe planner accepts up to 50 rows in a batch. Review any truncation notice and split a longer list into smaller batches.\n\nBlank lines and comment lines are ignored. In no-proxy mode the count is clamped to 1–50.",
          "zh": "要创建带代理的配置文件，请选择**每行一个代理**并按每行一条粘贴代理（不要包含表头）。也可以选择无代理模式并指定数量，这类配置文件将使用本机 IP。\n\n单批最多支持 50 行。若看到截断提示，请将较长的列表拆分为多个小批次处理。\n\n空行和注释行会自动忽略。无代理模式下数量限制在 1–50 之间。"
        },
        "shot": "bulk-add"
      },
      {
        "title": {
          "en": "Review and check rows",
          "zh": "预览并检查每一行"
        },
        "body": {
          "en": "Read Preview: invalid or duplicate proxy rows are skipped and rows beyond 50 are truncated. You may create the valid rows without fixing every rejected row. Check all proxies tests valid rows with three workers; failed connectivity checks are warnings and do not block creation.",
          "zh": "查看预览列表：格式无效或重复的代理行会被跳过，超过 50 行的部分会被截断。你无需先修正所有被跳过行，即可直接创建有效行。“检查全部代理”会使用 3 个并发工作项测试有效行；连通性测试失败仅作警告，不会阻止创建。"
        }
      },
      {
        "title": {
          "en": "Create and sign in individually",
          "zh": "创建并逐个登录"
        },
        "body": {
          "en": "Click **Create … profiles** and review the result for each row. If only some rows succeed, inspect the failures and existing cards before trying again.\n\nOn each new card, use **Open to sign in** and complete [Google sign-in](/docs/sign-in-google). Batch creation does not open and sign in all accounts for you.\n\nCreation runs sequentially and does not open Chrome automatically. If a later row fails, earlier profiles remain; inspect the cards before retrying, because a new preview can assign new numbered names and create additional profiles.",
          "zh": "点击**创建 … 个配置文件**并查看每一行的创建结果。如果仅部分行成功，请先检查失败原因和已生成的卡片，再决定是否重试。\n\n在每个新建卡片上点击**打开登录**并完成[登录 Google](/docs/sign-in-google)。批量创建不会自动帮你打开并登录所有账号。\n\n创建过程按顺序执行且不会自动打开 Chrome。若靠后的行失败，先前已创建的配置文件会保留；重试前请先检查现有卡片，因为重新预览可能会分配新编号并额外创建重复配置文件。"
        },
        "shot": "profiles-list"
      }
    ],
    "success": {
      "en": "The successful rows have profile cards, and each still has its own sign-in to complete.",
      "zh": "所有成功创建的条目都已生成对应配置文件卡片，接下来各自完成登录即可。"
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
          "en": "Why was one proxy row excluded?",
          "zh": "为什么某一行代理被排除了？"
        },
        "a": {
          "en": "Read its preview error. The planner rejects invalid proxy syntax and duplicate proxy identities in the same list. Correct that row and review the batch again.",
          "zh": "请查看预览中该行的错误提示。解析器会过滤语法错误的代理以及同一列表中重复的代理。修正该行后重新预览即可。"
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
      "proxy-setup",
      "sign-in-google",
      "add-profile"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "chrome-off-waiting",
    "chapter": "profiles",
    "order": 5,
    "title": {
      "en": "Wait with Chrome closed",
      "zh": "关闭 Chrome 等待生成"
    },
    "summary": {
      "en": "Reduce browser memory for qualified video jobs without resubmitting accepted work.",
      "zh": "针对符合条件的视频任务降低浏览器内存占用，同时不会重复提交已接收的任务。"
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "zh": "打开桌面应用，而不是使用示例数据的网页预览。"
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "zh": "明确该配置文件应使用的 Google 账号和网络线路。"
      },
      {
        "en": "Start with one test video and keep track of its original profile and Queue entry.",
        "zh": "先从单个测试视频开始，并留意其原配置文件与队列条目。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Find the waiting choice",
          "zh": "找到等待方式选项"
        },
        "body": {
          "en": "Open **Settings → Automation → While Flow generates video**. The choices are **Keep Flow open**, **Light Chrome**, and **Close Chrome**.\n\nKeeping Flow open retains its page until download finishes. Light waiting retains a lightweight Chrome page. Chrome-off waiting can close the app-managed browser after Flow accepts a qualified job.",
          "zh": "打开**设置 → 自动化 → Flow 生成视频期间**，可选项包括**保持 Flow 打开**、**轻量 Chrome**和**关闭 Chrome**。\n\n保持 Flow 打开会一直保留页面直到下载完成；轻量 Chrome 会保留轻量化标签页；关闭 Chrome 则可在 Flow 接收符合条件的任务后关闭由应用管理的浏览器。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Test Chrome-off on a supported job",
          "zh": "在受支持的任务上测试关闭 Chrome"
        },
        "body": {
          "en": "Select **Close Chrome**, then send a small video job. Closing happens only after acceptance is recorded and a valid status read succeeds. The app keeps the profile’s own network route while waiting and downloading.\n\nNot every model, output count, or operation qualifies. Read the scope text beside the setting; unsupported combinations continue with Chrome rather than being blocked from creation.\n\nClosed waiting is only used after Flow accepts a supported job, not immediately on submission. The app does not close Chrome you are using; unsupported combinations keep the full Flow tab.",
          "zh": "选择**关闭 Chrome**，然后发送一个小视频任务。只有在记录到 Flow 已接收任务且成功读取有效状态后，应用才会关闭 Chrome。等待和下载期间，应用依然沿用该配置文件自己的网络线路。\n\n并非所有模型、输出数量或操作都满足条件。请阅读设置旁的支持范围说明；不支持的组合会继续使用 Chrome 运行，不会被阻止生成。\n\n关闭 Chrome 等待只在 Flow 接收受支持的任务后才开始，不会在提交瞬间关闭。应用也不会关闭你正在查看或操作的 Chrome；不支持的组合会保留完整的 Flow 标签页。"
        }
      },
      {
        "title": {
          "en": "Let recovery follow the original job",
          "zh": "让恢复流程跟踪同一个原任务"
        },
        "body": {
          "en": "If status reading or downloading needs browser recovery, the app reopens the original profile and project to inspect or download the **same accepted job**, not to create another one.\n\nIf Google requires sign-in or verification, complete it yourself. A needs-attention or waiting deadline is not proof that Flow generation failed.",
          "zh": "如果读取状态或下载需要浏览器介入恢复，应用会重新打开原配置文件与原项目，以检查或下载**同一个已接收任务**，不会新建另一个任务。\n\n如果 Google 要求登录或验证，请亲自完成。出现需要人工关注或等待超时提示，并不代表 Flow 生成已经失败。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Keep concurrency conservative",
          "zh": "保持稳健的并发数"
        },
        "body": {
          "en": "**Jobs at once per profile** applies only with **Close Chrome**. Its default is 1 and the setting permits up to 4. Raising it sends creation requests more densely to the same Google account; it does not increase Google entitlement.\n\nIf you switch back to keeping Flow open, detached work returns to browser tracking rather than being cancelled or recreated.",
          "zh": "**每个配置文件同时运行的任务数**仅在选择**关闭 Chrome**时生效。默认值为 1，最高可设为 4。调高该值会让同一 Google 账号更密集地提交生成请求，并不会提升 Google 账号本身的配额权限。\n\n如果你切回“保持 Flow 打开”，已脱离浏览器跟踪的任务会恢复由浏览器继续跟踪，而不会被取消或重新创建。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Check the supported scope",
          "zh": "核对支持的范围"
        },
        "body": {
          "en": "For text video, Omni 1.1 Flash, Veo 3.1 Lite and Fast support 1–4 outputs, Quality supports 1. Frames support Omni up to 2, Lite/Fast 1; ingredients support Omni/Lite/Fast 1. Editing a Flow-made clip supports Omni 1; extending supports Lite 1 and reopens Flow to export the scene. Images, upscales, uploaded-video edits and other combinations retain full browser waiting.",
          "zh": "文生视频支持 Omni 1.1 Flash、Veo 3.1 Lite 和 Fast 的 1–4 份输出，Quality 支持 1 份。首尾帧支持 Omni 最多 2 份、Lite/Fast 1 份；素材成分支持 Omni/Lite/Fast 1 份。编辑 Flow 生成的视频支持 Omni 1 份；延长支持 Lite 1 份，且会重新打开 Flow 导出完整场景。图片、高清放大、上传视频编辑及其他组合仍保留完整浏览器等待。"
        }
      },
      {
        "title": {
          "en": "Follow progress without a frame",
          "zh": "无实时画面时跟踪进度"
        },
        "body": {
          "en": "Use Queue for the accepted job’s progress; a closed browser cannot supply a live screenshot. Light or closed tracking falls back to Flow for the same accepted job when necessary, including after its 15-minute tracking limit. Jobs at once per profile permits 1–4 only in closed-wait mode; it is not permission to duplicate an accepted job.",
          "zh": "请在队列中跟踪已接收任务的进度，已关闭的浏览器无法提供实时画面。必要时（包括达到 15 分钟脱离跟踪上限后），轻量或关闭 Chrome 模式会回退到 Flow 页面继续跟踪同一个已接收任务。“每个配置文件同时运行的任务数”仅在关闭 Chrome 模式下允许设为 1–4，绝不会重复提交已接收的任务。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "A qualified accepted job can finish with Chrome closed, or recover through its original browser without duplicate submission.",
      "zh": "符合条件的已接收任务可以在关闭 Chrome 的状态下完成，或在需要时通过原浏览器恢复而不会重复提交。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why did Chrome stay open?",
          "zh": "为什么 Chrome 没有关闭？"
        },
        "a": {
          "en": "The operation may be outside the qualified scope, its status control may have failed, or you may be actively using the browser. The app keeps Chrome when closing is not safe.",
          "zh": "该任务可能不在支持范围内、状态校验未能通过，或者你正在操作该浏览器。在无法安全关闭的情况下，应用会保持 Chrome 打开。"
        }
      },
      {
        "q": {
          "en": "Does Chrome reopening mean a second charge?",
          "zh": "Chrome 重新打开是否意味着会二次扣费？"
        },
        "a": {
          "en": "Recovery is intended to read and download the accepted job, not click Create again. Inspect the original job before deciding to retry manually.",
          "zh": "恢复流程旨在读取并下载已接收的任务，不会再次点击生成。手动决定重试前，请先检查原任务状态。"
        }
      },
      {
        "q": {
          "en": "Can this bypass Google checks?",
          "zh": "这种模式可以绕过 Google 检查吗？"
        },
        "a": {
          "en": "No. Login, MFA, CAPTCHA, and account restrictions still require normal handling.",
          "zh": "不能。登录、MFA、CAPTCHA 以及账号限制仍需按正常方式处理。"
        }
      }
    ],
    "related": [
      "jobs-per-profile",
      "queue-overview",
      "retry-cancel",
      "settings-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:auto"
  },
  {
    "slug": "profile-status",
    "chapter": "profiles",
    "order": 6,
    "title": {
      "en": "Read profile status",
      "zh": "读懂配置文件状态"
    },
    "summary": {
      "en": "Distinguish browser state, account readiness, network health, and job progress.",
      "zh": "区分浏览器状态、账号就绪状态、网络状况与任务进度。"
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
          "en": "Identify the right card",
          "zh": "确认目标配置文件卡片"
        },
        "body": {
          "en": "Locate the profile by its name and avatar. Check its network information before acting. Do not diagnose a stalled job from a different account’s Chrome window.\n\nThe app keeps each profile’s Chrome data separate.\n\nSession states distinguish likely signed in, needs Google sign-in and unknown. Chrome states distinguish plain open, controlled open, starting, stopping, error and stopped; an ordinary controlled-running card can omit the Chrome chip. Error or proxy-error summaries take priority over ready/running summaries.",
          "zh": "通过名称和头像定位对应配置文件，操作前先核对其网络信息，切勿在另一个账号的 Chrome 窗口里排查停滞的任务。\n\n应用会为每个配置文件独立维护 Chrome 数据。\n\n会话状态区分为“可能已登录”、“需要登录 Google”和“未知”。Chrome 状态区分为普通打开、受控打开、启动中、停止中、异常和已停止；正常运行的受控卡片可能会省略 Chrome 标签。报错或代理异常摘要的显示优先级高于就绪/运行中摘要。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Separate browser state from sign-in",
          "zh": "区分浏览器运行与账号登录"
        },
        "body": {
          "en": "An open Chrome process does not by itself prove that Google sign-in or Flow access is ready. If plain sign-in is in progress, finish it and click **Done**.\n\nUse [Google sign-in](/docs/sign-in-google) if Google asks for login or verification.",
          "zh": "Chrome 正在运行本身并不代表 Google 已登录或 Flow 可用。如果正在进行普通 Chrome 登录，请在完成后点击**完成**。\n\n若 Google 要求重新登录或验证，请参阅[登录 Google](/docs/sign-in-google)。"
        },
        "shot": "profile-menu"
      },
      {
        "title": {
          "en": "Check network and credit separately",
          "zh": "分别检查网络与积分"
        },
        "body": {
          "en": "A successful proxy check measures that route, not the account’s eligibility. Read errors where they occur and review [credit and cost](/docs/credits-and-cost) before assuming a displayed balance permits the next job.\n\nLocal credit caps can stop submission even when Google has credits available.",
          "zh": "代理检查通过只说明线路畅通，不代表账号具备 Flow 使用资格。请结合报错位置阅读提示，并参阅[积分与预估](/docs/credits-and-cost)，不要仅凭显示的余额就默认下一项任务一定能发出。\n\n即使 Google 账号仍有剩余积分，本地积分上限也可能会拦截提交。"
        },
        "shot": "profile-identity"
      },
      {
        "title": {
          "en": "Inspect the job itself",
          "zh": "查看任务本身的状态"
        },
        "body": {
          "en": "Open [Queue](/docs/queue-overview) for the job’s progress and message. With Chrome-off waiting, a closed browser can be normal while Flow continues working.\n\nUse [Screens](/docs/screens-wall) or [Live viewer](/docs/live-viewer) when a controlled browser is available; do not recreate a job simply because no browser image is visible.",
          "zh": "打开[队列](/docs/queue-overview)查看任务进度与状态提示。在关闭 Chrome 等待模式下，Flow 继续工作时浏览器处于关闭状态属于正常现象。\n\n当受控浏览器可用时，可通过[浏览器墙](/docs/screens-wall)或[实时查看器](/docs/live-viewer)观察画面；切勿仅因看不到浏览器画面就重新提交任务。"
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Find and repair the right card",
          "zh": "查找并修复对应卡片"
        },
        "body": {
          "en": "Use the profile filters and search by name or note. The need-sign-in filter includes unknown sessions; reset the search if the card disappears. A failed card offers Fix proxy only for proxy errors, otherwise Edit profile; a saved proxy check may be older than the current route.",
          "zh": "使用配置文件筛选器，并可按名称或备注搜索。“需要登录”筛选包含会话状态未知的卡片；如果找不到卡片，请清空搜索框。出错卡片仅在代理报错时提供“修复代理”，其余情况提供“编辑配置文件”；历史保存的代理检测结果可能已落后于当前网络状况。"
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Close before deleting",
          "zh": "删除前先关闭浏览器"
        },
        "body": {
          "en": "Finish jobs, close Chrome and wait until it has stopped before deleting from the profile menu. Confirm the named profile only if you intend to remove its Chrome data and metadata; there is no undo. If folder removal fails, wait a few seconds for background Chrome to exit and try again.",
          "zh": "等待任务完成、关闭 Chrome 并确认完全停止后，再从配置文件菜单执行删除。仅在确定要删除其 Chrome 数据与元数据时才确认对应名称；该操作不可撤销。如果目录删除失败，请等待几秒让后台 Chrome 进程完全退出后再试。"
        },
        "shot": "profile-menu"
      }
    ],
    "success": {
      "en": "You can identify whether the next action belongs to Chrome, Google sign-in, the proxy, or a particular job.",
      "zh": "你能够准确判断下一步应该处理 Chrome、Google 登录、代理线路，还是具体某项任务。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "The browser is closed but the job is running. Is that wrong?",
          "zh": "浏览器已关闭但任务仍在运行，这正常吗？"
        },
        "a": {
          "en": "Not necessarily. With Chrome-off waiting, accepted qualified jobs are tracked without Chrome. Check the job’s message and selected waiting mode.",
          "zh": "很可能是正常的。在关闭 Chrome 等待模式下，符合条件的已接收任务会在不开启 Chrome 的情况下继续跟踪。请查看任务提示信息和当前选择的等待方式。"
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
      "sign-in-google",
      "chrome-off-waiting",
      "queue-overview",
      "credits-and-cost"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  }
];
