import type { GuideArticle } from "../types";

export const LIBRARY: GuideArticle[] = [
  {
    "slug": "library-browse",
    "title": {
      "en": "Browse and manage the library",
      "zh": "浏览与管理素材库"
    },
    "summary": {
      "en": "Find saved results, inspect them and delete selected local files deliberately.",
      "zh": "查找已保存的成品、查看详情，并谨慎删除选中的本地文件。"
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "zh": "已通过应用生成并完成至少一张图片或一段视频。"
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "zh": "保持源配置文件可用，以便执行 Flow 相关操作和下载恢复。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Filter and search results",
          "zh": "筛选并搜索成品"
        },
        "body": {
          "en": "Open **Library** and choose **All**, **Video**, **Image** or **Favorites**. Search with **Search by prompt…**; search matches prompt text, not filenames or every field. Only completed jobs contribute results, newest finished jobs first. Matching ignores letter case; an unaccented query matches accented text, while an accented query keeps its accents.",
          "zh": "打开**素材库**，选择**全部**、**视频**、**图片**或**收藏**。使用**按提示词搜索…**进行搜索；该搜索匹配提示词内容，而不是文件名或全部字段。仅已完成任务的成品会出现在列表中，按完成时间倒序排列。匹配不区分大小写；不带重音符号的拉丁词可匹配带重音的文本，而带重音符号的关键词会保留重音精确匹配。"
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Load older tracked results",
          "zh": "加载更早的记录成品"
        },
        "body": {
          "en": "If needed, choose **Load more older results from your computer** when offered. The initial snapshot contains up to 400 jobs; each request adds 200, up to 5,000 jobs. This is a local job index, not a browser of all disk files or pre-existing Flow projects.",
          "zh": "如有需要，在出现提示时点击**从电脑加载更多较早的成品**。初始快照最多包含 400 项任务；每次追加加载 200 项，最高支持 5,000 项任务。这里展示的是本地任务索引，并非全盘文件浏览器或 Flow 既有项目的总览。"
        }
      },
      {
        "title": {
          "en": "Inspect and favorite an item",
          "zh": "查看并收藏条目"
        },
        "body": {
          "en": "Click a thumbnail to open its viewer and play a video. Review the profile, file, dimensions and credit information; choose **Favorites** to find it through the favorites filter later. Use the previous/next controls or arrow keys, and Esc to close; arrows do not navigate while an input, text area or video has focus.",
          "zh": "点击缩略图打开查看器并播放视频。可查看所属配置文件、文件、分辨率尺寸和积分信息；标记**收藏**后可随时通过收藏筛选找到它。使用上一项/下一项按钮或方向键切换，按 Esc 关闭；当输入框、文本域或视频处于聚焦状态时，方向键不会触发切换。"
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Select visible items",
          "zh": "选择当前可见条目"
        },
        "body": {
          "en": "Close the viewer and choose **Select multiple**, then click the intended thumbnails or use the select-all button with its visible count. Changing the filter or search clears your selection. Review the selected count again before any bulk action.",
          "zh": "关闭查看器后点击**多选**，逐个点选缩略图，或使用显示可见数量的全选按钮。更改筛选条件或搜索词会清空当前选择。执行任何批量操作前，请再次确认已选数量。"
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Delete local files deliberately",
          "zh": "谨慎删除本地文件"
        },
        "body": {
          "en": "Choose **Delete from computer** and read the confirmation before approving. This deletes the selected local files and removes their Library entries, not the copies in Flow. Use **Done** to leave selection mode without deleting; use **Open folder** when available to inspect the results folder instead.",
          "zh": "点击**从电脑删除**并在确认前仔细阅读提示。该操作会删除所选本地文件并移除素材库中的条目，不会删除 Flow 中的副本。点击**完成**可在不删除的情况下退出多选模式；若只是想查看保存位置，可用**打开文件夹**检查成品目录。"
        }
      }
    ],
    "success": {
      "en": "You can find and inspect the intended result, with only explicitly confirmed local files deleted.",
      "zh": "你能够快速找到并查看目标成品，且只有经过明确确认的本地文件才会被删除。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the library empty?",
          "zh": "为什么素材库是空的？"
        },
        "a": {
          "en": "Clear search and filters, check that jobs finished, and load older results when offered. Clearing jobs in Queue also removes their indexed Library results, but leaves files on disk.",
          "zh": "请先清空搜索词与筛选条件、确认任务已完成，并在有按钮提示时加载更早的成品。在队列中清理任务也会移除对应的素材库索引条目，但磁盘上的文件仍会保留。"
        }
      },
      {
        "q": {
          "en": "Why did my selection disappear?",
          "zh": "为什么我选中的条目消失了？"
        },
        "a": {
          "en": "Changing search or filter clears selection so hidden items are not carried into a bulk action. Select the visible items again.",
          "zh": "更改搜索或筛选条件会自动清空选择，防止把被隐藏的条目误带入批量操作。请重新选择当前可见条目。"
        }
      },
      {
        "q": {
          "en": "Why does a demo video show a still image?",
          "zh": "为什么示例视频只显示静态图片？"
        },
        "a": {
          "en": "The preview can use a poster instead of a sample video and labels that limitation. Inspect a real saved video for playback verification.",
          "zh": "网页预览可能会用封面图代替示例视频，并标注这一限制。要验证视频播放效果，请查看实际保存到本地的视频。"
        }
      }
    ],
    "related": [
      "download-results",
      "open-in-flow",
      "upscale"
    ],
    "appScreen": "library",
    "updated": "2026-11-05",
    "chapter": "library",
    "order": 1
  },
  {
    "slug": "download-results",
    "title": {
      "en": "Download and recover results",
      "zh": "下载与恢复成品"
    },
    "summary": {
      "en": "Recover existing Flow outputs without accidentally requesting a new generation.",
      "zh": "恢复 Flow 中已生成的成品，避免误操作发起新的生成任务。"
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "zh": "已通过应用生成并完成至少一张图片或一段视频。"
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "zh": "保持源配置文件可用，以便执行 Flow 相关操作和下载恢复。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check generation and download stages",
          "zh": "核对生成与下载阶段"
        },
        "body": {
          "en": "Check Queue before submitting anything again. Flow generation is followed by local download; an accepted result can exist in Flow even if saving failed. Use the existing job’s recovery action rather than sending the prompt again.",
          "zh": "在重新提交任何任务前，请先查看队列。Flow 生成完成后才会执行本地下载；即使保存失败，已被接收的成品仍可能留在 Flow 中。请优先使用原任务的恢复操作，而不要重发提示词。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Locate files on disk",
          "zh": "在磁盘上定位文件"
        },
        "body": {
          "en": "In Library, use **Open folder** when available, or open an item and use its reveal-in-folder action. The default folder is `Documents\\Flow Studio`, unless changed in settings, with a `YYYY-MM-DD` creation-day subfolder. Filenames contain a timestamp, prompt slug, eight-character job ID and one-based output index; variants can add `-1080p`, `-720p`, `-ext` or `-edit`.",
          "zh": "在素材库中点击**打开文件夹**（若可用），或打开某条成品并使用“在文件夹中显示”操作。除非在设置中修改过，默认保存目录为 `Documents\\Flow Studio`，下方按创建日期建有 `YYYY-MM-DD` 子文件夹。文件名包含时间戳、提示词简写、8 位任务 ID 和从 1 开始的输出序号；派生版本会追加 `-1080p`、`-720p`、`-ext` 或 `-edit` 后缀。"
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Recover the existing output",
          "zh": "恢复已有成品"
        },
        "body": {
          "en": "For an accepted job with unsaved results, choose **Download results again** in Queue. For a missing local file, open its Library entry and choose **Download again from Flow** when offered. These recover existing outputs without a new generation or additional generation credits; **Generate again…** instead creates new work and requires confirmation.",
          "zh": "如果任务已被接收但尚有成品未保存，请在队列中选择**重新下载成品**。如果本地文件丢失，可在素材库中打开该条目并在可用时选择**从 Flow 重新下载**。这些操作只会恢复既有成品，不会触发新生成或额外消耗生成积分；而**重新生成…**会创建新任务，并要求你二次确认。"
        }
      },
      {
        "title": {
          "en": "Restore source authorization and verify",
          "zh": "恢复源账号授权并验证"
        },
        "body": {
          "en": "Keep the original profile signed in with a working network route. If a signed download link returns 401/403, the app can fall back to downloading through that profile’s Chrome; fix its session or connection if recovery still fails. Wait for saving to finish, then reopen and play or inspect the local result.",
          "zh": "保持原配置文件处于已登录状态且网络线路畅通。如果签名下载链接返回 401/403，应用可以回退为通过该配置文件的 Chrome 下载；若恢复依然失败，请修复其登录会话或网络连接。等待保存完成后，重新打开并播放或检查本地成品。"
        },
        "shot": "library-lightbox"
      }
    ],
    "success": {
      "en": "The existing output is saved locally and opens from Library.",
      "zh": "已有成品已重新保存到本地，且可在素材库中正常打开。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does 403 require a new generation?",
          "zh": "遇到 403 必须重新生成吗？"
        },
        "a": {
          "en": "No. Restore the source profile’s authorization and retry recovery of the existing output. A new submission may cost credits again.",
          "zh": "不需要。恢复源配置文件的登录授权后，重试恢复已有成品即可。重新提交可能会再次扣除积分。"
        }
      },
      {
        "q": {
          "en": "Why is download recovery absent?",
          "zh": "为什么没有显示下载恢复选项？"
        },
        "a": {
          "en": "The app needs a known Flow reference to locate the old result. Without it, inspect the original project rather than assuming regeneration is free.",
          "zh": "应用需要已记录的 Flow 引用信息才能定位旧成品。如果缺少该信息，请直接查看原项目，不要默认重新生成是免费的。"
        }
      },
      {
        "q": {
          "en": "Where did cleared results go?",
          "zh": "被清理掉的成品去哪儿了？"
        },
        "a": {
          "en": "Queue cleanup removes the job index and Library listing, not the files. Browse the configured results folder in Windows.",
          "zh": "清理队列只会移除任务索引和素材库列表条目，不会删除磁盘文件。请在 Windows 中打开你设置的成品文件夹查看。"
        }
      }
    ],
    "related": [
      "retry-cancel",
      "profile-status",
      "library-browse"
    ],
    "appScreen": "library",
    "updated": "2026-11-05",
    "chapter": "library",
    "order": 2
  },
  {
    "slug": "open-in-flow",
    "title": {
      "en": "Open an output in Flow",
      "zh": "在 Flow 中打开成品"
    },
    "summary": {
      "en": "Open a tracked result in its original profile and project without generating again.",
      "zh": "在原配置文件和原项目中打开已跟踪的成品，不触发重新生成。"
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "zh": "已通过应用生成并完成至少一张图片或一段视频。"
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "zh": "保持源配置文件可用，以便执行 Flow 相关操作和下载恢复。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the tracked result",
          "zh": "打开已跟踪的成品"
        },
        "body": {
          "en": "In Library, click the result thumbnail. Inspect its source profile and prompt so you do not open an unrelated output. The app needs recorded Flow project and asset information for the Flow-opening action.",
          "zh": "在素材库中点击成品缩略图，核对其源配置文件和提示词，避免误开其他成品。应用需要已记录的 Flow 项目和素材信息才能提供在 Flow 中打开的功能。"
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Choose the Flow action",
          "zh": "选择在 Flow 中打开"
        },
        "body": {
          "en": "Choose **Open in Flow** when available among the result actions. The app uses the recorded source profile and project, not whichever Chrome window you last opened. This opens existing work; it does not submit another generation.",
          "zh": "在成品操作菜单中选择**在 Flow 中打开**（若可用）。应用会使用记录的源配置文件和项目，而不是你最近打开的任意 Chrome 窗口。该操作仅用于查看既有成果，不会再次提交生成。"
        }
      },
      {
        "title": {
          "en": "Wait for the source profile",
          "zh": "等待源配置文件空闲"
        },
        "body": {
          "en": "If the profile is running a job, wait until it finishes before trying again. Restore sign-in or network access on that profile if necessary. Do not switch to another account expecting it to own the same project.",
          "zh": "如果该配置文件正在运行任务，请待其完成后再试。如有需要，请恢复该配置文件的登录状态或网络连接。切勿切换到其他账号，因为其他账号并不拥有这个项目。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Inspect the existing project",
          "zh": "检查已有项目"
        },
        "body": {
          "en": "In Chrome, check the project and existing output before doing anything further. Manual generation inside Flow is separate work and may cost credits. In the website preview, the action does not open real Chrome; use the desktop app for this workflow.",
          "zh": "在 Chrome 中先查看项目和已有成品，再进行后续操作。在 Flow 内手动触发生成属于独立操作，可能会消耗积分。网页预览中该操作无法打开真实 Chrome，请在桌面应用中执行此流程。"
        }
      }
    ],
    "success": {
      "en": "The original profile opens the recorded Flow project for inspection.",
      "zh": "原配置文件成功打开对应的 Flow 项目供你查看。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is Open in Flow absent?",
          "zh": "为什么没有“在 Flow 中打开”选项？"
        },
        "a": {
          "en": "The result needs recorded Flow source information. A local file alone is not enough to reconstruct its project.",
          "zh": "该成品需要具备已记录的 Flow 来源信息，仅凭本地文件无法还原对应的 Flow 项目。"
        }
      },
      {
        "q": {
          "en": "Why is opening blocked while busy?",
          "zh": "为什么配置文件忙碌时无法打开？"
        },
        "a": {
          "en": "The app avoids interfering with a running job on the same profile. Wait for it to finish, then open the result again.",
          "zh": "应用会避免干扰同一配置文件上正在运行的任务。等待当前任务结束后再重新打开成品即可。"
        }
      },
      {
        "q": {
          "en": "Can this import my other Flow projects?",
          "zh": "这个功能可以导入我其他的 Flow 项目吗？"
        },
        "a": {
          "en": "No. It opens tracked source work; Library is not a general project browser or importer.",
          "zh": "不能。它只用于打开应用跟踪过的来源任务；素材库不是通用的 Flow 项目浏览器或导入工具。"
        }
      }
    ],
    "related": [
      "library-browse",
      "download-results",
      "retry-cancel"
    ],
    "appScreen": "library",
    "updated": "2026-11-05",
    "chapter": "library",
    "order": 3
  }
];
