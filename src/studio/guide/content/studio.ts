import type { GuideArticle } from "../types";

export const STUDIO: GuideArticle[] = [
  {
    "slug": "create-image",
    "title": {
      "en": "Create an image",
      "zh": "生成图片"
    },
    "summary": {
      "en": "Turn a prompt into an image, then inspect the saved result.",
      "zh": "通过提示词生成图片，并查看已保存的成品。"
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "zh": "添加 Google 配置文件并完成 Google 登录。"
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "zh": "准备好提示词，并确认所选配置文件可以正常承接任务。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Select image creation",
          "zh": "选择图片生成"
        },
        "body": {
          "en": "In Studio, choose **Image** in the type selector. Open the model button and choose Nano Banana 2.1, Nano Banana Pro or Nano Banana 2 Lite.",
          "zh": "在工作室的类型选择器中选中**图片**。打开模型按钮，选择 Nano Banana 2.1、Nano Banana Pro 或 Nano Banana 2 Lite。"
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Set the layout",
          "zh": "设置画幅与数量"
        },
        "body": {
          "en": "In **Model and settings**, choose the aspect ratio and output count from x1 to x4. Start with x1 while testing; images are estimated at 0 credits in the current model table.",
          "zh": "在**模型与设置**中选择画面比例以及输出数量（x1 至 x4）。测试提示词时建议先选 x1；在当前模型价格表中，图片预估消耗为 0 积分。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Describe the image",
          "zh": "描述画面内容"
        },
        "body": {
          "en": "Enter the subject, setting, lighting and style, within 4,000 characters. Attach references if appearance matters; a filename typed into the prompt does not attach a file. Image references and selected characters share a limit of three.",
          "zh": "输入主体、场景、光线和风格描述（最多 4,000 个字符）。如果需要保持外观一致，请附加参考图；仅在提示词里输入文件名并不会自动附加文件。参考图和所选角色共享最多 3 个的上限。"
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Choose profiles and send once",
          "zh": "选择配置文件并发送一次"
        },
        "body": {
          "en": "Open **Profiles to use**, review the eligible pool and credit estimate, then use the send button. Enter sends a single prompt; Shift+Enter inserts a newline, and Ctrl/Meta+Enter sends in multiline mode. Follow progress in [Queue](/docs/queue-overview); the one-second duplicate guard does not prevent later duplicate submissions.",
          "zh": "打开**要使用的配置文件**，核对可用配置文件池与预估积分后点击发送。单条模式下按 Enter 发送、Shift+Enter 换行；多行模式下按 Ctrl/Meta+Enter 发送。发送后在[队列](/docs/queue-overview)跟踪进度；内置的 1 秒防误触保护无法阻止之后手动造成的重复提交。"
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Inspect the saved image",
          "zh": "查看已保存的图片"
        },
        "body": {
          "en": "Open the completed thumbnail in Studio or Library. Check detail before using it as a reference; sending keeps references and frames attached, so review them before the next prompt.",
          "zh": "在工作室或素材库中点开已完成的缩略图。将图片用作参考图前请先检查细节；发送后原有参考图和首尾帧仍会保留在输入框中，编写下一条提示词前请记得核对。"
        },
        "shot": "turn-done"
      }
    ],
    "success": {
      "en": "The completed image opens from Studio and appears in Library.",
      "zh": "生成的图片可在工作室中直接打开，并同步出现在素材库中。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is my job waiting?",
          "zh": "为什么我的任务一直在等待？"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "zh": "请在队列中查看等待原因：配置文件可能正忙、已暂停、处于冷却期，或余额不足以覆盖预估积分。请勿重复提交。"
        }
      },
      {
        "q": {
          "en": "Will my draft survive a restart?",
          "zh": "重启应用后草稿还会保留吗？"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "zh": "不会。输入框的偏好设置会保存，但提示词正文、附件和源上下文不会作为草稿持久化。关闭应用前请先复制重要文本。"
        }
      },
      {
        "q": {
          "en": "Why can’t I send?",
          "zh": "为什么无法点击发送？"
        },
        "a": {
          "en": "Read the reason on the disabled send button. Add a prompt, choose a signed-in profile, and reduce references to the allowed limit.",
          "zh": "查看被禁用的发送按钮上的提示原因。确认已输入提示词、选择了已登录的配置文件，并将参考素材数量控制在上限以内。"
        }
      }
    ],
    "related": [
      "model-and-options",
      "reference-media",
      "library-browse"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 1
  },
  {
    "slug": "create-video",
    "title": {
      "en": "Create a video",
      "zh": "生成视频"
    },
    "summary": {
      "en": "Choose a video model, describe the action and follow one generation through to download.",
      "zh": "选择视频模型、描述动态与声音，并跟踪一次生成直至下载完成。"
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "zh": "添加 Google 配置文件并完成 Google 登录。"
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "zh": "准备好提示词，并确认所选配置文件可以正常承接任务。"
      },
      {
        "en": "Check the estimate; video generation may cost credits.",
        "zh": "发送前查看预估消耗，生成视频可能会消耗积分。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Select video creation",
          "zh": "选择视频生成"
        },
        "body": {
          "en": "In Studio, select **Video**. For a text-only first test, open **Model and settings** and choose **From text**.",
          "zh": "在工作室中选中**视频**。若想先用纯文本测试，请打开**模型与设置**并选择**文本生成**。"
        },
        "shot": "composer-video"
      },
      {
        "title": {
          "en": "Choose the model and count",
          "zh": "选择模型与输出数量"
        },
        "body": {
          "en": "Choose Omni 1.2 Flash (3–15 seconds, 360p/720p), legacy Omni 1.1 Flash (4/6/8/10 seconds), or Veo 3.1 Lite, Fast or Quality (720p, 8 seconds). Omni 1.2 durations above 10 seconds require an eligible paid plan. Choose x1–x4 and 16:9 or 9:16; start with one output.",
          "zh": "可选 Omni 1.2 Flash（3–15 秒，360p/720p）、旧版 Omni 1.1 Flash（4/6/8/10 秒），或 Veo 3.1 Lite、Fast、Quality（720p，8 秒）。Omni 1.2 超过 10 秒的时长需要符合条件的付费订阅方案。选择 x1–x4 份数和 16:9 或 9:16 比例；建议先从 1 份开始。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Describe movement and sound",
          "zh": "描述动作与声音"
        },
        "body": {
          "en": "Write the subject, action, camera movement and any intended dialogue in at most 4,000 characters. For image-guided motion, use [Reference media](/docs/reference-media) rather than describing an unattached file.",
          "zh": "在 4,000 个字符以内描述主体、动作、镜头运动以及预期台词。如需使用图片引导动态效果，请参考[参考素材与角色](/docs/reference-media)附加图片，而不要只用文字描述未附加的文件。"
        },
        "shot": "composer-video"
      },
      {
        "title": {
          "en": "Choose profiles and send once",
          "zh": "选择配置文件并发送一次"
        },
        "body": {
          "en": "Open **Profiles to use**, review the eligible pool and credit estimate, then use the send button. Enter sends a single prompt; Shift+Enter inserts a newline, and Ctrl/Meta+Enter sends in multiline mode. Follow progress in [Queue](/docs/queue-overview); the one-second duplicate guard does not prevent later duplicate submissions.",
          "zh": "打开**要使用的配置文件**，核对可用配置文件池与预估积分后点击发送。单条模式下按 Enter 发送、Shift+Enter 换行；多行模式下按 Ctrl/Meta+Enter 发送。发送后在[队列](/docs/queue-overview)跟踪进度；内置的 1 秒防误触保护无法阻止之后手动造成的重复提交。"
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Wait for download and inspect",
          "zh": "等待下载并检查成品"
        },
        "body": {
          "en": "Read the job stage in Queue; generating and downloading are different stages. When finished, open the result and play it; a completed job can contain fewer outputs than requested if Flow dropped an output.",
          "zh": "在队列中留意任务阶段：生成与下载是两个不同阶段。完成后打开并播放成品；如果 Flow 丢弃了其中某份视频，已完成任务的实际输出数量可能会少于请求数量。"
        },
        "shot": "turn-done"
      }
    ],
    "success": {
      "en": "A playable video is saved and listed in Studio and Library.",
      "zh": "可正常播放的视频已保存至本地，并显示在工作室与素材库中。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is my job waiting?",
          "zh": "为什么我的任务一直在等待？"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "zh": "请在队列中查看等待原因：配置文件可能正忙、已暂停、处于冷却期，或余额不足以覆盖预估积分。请勿重复提交。"
        }
      },
      {
        "q": {
          "en": "Will my draft survive a restart?",
          "zh": "重启应用后草稿还会保留吗？"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "zh": "不会。输入框的偏好设置会保存，但提示词正文、附件和源上下文不会作为草稿持久化。关闭应用前请先复制重要文本。"
        }
      },
      {
        "q": {
          "en": "Should I send again while Flow is generating?",
          "zh": "Flow 正在生成时应该再次发送吗？"
        },
        "a": {
          "en": "No. A new submission is a separate generation and may cost credits. Use the existing job’s recovery action if it fails.",
          "zh": "不要。重新发送会创建一次独立的新生成并可能再次消耗积分。如果任务失败，请使用原任务的恢复操作。"
        }
      }
    ],
    "related": [
      "credits-and-cost",
      "reference-media",
      "retry-cancel"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 2
  },
  {
    "slug": "model-and-options",
    "title": {
      "en": "Choose a model and options",
      "zh": "选择模型与参数选项"
    },
    "summary": {
      "en": "Match model, ratio, duration and output count to your task before submitting.",
      "zh": "提交任务前，根据需求搭配合适的模型、比例、时长和输出数量。"
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "zh": "添加 Google 配置文件并完成 Google 登录。"
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "zh": "准备好提示词，并确认所选配置文件可以正常承接任务。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the options",
          "zh": "打开参数面板"
        },
        "body": {
          "en": "Click the current model beside the type selector in Studio. **Model and settings** applies choices immediately; **Done** closes the panel, not a draft-saving workflow.",
          "zh": "点击工作室类型选择器旁边的当前模型按钮。**模型与设置**中的更改会立即生效，点击**完成**只是关闭面板，并非保存草稿流程。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Configure an image",
          "zh": "配置图片参数"
        },
        "body": {
          "en": "With **Image** selected, choose Nano Banana 2.1, Nano Banana Pro or Nano Banana 2 Lite. Image ratios are 16:9, 4:3, 1:1, 3:4 and 9:16; choose x1–x4 outputs.",
          "zh": "选中**图片**后，可选择 Nano Banana 2.1、Nano Banana Pro 或 Nano Banana 2 Lite。图片支持 16:9、4:3、1:1、3:4 和 9:16 比例，输出数量可选 x1–x4。"
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Configure a video",
          "zh": "配置视频参数"
        },
        "body": {
          "en": "Switch to **Video** and reopen the model panel. Omni 1.2 offers each whole second from 3–15 and 360p/720p; Omni 1.1 retains 4/6/8/10 seconds. Veo Lite/Fast/Quality use 720p/8 seconds. Video ratios are 16:9 and 9:16, with x1–x4 outputs. Recheck the displayed duration after changing models.",
          "zh": "切换到**视频**后重新打开模型面板。Omni 1.2 支持 3–15 秒逐秒选择和 360p/720p；Omni 1.1 保留 4/6/8/10 秒。Veo Lite/Fast/Quality 固定为 720p/8 秒。视频支持 16:9 和 9:16 比例，输出数量可选 x1–x4。切换模型后请再次核对显示的时长。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Recheck media and price",
          "zh": "复核素材与预估价格"
        },
        "body": {
          "en": "After changing model, recheck attached images and characters against the new limits. Veo Quality cannot use **Ingredients**; use another model or **From text**/**Frames**. A source-video follow-up fixes its model and uses one output.",
          "zh": "切换模型后，请按新模型的限制复核已附加的图片和角色。Veo Quality 不支持**素材成分**，请改用其他模型或切换至**文本生成**/**首尾帧**。基于源视频的后续操作会锁定模型且固定为 1 份输出。"
        },
        "shot": "composer-video"
      }
    ],
    "success": {
      "en": "The composer shows the intended model, ratio, count and estimate without a blocking reason.",
      "zh": "输入框显示预期的模型、比例、数量和预估积分，且无任何阻止发送的提示。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Will my draft survive a restart?",
          "zh": "重启应用后草稿还会保留吗？"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "zh": "不会。输入框的偏好设置会保存，但提示词正文、附件和源上下文不会作为草稿持久化。关闭应用前请先复制重要文本。"
        }
      },
      {
        "q": {
          "en": "Why did duration choices disappear?",
          "zh": "为什么时长选项不见了？"
        },
        "a": {
          "en": "Veo fixes duration at 8 seconds and resolution at 720p. Adjustable duration and quality belong to Omni.",
          "zh": "Veo 模型的时长固定为 8 秒、分辨率固定为 720p。可调时长和画质选项仅适用于 Omni 系列模型。"
        }
      },
      {
        "q": {
          "en": "Why did the estimate change?",
          "zh": "为什么预估积分发生了变化？"
        },
        "a": {
          "en": "Model, Omni quality/duration and output count change the estimate. Follow-ups have separate fixed prices; review before sending.",
          "zh": "模型、Omni 画质/时长以及输出数量都会影响预估积分。后续操作有单独的固定定价规则，发送前请务必核对。"
        }
      }
    ],
    "related": [
      "credits-and-cost",
      "reference-media",
      "create-video"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 3
  },
  {
    "slug": "reference-media",
    "title": {
      "en": "Use reference media and characters",
      "zh": "使用参考素材与角色"
    },
    "summary": {
      "en": "Attach frames or ingredients and select saved characters without mixing incompatible modes.",
      "zh": "附加首尾帧或参考素材，并选用已保存的角色，同时避免混用不兼容的生成模式。"
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "zh": "添加 Google 配置文件并完成 Google 登录。"
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "zh": "准备好提示词，并确认所选配置文件可以正常承接任务。"
      },
      {
        "en": "Prepare images you have permission to use; save any character first.",
        "zh": "准备好你有权使用的图片；若需使用角色，请先保存该角色。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Attach a start frame",
          "zh": "附加首帧图片"
        },
        "body": {
          "en": "For video, choose **Frames** in the model panel. Open the attachment button and choose **First frame image**; a start frame is required, while **End-frame image** is optional.",
          "zh": "生成视频时，在模型面板中选择**首尾帧**。打开附件按钮并选择**首帧图片**；首帧为必填项，**尾帧图片**为可选项。"
        },
        "shot": "composer-frames"
      },
      {
        "title": {
          "en": "Choose references or ingredients",
          "zh": "选择参考图或素材成分"
        },
        "body": {
          "en": "Use **Reference image** for an image task; image references plus characters must total at most three. For video ingredients, Omni accepts up to six. Veo Lite/Fast count each image as one and each character as two, with a total limit of three.",
          "zh": "图片任务请选择**参考图**，参考图与角色的总数不得超过 3 个。视频素材成分模式下，Omni 最多支持 6 项；Veo Lite/Fast 将每张图片计为 1 份、每个角色计为 2 份，总计不超过 3 份。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Select a character with @",
          "zh": "用 @ 选用角色"
        },
        "body": {
          "en": "Type `@` and select a saved character from the picker; typing an ordinary name is not a selection. Use Up/Down to move, Enter/Tab to select and Esc to close. Veo Quality does not support ingredients.",
          "zh": "输入 `@` 并从选择器中选中已保存的角色；直接输入普通文字名称不算选中角色。使用上下方向键移动、Enter/Tab 确认选择、Esc 关闭列表。Veo Quality 不支持素材成分模式。"
        },
        "shot": "composer-character"
      },
      {
        "title": {
          "en": "Resolve the frame conflict",
          "zh": "处理首尾帧与角色冲突"
        },
        "body": {
          "en": "Adding a character to a frame draft opens **Remove frames to use characters?**. Choose **Keep frames** to cancel the switch, or **Remove frames** to remove the frames and use ingredients. Inspect the remaining chips before sending.",
          "zh": "向包含首尾帧的草稿添加角色时，会弹出**移除首尾帧以使用角色？**。选择**保留首尾帧**可取消切换，选择**移除首尾帧**则会移除帧图并切换为素材成分模式。发送前请核对剩余标签。"
        }
      }
    ],
    "success": {
      "en": "The attachments and character chips match the selected creation mode and pass validation.",
      "zh": "已附加的图片和角色标签与所选生成模式相匹配，且顺利通过校验。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is a start frame requested?",
          "zh": "为什么提示必须提供首帧？"
        },
        "a": {
          "en": "Frames mode requires a start image even when an end image is present. Attach it or change the creation method.",
          "zh": "即使已提供尾帧，首尾帧模式仍要求必须有首帧图片。请补充首帧或更换生成方式。"
        }
      },
      {
        "q": {
          "en": "Does using a video as a start frame attach the whole clip?",
          "zh": "将视频用作首帧会附加整段视频吗？"
        },
        "a": {
          "en": "No. Use as start frame extracts the last frame of a video; for an image, it reuses the image. Inspect the frame before sending.",
          "zh": "不会。“用作首帧”会提取视频的最后一帧画面；如果是图片，则直接复用该图片。发送前请检查提取出的画面。"
        }
      },
      {
        "q": {
          "en": "Why does one character exceed the limit?",
          "zh": "为什么只加了一个角色却提示超出上限？"
        },
        "a": {
          "en": "On Veo Lite/Fast a character uses two ingredient slots. One image plus one character fits; two images plus one character does not.",
          "zh": "在 Veo Lite/Fast 中，1 个角色会占用 2 个素材槽位。因此 1 张图加 1 个角色符合上限，而 2 张图加 1 个角色就会超出。"
        }
      }
    ],
    "related": [
      "create-character",
      "model-and-options",
      "create-video"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 4
  },
  {
    "slug": "extend-and-edit-video",
    "title": {
      "en": "Extend or edit a video",
      "zh": "延长或编辑视频"
    },
    "summary": {
      "en": "Continue an Omni 1.2 or Veo clip, or edit an eligible clip on its source account and project.",
      "zh": "延续 Omni 1.2 或 Veo 视频片段，或在原账号和原项目上编辑符合条件的视频。"
    },
    "before": [
      {
        "en": "Have a completed Flow video with its original profile still available.",
        "zh": "已有已完成的 Flow 视频，且其原配置文件仍处于可用状态。"
      },
      {
        "en": "For uploads, prepare a video you have rights to use and allow for a possible credit charge.",
        "zh": "若要上传本地视频编辑，请准备你有权使用的视频，并预留相应的积分消耗。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open an eligible source",
          "zh": "打开符合条件的源视频"
        },
        "body": {
          "en": "In Library, filter to **Video** and open a completed original. Extend is available for Omni 1.2 and Veo clips. An extended result cannot be extended again in this version and cannot be edited or upscaled; upscaled copies have no follow-up actions.",
          "zh": "在素材库中筛选**视频**并打开已完成的原始视频。延长功能适用于 Omni 1.2 和 Veo 片段。当前版本中，已延长的成品不能再次延长，也无法编辑或高清放大；高清放大后的版本也不提供后续操作。"
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Start an extension",
          "zh": "开始延长视频"
        },
        "body": {
          "en": "Choose **Extend**. Flow extends every eligible video with Omni 1.2 Flash, adding 4 seconds at the source resolution: an estimated 4 credits for a 360p source and 12 for a 720p or Veo source. Flow's live quote is checked before submission. Keep the original local file. Flow returns the whole extended video, which the app saves as the result; if Flow returns only the added clip, the app joins it to the original without re-encoding.",
          "zh": "选择**延长**。Flow 会统一使用 Omni 1.2 Flash 延长所有符合条件的视频，按原分辨率增加 4 秒：360p 源视频预估 4 积分，720p 或 Veo 源视频预估 12 积分。提交前会检查 Flow 实时报价。请保留本地原文件。如果 Flow 返回完整延长视频，应用会直接保存；若仅返回新增片段，应用会无损拼接原视频而不重新编码。"
        },
        "shot": "output-menu"
      },
      {
        "title": {
          "en": "Write what happens next",
          "zh": "描述接下来的情节"
        },
        "body": {
          "en": "Describe the next action rather than requesting a separate unrelated clip. The source chip keeps this work on the original Flow profile and project; another account cannot take it over.",
          "zh": "请描述承接上文的后续动作，而不要请求一段毫不相干的新片段。源视频标签会将此任务绑定在原 Flow 配置文件和原项目上，其他账号无法接手。"
        },
        "shot": "extend-composer"
      },
      {
        "title": {
          "en": "Switch to editing deliberately",
          "zh": "按需切换为视频编辑"
        },
        "body": {
          "en": "Remove the source chip to restore previous settings. Open an eligible base clip and choose **Edit video** for a separate edit. Flow edits with Omni 1.2 Flash and charges the source length: an estimated 1 credit per second at 360p and 3 at 720p, so an 8-second Veo video is 24 credits and exceeds the default 20-credit cap per job until you raise it in Settings. The app checks Flow's quote before pressing.",
          "zh": "移除源视频标签即可恢复先前设置。如需单独编辑，请打开符合条件的原始视频并选择**编辑视频**。Flow 使用 Omni 1.2 Flash 进行编辑并按原视频时长计费：360p 预估每秒 1 积分，720p 预估每秒 3 积分，因此 8 秒 Veo 视频需 24 积分，会超过默认 20 积分的单任务上限，需先在设置中调高。点击生成前应用会核对 Flow 实时报价。"
        }
      },
      {
        "title": {
          "en": "Check an uploaded edit",
          "zh": "核对本地上传视频编辑"
        },
        "body": {
          "en": "Alternatively choose **Edit video** from the attachment menu and select MP4/MOV/AVI/WMV, at most 1 GB and 60 seconds. Flow uses at most 30 seconds; confirm **I have the right to use this video**. Upload edits use the selected profile pool and estimate 20 credits; live completion of this path has not been verified.",
          "zh": "你也可以在附件菜单中选择**编辑视频**，并选取不超过 1 GB、时长不超过 60 秒的 MP4/MOV/AVI/WMV 文件。Flow 最多处理 30 秒，并需勾选**我有权使用此视频**。上传编辑会使用所选配置文件池，预估消耗 20 积分；该路径的在线完整跑通尚未实测验证。"
        }
      },
      {
        "title": {
          "en": "Send and compare results",
          "zh": "发送并对比成品"
        },
        "body": {
          "en": "Review the source, instruction and estimate, then send once. Follow Queue until the new result is saved; for an extension Chrome may reopen to join and download the scene without generating again.",
          "zh": "核对源视频、修改说明和预估积分后发送一次。在队列中跟踪直到新成品保存完成；对于延长任务，Chrome 可能会重新打开以合并和导出场景，而不会重新生成。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "The new result is saved separately and can be compared with its source.",
      "zh": "新成品已单独保存，可与源视频进行对比查看。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I extend Omni?",
          "zh": "为什么无法延长 Omni 视频？"
        },
        "a": {
          "en": "Omni 1.1 is not eligible. Choose a completed Omni 1.2 original or Veo video. Extended results, edits and upscaled copies are not eligible for another extension in this version.",
          "zh": "Omni 1.1 不支持延长。请选择已完成的 Omni 1.2 原始视频或 Veo 视频。本版本中，已延长成品、编辑成品和高清放大版本均不支持再次延长。"
        }
      },
      {
        "q": {
          "en": "Why is the original profile required?",
          "zh": "为什么必须使用原配置文件？"
        },
        "a": {
          "en": "The Flow asset belongs to that profile and project. Restore that profile’s session; switching pools will not move the source.",
          "zh": "Flow 素材归属于原配置文件和原项目。请恢复该配置文件的登录会话，切换配置文件池无法转移源素材。"
        }
      },
      {
        "q": {
          "en": "What if an uploaded edit has no download link?",
          "zh": "上传视频编辑后没有下载链接怎么办？"
        },
        "a": {
          "en": "Inspect Flow and use download recovery on the existing accepted job. Do not regenerate merely to obtain a link; the live test reached this failure after a 20-credit acceptance.",
          "zh": "请先查看 Flow 并对已接收的原任务使用下载恢复功能，不要仅为了拿下载链接而重新生成；在线测试中曾出现扣费 20 积分被接收后触发该异常的情况。"
        }
      }
    ],
    "related": [
      "upscale",
      "retry-cancel",
      "open-in-flow"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 5
  },
  {
    "slug": "upscale",
    "title": {
      "en": "Create a higher-resolution copy",
      "zh": "高清放大生成高分辨率版本"
    },
    "summary": {
      "en": "Request an eligible video variant without replacing the original file.",
      "zh": "为符合条件的视频生成高清放大版本，同时保留原始文件不被覆盖。"
    },
    "before": [
      {
        "en": "Have a finished original Veo video or an Omni 360p video with Flow IDs.",
        "zh": "已有带 Flow ID 的已完成原始 Veo 视频或 Omni 360p 视频。"
      },
      {
        "en": "Keep the original profile and project available.",
        "zh": "保持原配置文件和原项目处于可用状态。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the original video",
          "zh": "打开原始视频"
        },
        "body": {
          "en": "Open a completed original video in Studio or Library. Extended scenes, edits and upscaled copies cannot be upscaled. This app currently supports Omni 360p → 720p, not Omni 1080p/4K.",
          "zh": "在工作室或素材库中打开已完成的原始视频。延长后的场景、编辑版本和已高清放大的版本不支持再次放大。当前应用支持 Omni 360p → 720p，暂不支持 Omni 1080p/4K。"
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Request the offered variant",
          "zh": "请求可选的高清放大版本"
        },
        "body": {
          "en": "Choose the offered 1080p copy for eligible Veo, or 720p copy for Omni 360p. Omni 1.2 estimates 5 credits per upscale; legacy Omni 1.1 and Veo estimate 0 based on observed paid-plan pricing. This queues work on the source profile/project and checks the live quote and spending caps; these estimates are not a future price promise.",
          "zh": "针对符合条件的 Veo 视频选择提供的 1080p 版本，或针对 Omni 360p 视频选择 720p 版本。Omni 1.2 每次高清放大预估 5 积分；旧版 Omni 1.1 和 Veo 按实测付费方案定价预估为 0 积分。任务会排入源配置文件/项目并核对实时报价与消费上限；预估值不构成未来价格承诺。"
        },
        "shot": "output-menu"
      },
      {
        "title": {
          "en": "Follow the existing request",
          "zh": "跟踪当前放大任务"
        },
        "body": {
          "en": "Watch the variant job in Queue. Repeating the request reuses an existing active or completed variant rather than intentionally making another copy; wait for its download.",
          "zh": "在队列中关注该高清放大任务的进度。重复发起请求会优先复用进行中或已完成的同规格版本，不会刻意多生成一份；请耐心等待下载完成。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Compare the variant",
          "zh": "对比放大版本与原版"
        },
        "body": {
          "en": "Return to the source and use the variant-view link when ready; the viewer also links back to the original. If it failed, use the variant retry action and read its error first. The original file remains available.",
          "zh": "就绪后回到源视频并点击查看高清版本链接，查看器中也提供返回原版的链接。若放大失败，请先阅读错误提示再使用对应重试操作。原始文件会始终保留。"
        },
        "shot": "library-lightbox"
      }
    ],
    "success": {
      "en": "The viewer opens the higher-resolution copy and still offers a route to the original.",
      "zh": "查看器打开了高清放大后的视频版本，同时仍提供切换回原版的入口。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the action absent?",
          "zh": "为什么没有看到高清放大按钮？"
        },
        "a": {
          "en": "Check source eligibility and Flow IDs. Scenes, upscaled copies and Omni 720p do not offer another upscale.",
          "zh": "请检查源视频是否满足条件且带有 Flow ID。延长场景、已放大版本以及 Omni 720p 均不再提供高清放大选项。"
        }
      },
      {
        "q": {
          "en": "Why is my job waiting?",
          "zh": "为什么我的任务一直在等待？"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "zh": "请在队列中查看等待原因：配置文件可能正忙、已暂停、处于冷却期，或余额不足以覆盖预估积分。请勿重复提交。"
        }
      },
      {
        "q": {
          "en": "Does this overwrite my original?",
          "zh": "高清放大会覆盖原始文件吗？"
        },
        "a": {
          "en": "No. The variant is saved separately with a resolution suffix such as -1080p or -720p.",
          "zh": "不会。放大后的版本会另存为新文件，并带有 `-1080p` 或 `-720p` 等分辨率后缀。"
        }
      }
    ],
    "related": [
      "extend-and-edit-video",
      "download-results",
      "retry-cancel"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 6
  },
  {
    "slug": "credits-and-cost",
    "title": {
      "en": "Understand credits and estimates",
      "zh": "了解积分与消耗预估"
    },
    "summary": {
      "en": "Review model prices, account balances and spending limits before creating paid videos.",
      "zh": "生成消耗积分的视频前，先核对模型单价、账号余额和消费上限。"
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "zh": "添加 Google 配置文件并完成 Google 登录。"
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "zh": "准备好提示词，并确认所选配置文件可以正常承接任务。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Read the per-output estimate",
          "zh": "查看单份输出预估"
        },
        "body": {
          "en": "Omni 1.2 360p estimates one credit per second through 10 seconds, then two credits per added second; 15 seconds costs 20 credits. 720p costs three times as much: 10 seconds is 30 credits and 15 seconds is 60. Legacy Omni 1.1 360p estimates 4/5/6/7 for 4/6/8/10 seconds, and 720p 7/10/12/15. Veo Lite/Fast/Quality estimate 10/20/100 per output.",
          "zh": "Omni 1.2 360p 在 10 秒以内按每秒 1 积分预估，超过 10 秒每多 1 秒加 2 积分（15 秒共 20 积分）；720p 为其 3 倍（10 秒 30 积分，15 秒 60 积分）。旧版 Omni 1.1 360p 在 4/6/8/10 秒分别预估 4/5/6/7 积分，720p 分别预估 7/10/12/15 积分。Veo Lite/Fast/Quality 每份分别预估 10/20/100 积分。"
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Count every output and job",
          "zh": "按份数与任务总数核算"
        },
        "body": {
          "en": "Multiply by outputs and batch jobs; running every prompt on every profile creates more jobs than sharing across the pool. Images and character sync estimate 0. Omni 1.2 extension uses its added duration/resolution estimate and upscale estimates 5. Veo extension and Flow edits estimate 10; uploaded edits estimate 20. Actual edit prices vary with the source and are checked before submission.",
          "zh": "总消耗需乘以输出份数和批量任务数；让每个配置文件执行全部提示词产生的任务数远多于在配置文件池中分摊。图片生成与角色同步预估为 0 积分。Omni 1.2 延长按新增时长与分辨率估算，高清放大预估 5 积分。Veo 延长与 Flow 源视频编辑预估 10 积分，上传编辑预估 20 积分。实际编辑价格会随源视频变化，提交前会执行核验。"
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Check balances and limits",
          "zh": "核对余额与消费上限"
        },
        "body": {
          "en": "Queue shows last known balances; `? credit` means unknown. A balance is fresh for six hours; unknown or stale balances can still be scheduled for a reread. Check the per-job and per-profile daily caps in automation settings; a daily cap of 0 means unlimited.",
          "zh": "队列会显示最近已知的积分余额，`? 积分` 表示余额未知。余额有效期为 6 小时，未知或过期余额仍可参与调度并在运行时重新读取。请在自动化设置中检查单任务上限和单配置文件每日上限；每日上限设为 0 表示不限制。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Respect the live price gate",
          "zh": "遵循实时报价拦截机制"
        },
        "body": {
          "en": "The app reads Flow’s video price before submitting and stops if it cannot read it or the cap would be exceeded. An estimate is not a reservation or a refund guarantee; cancellation does not guarantee Flow stops charging.",
          "zh": "提交前，应用会读取 Flow 页面上的实时视频报价；若无法读取或报价超出上限，应用会自动停止。预估并非积分预留或退款保证，取消本地任务也不能保证 Flow 停止扣费。"
        },
        "shot": "composer-video"
      }
    ],
    "success": {
      "en": "You can explain the total estimate and know which profile limits may block it.",
      "zh": "你能够准确算清总预估积分，并了解哪些配置文件限额可能会拦截提交。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the live price different?",
          "zh": "为什么实时报价与预估不一致？"
        },
        "a": {
          "en": "The model table is an estimate based on observed prices. Flow’s live price and the configured caps are checked before submission.",
          "zh": "模型价格表是基于实测整理的预估值。每次提交前，应用都会核对 Flow 的实时报价以及你设置的上限。"
        }
      },
      {
        "q": {
          "en": "Is download recovery charged again?",
          "zh": "下载恢复会再次扣分吗？"
        },
        "a": {
          "en": "Resuming an accepted, incompletely saved job does not create a new generation and costs 0 additional credits. Generating again can cost credits again.",
          "zh": "继续处理已接收但未完整保存的任务不会创建新生成，额外消耗为 0 积分。只有重新生成才可能再次消耗积分。"
        }
      },
      {
        "q": {
          "en": "Why is my job waiting?",
          "zh": "为什么我的任务一直在等待？"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "zh": "请在队列中查看等待原因：配置文件可能正忙、已暂停、处于冷却期，或余额不足以覆盖预估积分。请勿重复提交。"
        }
      }
    ],
    "related": [
      "retry-cancel",
      "model-and-options",
      "rotation"
    ],
    "appScreen": "studio",
    "updated": "2026-11-05",
    "chapter": "studio",
    "order": 7
  }
];
