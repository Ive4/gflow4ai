import type { GuideArticle } from "../types";

export const SCREENS: GuideArticle[] = [
  {
    "slug": "screens-wall",
    "chapter": "screens",
    "order": 1,
    "title": {
      "en": "Monitor the screens wall",
      "zh": "监控浏览器画面墙"
    },
    "summary": {
      "en": "Monitor the screens wall. Follow the controls and check the result before continuing.",
      "zh": "监控浏览器画面墙。按步骤操作控件，并在继续前确认结果。"
    },
    "before": [
      {
        "en": "Have at least one profile configured in Flow Studio.",
        "zh": "已在 Flow Studio 中配置至少一个配置文件。"
      },
      {
        "en": "Know which profile you intend to inspect; avoid manual changes while automation is using its composer.",
        "zh": "明确要检查哪个配置文件；自动化正在使用其编辑区时，请避免手动修改。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the profile wall",
          "zh": "打开配置文件画面墙"
        },
        "body": {
          "en": "Open **Browsers**. Open Chrome for the profiles you want to watch; running Chrome sessions appear together here.\n\nRead the header for the number of open/resting sessions and the screenshot refresh interval, or the notice that image updates are disabled in Settings.\n\nThe wall includes starting browsers and plain sign-in Chrome, but plain Chrome has no controllable image. If no Chrome is open, use the profile-name start buttons; closed profiles are not live tiles.",
          "zh": "打开**浏览器**页面。为需要查看的配置文件启动 Chrome；正在运行的 Chrome 会话会集中显示在这里。\n\n查看顶部栏了解已打开/休眠的会话数量及画面刷新间隔，或确认设置中是否已关闭画面更新。\n\n画面墙包含正在启动的浏览器和用于登录的普通 Chrome，但普通 Chrome 不提供可交互画面。若尚未打开任何 Chrome，可点击配置文件名称按钮来启动；已关闭的配置文件不会显示为实时画面卡片。"
        },
        "shot": "browsers-wall"
      },
      {
        "title": {
          "en": "Adjust the overview",
          "zh": "调整总览视图"
        },
        "body": {
          "en": "Use **Tile size** → **Small**, **Medium** or **Large** to change tile size. Choose **Arrange windows** when available to arrange actual open Chrome windows into a desktop grid.\n\nClick a profile screen to open the large viewer and inspect its tabs.\n\nOnly controlled Chrome tiles open the interactive viewer. Tiling brings real controlled Chrome windows onto the desktop; it does not merely rearrange the wall tiles.",
          "zh": "使用**画面尺寸** → **小**、**中**或**大**来调整画面卡片大小。按钮可用时，点击**排列窗口**可将实际打开的 Chrome 窗口在桌面上排列为网格。\n\n点击某个配置文件的画面即可打开大图查看器并查看其标签页。\n\n只有受控 Chrome 画面卡片才能打开交互式查看器。排列窗口会将真实的受控 Chrome 窗口调出到桌面，而不仅仅是重排画面墙中的卡片。"
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Distinguish resting from failure",
          "zh": "区分休眠状态与故障"
        },
        "body": {
          "en": "A profile can have Chrome off while Flow continues generating and the app checks results over the network. This is not automatically a stopped job.\n\nOpening Chrome to inspect that profile returns the job to browser-based monitoring. Use **Queue** for the authoritative job stage.",
          "zh": "当 Flow 仍在后台生成且应用通过网络轮询结果时，配置文件的 Chrome 可能处于关闭状态。这并不代表任务已经停止或失败。\n\n打开 Chrome 查看该配置文件会将任务切换回浏览器监控模式。请以**队列**中显示的任务阶段为准。"
        }
      },
      {
        "title": {
          "en": "Restore image refresh if needed",
          "zh": "需要时重新开启画面刷新"
        },
        "body": {
          "en": "In Settings → General, choose a 2-, 5- or 10-second live-image interval instead of Off. Off disables automatic thumbnails, not the app’s network connection or queue. For a resting profile, Open to view starts Chrome rather than showing an old live frame.",
          "zh": "在**设置 → 常规**中，将实时画面间隔设为 2 秒、5 秒或 10 秒，而不是**关闭**。关闭仅停用自动缩略图刷新，不会断开应用的网络连接或队列。对于处于休眠状态的配置文件，点击**打开查看**会重新启动 Chrome，而不会展示旧的实时画面。"
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "You can identify active, resting and closed profiles and open the intended viewer.",
      "zh": "你能清楚区分活跃中、休眠中和已关闭的配置文件，并打开目标查看器。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is there no live screen?",
          "zh": "为什么没有显示实时画面？"
        },
        "a": {
          "en": "Check whether Chrome is open or resting and whether image refresh is enabled in Settings. A closed Chrome has no live page to show.",
          "zh": "检查 Chrome 是否处于打开或休眠状态，并确认设置中已启用画面刷新。已关闭的 Chrome 没有可显示的实时页面。"
        }
      },
      {
        "q": {
          "en": "Does opening a resting profile cancel generation?",
          "zh": "打开休眠中的配置文件会取消生成吗？"
        },
        "a": {
          "en": "It changes monitoring back to Chrome; it is not a cancellation action. Check the queue before making manual edits.",
          "zh": "这只是将监控方式切换回 Chrome，并非取消操作。进行任何手动修改前，请先查看队列状态。"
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
      "live-viewer",
      "chrome-off-waiting",
      "queue-overview"
    ],
    "appScreen": "screens",
    "updated": "2026-11-05"
  },
  {
    "slug": "live-viewer",
    "chapter": "screens",
    "order": 2,
    "title": {
      "en": "Use the live Chrome viewer",
      "zh": "使用 Chrome 实时查看器"
    },
    "summary": {
      "en": "Use the live Chrome viewer. Follow the controls and check the result before continuing.",
      "zh": "使用 Chrome 实时查看器。按步骤操作控件，并在继续前确认结果。"
    },
    "before": [
      {
        "en": "Have at least one profile configured in Flow Studio.",
        "zh": "已在 Flow Studio 中配置至少一个配置文件。"
      },
      {
        "en": "Know which profile you intend to inspect; avoid manual changes while automation is using its composer.",
        "zh": "明确要检查哪个配置文件；自动化正在使用其编辑区时，请避免手动修改。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the correct profile",
          "zh": "打开正确的配置文件"
        },
        "body": {
          "en": "Click a screen in **Browsers** to open its viewer. Confirm the profile name before typing or signing in. Use **Previous profile (←)** and **Next profile (→)** to move between profiles when available.",
          "zh": "在**浏览器**中点击某个画面以打开查看器。输入内容或登录前，请先核对配置文件名称。按钮可用时，可使用**上一个配置文件 (←)** 和**下一个配置文件 (→)** 在配置文件间切换。"
        },
        "shot": "browsers-wall"
      },
      {
        "title": {
          "en": "Interact without disrupting work",
          "zh": "在不中断任务的情况下进行交互"
        },
        "body": {
          "en": "When controlled Chrome supports input and no job is active on that profile, click the frame to focus it, then click, drag, scroll or type. Click outside the frame when you want keyboard input to stop going to Chrome. During an active job the frame is read-only, not just during submission.\n\nUse the real Chrome window for native dialogs or context menus. Avoid changing tabs or closing them while automation is working, even though those tab controls remain available.",
          "zh": "当受控 Chrome 支持输入且该配置文件当前没有运行中的任务时，点击画面使其获得焦点，随后即可点击、拖拽、滚动或输入文字。若希望键盘输入不再发送到 Chrome，请点击画面外部。任务运行期间整个画面均为只读状态，而不仅限于提交阶段。\n\n如需使用浏览器原生对话框或右键菜单，请切回真实的 Chrome 窗口。自动化运行期间，即使标签页控制按钮仍可点击，也请不要切换或关闭标签页。"
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Close the viewer, not the session",
          "zh": "关闭查看器，而不是关闭会话"
        },
        "body": {
          "en": "Choose **Close (Esc)** to dismiss the viewer. **Close Chrome** is a different action that stops the profile browser, so do not use it merely to leave the enlarged view.\n\nFor sign-in in ordinary Chrome, follow the sign-in completion flow so the app can reopen controlled Chrome with the saved session.\n\nEscape or clicking the backdrop closes only the viewer. Left/right arrow navigation changes profiles except when an INPUT field is focused; avoid those keys when you do not mean to switch. Plain Chrome must be brought to the desktop for sign-in; it has no controllable preview.",
          "zh": "点击**关闭 (Esc)** 退出查看器。**关闭 Chrome** 是另一项会停止配置文件浏览器的操作，如果只是想退出放大视图，请勿点击它。\n\n如果是在普通 Chrome 中登录，请按完成登录流程操作，以便应用使用已保存的会话重新打开受控 Chrome。\n\n按 Esc 键或点击背景遮罩只会关闭查看器。除非焦点位于输入框（INPUT）内，否则左右方向键会切换配置文件；不想切换时请避免误按。普通 Chrome 没有可控预览画面，必须调出到桌面窗口完成登录。"
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Open an address in a new tab",
          "zh": "在新标签页中打开网址"
        },
        "body": {
          "en": "Under the tab list, enter an address and press Enter or use Open new tab. An address without a scheme gets `https://` automatically. Check the profile name before navigation, and leave the working Flow tab intact.",
          "zh": "在标签页列表下方输入网址，按 Enter 键或点击**打开新标签页**。未包含协议前缀的地址会自动补全 `https://`。访问前请确认配置文件名称，并保持正在工作的 Flow 标签页完好无损。"
        }
      }
    ],
    "success": {
      "en": "You can inspect the right Chrome session and leave the viewer without unintentionally closing the browser.",
      "zh": "你能准确检查目标 Chrome 会话，并在不误关浏览器的前提下退出查看器。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can I not use a native Chrome menu in the frame?",
          "zh": "为什么画面内无法使用 Chrome 原生菜单？"
        },
        "a": {
          "en": "Bring the real Chrome window onto the desktop for its native menus/dialogs, then return it to the app.",
          "zh": "将真实的 Chrome 窗口调出到桌面使用其原生菜单或对话框，完成后再将其收回到应用内。"
        }
      },
      {
        "q": {
          "en": "Did Esc close Chrome?",
          "zh": "按 Esc 键会关闭 Chrome 吗？"
        },
        "a": {
          "en": "The viewer close action dismisses the view. The separate **Close Chrome** control stops the browser.",
          "zh": "不会。关闭查看器操作只会收起预览界面，只有单独的**关闭 Chrome** 按钮才会停止浏览器。"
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
      "screens-wall",
      "sign-in-google",
      "chrome-off-waiting"
    ],
    "appScreen": "screens",
    "updated": "2026-11-05"
  }
];
