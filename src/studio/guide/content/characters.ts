import type { GuideArticle } from "../types";

export const CHARACTERS: GuideArticle[] = [
  {
    "slug": "create-character",
    "title": {
      "en": "Create and use a character",
      "zh": "创建并使用角色"
    },
    "summary": {
      "en": "Save a local character with a required portrait, then select it with @ in Studio.",
      "zh": "在本地保存带必填肖像的角色，然后在工作室中用 @ 选用该角色。"
    },
    "before": [
      {
        "en": "Prepare a portrait image you have permission to use, no larger than 20 MiB.",
        "zh": "准备一张你有权使用的肖像图，大小不超过 20 MiB。"
      },
      {
        "en": "Choose a distinct name and decide whether you need a saved voice.",
        "zh": "起一个不重复的名称，并决定是否需要保存音色。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the character form",
          "zh": "打开角色表单"
        },
        "body": {
          "en": "Open **Characters & voices** and choose **New character**, or the first-character button on an empty screen. Characters are stored on this PC; saving one does not immediately create a Flow copy.",
          "zh": "打开**角色与音色**，点击**新建角色**，或在空白页面点击创建首个角色按钮。角色保存在本机上，保存时不会立即在 Flow 中创建副本。"
        },
        "shot": "characters-list"
      },
      {
        "title": {
          "en": "Enter identity and images",
          "zh": "填写角色信息并添加图片"
        },
        "body": {
          "en": "Enter **Name** (up to 40 characters) and **Personality / description** (up to 500). Add the required **Portrait**; **Full body (optional)** can be left empty. Duplicate names are rejected after name normalization.",
          "zh": "填写**名称**（最多 40 个字符）和**性格 / 描述**（最多 500 个字符）。添加必填的**肖像**；**全身照（可选）**可以留空。名称规范化后若与已有角色重复，会被拒绝保存。"
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Choose a voice mode",
          "zh": "选择音色模式"
        },
        "body": {
          "en": "Leave Flow to choose, select a preset, or configure a custom voice. Custom voice needs a base voice and sample line; see [Voices](/docs/voices) before saving if you want repeatable settings.",
          "zh": "你可以让 Flow 自动选择、选用预设音色，或配置自定义音色。自定义音色需要基础音色和示例台词；如果希望配置可复用的音色，保存前请先阅读[音色设置](/docs/voices)。"
        },
        "shot": "character-voices"
      },
      {
        "title": {
          "en": "Create and protect your changes",
          "zh": "创建并妥善保存更改"
        },
        "body": {
          "en": "Choose **Create character** for a new record; **Save** is for an existing character. Correct any inline validation errors and wait for the created/saved notification. Closing with unsaved edits asks **Discard changes?**; keep editing unless you intend to lose them.",
          "zh": "新建记录请点击**创建角色**；修改已有角色请点击**保存**。修正表单内的校验提示并等待创建/保存成功通知。存在未保存修改时关闭会提示**放弃更改？**，除非确定放弃，否则请继续编辑。"
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Select the saved character in Studio",
          "zh": "在工作室选用已保存的角色"
        },
        "body": {
          "en": "Type `@` in the prompt and select the character from the list. The chip is the reference; an ordinary typed name is not. The app builds or updates its Flow copy on the receiving profile during asset preparation, or you can sync ahead of time.",
          "zh": "在提示词中输入 `@` 并从列表中选择角色。只有生成的角色标签才构成引用，普通输入的名称不算。应用会在素材准备阶段于承接任务的配置文件中创建或更新对应的 Flow 副本，你也可以提前同步。"
        },
        "shot": "composer-character"
      }
    ],
    "success": {
      "en": "The character appears in the local list and as a selected chip in your Studio draft.",
      "zh": "该角色会出现在本地列表中，并在工作室草稿里显示为已选中的角色标签。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I save without a portrait?",
          "zh": "为什么没有肖像图就无法保存？"
        },
        "a": {
          "en": "A portrait is required; full-body art is optional. Choose a valid image within the 20 MiB limit, then create again.",
          "zh": "肖像图是必填项，全身照为可选项。请选择一张不超过 20 MiB 的有效图片后再创建。"
        }
      },
      {
        "q": {
          "en": "Why is my name rejected?",
          "zh": "为什么角色名称被拒绝？"
        },
        "a": {
          "en": "Use a nonempty name of at most 40 characters that does not duplicate another local character. Change the name rather than creating an ambiguous duplicate.",
          "zh": "请使用非空且不超过 40 个字符的名称，并避免与本地其他角色重名。建议更换名称，不要创建容易混淆的重名角色。"
        }
      },
      {
        "q": {
          "en": "Does local deletion remove Flow copies?",
          "zh": "在本地删除角色会一并删除 Flow 中的副本吗？"
        },
        "a": {
          "en": "No. The local delete confirmation removes the local character, not the character or voice copies already in Flow.",
          "zh": "不会。本地删除确认只会移除本机保存的角色，不会删除 Flow 中已有的角色或音色副本。"
        }
      }
    ],
    "related": [
      "voices",
      "sync-characters",
      "reference-media"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 1
  },
  {
    "slug": "voices",
    "title": {
      "en": "Choose a character voice",
      "zh": "选择角色音色"
    },
    "summary": {
      "en": "Compare preset voices or save a custom voice configuration for a character.",
      "zh": "对比预设音色，或为角色保存自定义音色配置。"
    },
    "before": [
      {
        "en": "Open a new or existing character drawer.",
        "zh": "打开新建或已有角色的编辑抽屉。"
      },
      {
        "en": "Use speakers or headphones to hear voice previews.",
        "zh": "准备好扬声器或耳机，以便试听音色预览。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the voice controls",
          "zh": "打开音色设置项"
        },
        "body": {
          "en": "Scroll to **Voice** in the character drawer. Choose **Let Flow choose**, **Preset** or **Custom** under **Voice type**; these are alternative modes, not additive layers.",
          "zh": "在角色抽屉中滚动到**音色**区域。在**音色类型**下选择**由 Flow 选择**、**预设**或**自定义**；这三种模式互相排斥，不会叠加生效。"
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Find and preview a preset",
          "zh": "查找并试听预设音色"
        },
        "body": {
          "en": "Use the voice search and gender filter to narrow the list. Select a voice and use its preview control; stop playback before comparing another voice. Preview audio is a sample, not a promise about every generated line.",
          "zh": "使用音色搜索框和性别筛选缩小列表范围。选中某个音色后点击试听按钮；对比另一个音色前请先停止当前播放。试听音频只是示例，并不保证生成的每一句语音都完全一致。"
        },
        "shot": "character-voices"
      },
      {
        "title": {
          "en": "Configure a custom voice",
          "zh": "配置自定义音色"
        },
        "body": {
          "en": "In custom mode select a base voice, add optional **Voice description** (up to 200 characters) and required **Sample line** (up to 120). The base-voice preview plays the original sample, not a newly synthesized custom preview.",
          "zh": "在自定义模式下选择基础音色，填写可选的**音色描述**（最多 200 个字符）和必填的**示例台词**（最多 120 个字符）。基础音色的试听按钮播放的是原始示例音频，而非新合成的自定义试听语音。"
        }
      },
      {
        "title": {
          "en": "Save and update receiving profiles",
          "zh": "保存并更新接收配置文件"
        },
        "body": {
          "en": "Create the new character or save the existing one. Changing the voice makes existing profile copies need an update; sync them or let the next generation prepare them automatically.",
          "zh": "点击创建新角色或保存已有角色。修改音色后，各配置文件中已有的副本会标记为需要更新；你可以手动同步，也可以等待下次生成时自动准备更新。"
        },
        "shot": "character-status"
      }
    ],
    "success": {
      "en": "The character card shows the selected voice and its profile copies can be updated.",
      "zh": "角色卡片会显示已选音色，且其对应的配置文件副本可按需更新。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does custom mode fail validation?",
          "zh": "为什么自定义音色校验不通过？"
        },
        "a": {
          "en": "Select a base voice and enter a sample line within 120 characters. Keep the optional description within 200 characters.",
          "zh": "请先选择基础音色，并输入不超过 120 个字符的示例台词。可选的音色描述需控制在 200 个字符以内。"
        }
      },
      {
        "q": {
          "en": "Why can’t I hear a preview?",
          "zh": "为什么听不到音色试听？"
        },
        "a": {
          "en": "Check system audio and the preview error, then try another sample. A preview failure is not a reason to create a paid video just to test playback.",
          "zh": "请检查系统音量和试听错误提示，然后换一个示例再试。试听失败时，不要为了测试播放而去生成消耗积分的视频。"
        }
      },
      {
        "q": {
          "en": "Is this voice cloning?",
          "zh": "这是声音克隆吗？"
        },
        "a": {
          "en": "The form uses a Flow base voice, description and sample text. It does not provide an audio-recording upload for cloning a person’s voice.",
          "zh": "不是。该表单使用的是 Flow 基础音色、音色描述和示例文本，不提供上传录音来克隆真人声音的功能。"
        }
      }
    ],
    "related": [
      "create-character",
      "sync-characters",
      "reference-media"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 2
  },
  {
    "slug": "sync-characters",
    "title": {
      "en": "Sync characters to profiles",
      "zh": "将角色同步到配置文件"
    },
    "summary": {
      "en": "Prepare separate Flow copies of a saved character on eligible profiles without a paid generation.",
      "zh": "无需发起付费生成，即可在符合条件的配置文件上预先准备好已保存角色的独立 Flow 副本。"
    },
    "before": [
      {
        "en": "Save the character on this PC first.",
        "zh": "先在本机保存好角色。"
      },
      {
        "en": "Sign in and resolve holds on the profiles that should receive it.",
        "zh": "确保待接收角色的配置文件已完成登录，并解除所有暂停或冻结状态。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Inspect profile status",
          "zh": "查看各配置文件状态"
        },
        "body": {
          "en": "Open the saved character and inspect **Status by profile**. States distinguish **Not created**, **Ready**, **Needs update** and **Creation failed**; a matching name in Flow alone does not establish an app-owned copy.",
          "zh": "打开已保存的角色并查看**各配置文件状态**。状态区分为**未创建**、**已就绪**、**需要更新**和**创建失败**；仅在 Flow 中存在同名角色并不代表它是应用管理的副本。"
        },
        "shot": "character-status"
      },
      {
        "title": {
          "en": "Open profile synchronization",
          "zh": "打开配置文件同步弹窗"
        },
        "body": {
          "en": "Choose **Sync to profiles** in the existing character drawer, or the sync action in its card menu. The local character is the source; each receiving profile gets its own Flow character and voice copy.",
          "zh": "在已有角色抽屉中点击**同步到配置文件**，或在角色卡片菜单中选择同步操作。本地角色是数据源，每个接收配置文件都会获得各自独立的 Flow 角色与音色副本。"
        },
        "shot": "characters-list"
      },
      {
        "title": {
          "en": "Select eligible profiles",
          "zh": "选择符合条件的配置文件"
        },
        "body": {
          "en": "Only ready profiles can be selected in the dialog. Eligible profiles whose copy is not ready are selected by default; review the checkboxes and submit the button with the selected profile count.",
          "zh": "弹窗中仅可勾选已就绪的配置文件。副本尚未就绪的可用配置文件会默认勾选；核对勾选项后，点击带有已选数量提示的提交按钮。"
        },
        "shot": "character-sync"
      },
      {
        "title": {
          "en": "Follow the free sync jobs",
          "zh": "跟踪免费同步任务"
        },
        "body": {
          "en": "Each selected profile receives one 0-credit sync job in Queue. If Flow presents a positive price the app stops; synchronization produces no image/video entry in Library. After local edits, sync again or let asset preparation update on next use.",
          "zh": "每个选中的配置文件会在队列中获得一个 0 积分同步任务。如果 Flow 显示需要消耗积分，应用会自动停止；同步不会在素材库中产生图片或视频记录。本地修改角色后，你可以再次同步，或留待下次使用时在素材准备阶段自动更新。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "The selected profiles show the character as ready and sync jobs finish without media outputs.",
      "zh": "所选配置文件中该角色显示为已就绪，且同步任务完成后不会生成媒体输出。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I select a profile?",
          "zh": "为什么某个配置文件无法勾选？"
        },
        "a": {
          "en": "Resolve sign-in, readiness or pause/hold problems first. Sync is free; adding credit does not fix a session or profile hold.",
          "zh": "请先解决该配置文件的登录、就绪状态或暂停/冻结问题。同步本身免费，充值积分无法解决会话失效或配置文件冻结问题。"
        }
      },
      {
        "q": {
          "en": "Why did a ready copy become stale?",
          "zh": "为什么原本就绪的副本变成了需要更新？"
        },
        "a": {
          "en": "Changing local character fields or voice changes its source. Update each receiving profile; the app does not delete the old Flow copy.",
          "zh": "修改本地角色信息或音色会变更源数据。请重新同步更新各个接收配置文件；应用不会删除 Flow 中的旧副本。"
        }
      },
      {
        "q": {
          "en": "Do I have to sync manually every time?",
          "zh": "每次都必须手动同步吗？"
        },
        "a": {
          "en": "No. Selecting the character with @ lets the generation’s asset preparation build or update it on the receiving profile. Manual sync prepares it ahead of time.",
          "zh": "不需要。使用 @ 选择角色后，生成任务的素材准备阶段会自动在接收配置文件上创建或更新角色。手动同步只是为了提前准备好。"
        }
      }
    ],
    "related": [
      "create-character",
      "voices",
      "queue-overview"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 3
  }
];
