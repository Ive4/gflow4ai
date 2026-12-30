import type { GuideArticle } from "../types";

export const QUEUE: GuideArticle[] = [
  {
    "slug": "queue-overview",
    "title": {
      "en": "Read and manage the Queue",
      "zh": "查看与管理队列"
    },
    "summary": {
      "en": "Track stages, waiting reasons and completed outputs without submitting duplicate jobs.",
      "zh": "跟踪任务阶段、等待原因和已完成成品，避免重复提交任务。"
    },
    "before": [
      {
        "en": "Submit a job from Studio or another supported entry point.",
        "zh": "从工作室或其他受支持的入口提交一个任务。"
      },
      {
        "en": "Keep the app running while it processes and saves results.",
        "zh": "在处理任务与保存成品期间保持应用处于运行状态。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Filter the job list",
          "zh": "筛选任务列表"
        },
        "body": {
          "en": "Open **Queue**. Use **All**, **Running**, **Waiting**, **Failed / cancelled** or **Done**; Studio, batch, API and character-sync jobs share this list.",
          "zh": "打开**队列**，使用**全部**、**运行中**、**等待中**、**失败 / 已取消**或**已完成**进行筛选；工作室、批量、API 和角色同步任务共用同一份列表。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Read the current stage",
          "zh": "查看当前阶段"
        },
        "body": {
          "en": "Read each row’s stage and reason directly; there is no separate job-detail opener. Opening Flow/project, choosing settings, preparing assets and checking price precede submission; Flow generating and downloading follow it. The profile panel shows active work and last known balance.",
          "zh": "直接在每一行读取当前阶段和原因，应用没有单独的任务详情弹窗。打开 Flow/项目、选择设置、准备素材和检查价格发生在提交之前；Flow 生成和下载发生在提交之后。配置文件侧栏会显示当前活跃任务和最近已知的积分余额。"
        }
      },
      {
        "title": {
          "en": "Pause new dispatches",
          "zh": "暂停派发新任务"
        },
        "body": {
          "en": "Choose **Pause Queue** to stop starting new work. Running jobs continue; use **Resume Queue** when ready, rather than submitting the same prompts again.",
          "zh": "点击**暂停队列**即可停止启动新任务。正在运行的任务会继续完成；准备好后点击**恢复队列**，切勿重复提交相同提示词。"
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Review problems before cleanup",
          "zh": "清理前先检查异常任务"
        },
        "body": {
          "en": "Use **Failed / cancelled** to inspect errors and recovery actions. A done job can have partial outputs if Flow failed to produce every requested copy; read the made/requested count instead of assuming a download is missing.",
          "zh": "切换到**失败 / 已取消**以查看报错信息和恢复操作。如果 Flow 未能产出你请求的全部份数，已完成任务也可能只包含部分输出；请先查看“已生成/请求数量”，不要误以为漏了下载。"
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Clear finished entries carefully",
          "zh": "谨慎清理已结束条目"
        },
        "body": {
          "en": "Choose **Clear finished jobs** and review the confirmation. It removes done, failed and cancelled jobs from Queue and their results from the Library list; files remain in the results folder on disk. Save any history you need before confirming.",
          "zh": "点击**清理已结束任务**并仔细阅读确认提示。该操作会从队列中移除已完成、失败和已取消的任务，并从素材库列表中移除对应记录，但磁盘成品文件夹中的文件会保留。确认前请先留存你需要的历史记录。"
        }
      }
    ],
    "success": {
      "en": "You can distinguish a waiting job, active generation, download and completed or failed entry.",
      "zh": "你能够清晰区分等待中的任务、正在生成的任务、下载中的任务以及已完成或失败的条目。"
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
          "en": "Did cleanup delete my files?",
          "zh": "清理队列会删除我的文件吗？"
        },
        "a": {
          "en": "No. Browse the results folder in Windows; removed job results no longer appear in the app’s Library index.",
          "zh": "不会。你可以直接在 Windows 中浏览成品文件夹；被移除任务的成品只是不再显示于应用的素材库索引中。"
        }
      },
      {
        "q": {
          "en": "Did pause cancel Flow?",
          "zh": "暂停队列会取消 Flow 中正在生成的任务吗？"
        },
        "a": {
          "en": "No. Queue pause only prevents new dispatches; running jobs are allowed to finish.",
          "zh": "不会。暂停队列仅停止派发新任务，已经在运行的任务会继续完成。"
        }
      }
    ],
    "related": [
      "retry-cancel",
      "jobs-per-profile",
      "library-browse"
    ],
    "appScreen": "queue",
    "updated": "2026-11-05",
    "chapter": "queue",
    "order": 1
  },
  {
    "slug": "jobs-per-profile",
    "title": {
      "en": "Set jobs at once per profile",
      "zh": "设置每个配置文件同时运行的任务数"
    },
    "summary": {
      "en": "Use the per-profile ceiling safely with qualified Close Chrome jobs.",
      "zh": "在符合条件的关闭 Chrome 等待任务中安全使用单配置文件并发上限。"
    },
    "before": [
      {
        "en": "Have working profiles and a small test workload.",
        "zh": "准备好正常可用的配置文件和一小批测试任务。"
      },
      {
        "en": "Read the automation waiting-mode settings before raising concurrency.",
        "zh": "提高并发数前，请先阅读自动化设置中的等待方式说明。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open automation settings",
          "zh": "打开自动化设置"
        },
        "body": {
          "en": "Open Settings and its automation tab. Find **Jobs at once per profile**; its default is 1 and range is 1–4, not a guarantee that four jobs will run.",
          "zh": "打开设置并切换到自动化标签页，找到**每个配置文件同时运行的任务数**；默认值为 1，可选范围为 1–4，但并不保证总是同时运行 4 个任务。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Choose Close Chrome waiting",
          "zh": "选择关闭 Chrome 等待方式"
        },
        "body": {
          "en": "Select **Close Chrome** for waiting to enable multiple jobs per profile. Other waiting modes keep one job per profile even with a higher saved ceiling.",
          "zh": "将等待方式设为**关闭 Chrome**，即可启用单配置文件多任务并发。其他等待方式下，即使保存了更高的上限，每个配置文件仍只运行 1 个任务。"
        }
      },
      {
        "title": {
          "en": "Increase gradually",
          "zh": "逐步调高上限"
        },
        "body": {
          "en": "Try 2 before raising further. A profile can receive more work only after its accepted jobs are safely waiting with Chrome closed; reopening Chrome suppresses extra dispatches. Unqualified job types fall back to a supported waiting mode.",
          "zh": "建议先尝试设为 2，再考虑继续调高。只有当先前已被 Flow 接收的任务安全进入关闭 Chrome 等待状态后，配置文件才会接收更多任务；重新打开 Chrome 会暂停额外派发。不符合条件的任务类型会自动回退到受支持的等待方式。"
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Inspect actual assignments",
          "zh": "查看实际任务分配"
        },
        "body": {
          "en": "Send a small batch and watch Queue rows rather than only the single active-worker display in the profile sidebar. The runner fills eligible accounts first; the global concurrency cap counts jobs, and credit/hold checks still apply. Uploaded edits are not live-qualified for Close Chrome.",
          "zh": "发送一小批任务后，请直接观察队列中的各行记录，而不要只看配置文件侧栏里单个活跃工作项的显示。调度器会优先分配给空闲的可用账号；全局并发上限按任务计数，且积分与冻结检查依然生效。上传视频编辑目前尚未实测支持关闭 Chrome 等待。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Queue assignments stay within the global limit and the safe per-profile ceiling.",
      "zh": "队列中的任务分配保持在全局限制和单配置文件安全并发上限之内。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does the setting stay disabled?",
          "zh": "为什么这项设置处于禁用状态？"
        },
        "a": {
          "en": "Select Close Chrome as the waiting mode. Other modes only permit one job per profile.",
          "zh": "请先将等待方式切换为“关闭 Chrome”。其他等待模式仅允许每个配置文件同时运行 1 个任务。"
        }
      },
      {
        "q": {
          "en": "Why is there still only one job?",
          "zh": "为什么仍然只运行一个任务？"
        },
        "a": {
          "en": "The job may be unqualified, Chrome may have reopened, or the profile may still be preparing/submitting. The ceiling never forces unsafe overlap.",
          "zh": "该任务可能不符合条件、Chrome 可能已重新打开，或者配置文件仍在准备/提交阶段。并发上限不会强行执行不安全的重叠操作。"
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
      "rotation",
      "queue-overview",
      "credits-and-cost"
    ],
    "appScreen": "settings:auto",
    "updated": "2026-11-05",
    "chapter": "queue",
    "order": 2
  },
  {
    "slug": "rotation",
    "title": {
      "en": "Choose profiles and understand rotation",
      "zh": "选择配置文件并了解轮换机制"
    },
    "summary": {
      "en": "Control the eligible profile pool and understand why a job selects or waits for an account.",
      "zh": "控制可用配置文件池，了解任务为何选中或等待某个账号。"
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
          "en": "Open the profile chooser",
          "zh": "打开配置文件选择器"
        },
        "body": {
          "en": "In Studio open **Profiles to use** using the profile icon. Automatic selection uses the available pool; choose specific profiles to restrict who may receive the job.",
          "zh": "在工作室点击配置文件图标以打开**要使用的配置文件**。自动选择会使用整个可用配置文件池；勾选特定配置文件则只允许这些配置文件承接任务。"
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Review batch distribution",
          "zh": "核对批量分配方式"
        },
        "body": {
          "en": "Enable the multiple-prompts mode when sending one prompt per line, up to 200 prompts. Sharing prompts across the pool creates one job per prompt; asking every selected profile to run every prompt creates pinned jobs for those profiles. Review the expanded total estimate.",
          "zh": "需要每行发送一条提示词时，开启多提示词模式（最多支持 200 条）。在配置文件池中分摊会为每条提示词创建 1 个任务；要求每个所选配置文件运行全部提示词，则会为这些配置文件分别创建固定绑定的任务。提交前请核对扩大后的总预估积分。"
        }
      },
      {
        "title": {
          "en": "Understand account ranking",
          "zh": "了解账号排序规则"
        },
        "body": {
          "en": "For an ordinary pooled job, an eligible profile with all required characters ready ranks first, then higher fresh balance, then longer idle time. Unknown/stale balance does not automatically block scheduling; the app can reread it. Rotation is not fixed round-robin.",
          "zh": "对于普通的配置文件池任务，排序优先级依次为：所需角色全部就绪的可用配置文件优先，其次是较新且更高的积分余额，再次是更长的空闲时长。未知或过期的余额不会自动阻止调度，应用可以在运行时重新读取。因此轮换并不是固定顺序的循环轮流。"
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Read pinned and blocked reasons",
          "zh": "查看绑定与阻塞原因"
        },
        "body": {
          "en": "Flow-source extend/edit/upscale stay on the original profile and project. Uploaded local edits use the selected pool instead. Read Queue reasons for busy profiles, holds, cooldowns, caps or insufficient known balance; a blocked job does not block every later job.",
          "zh": "基于 Flow 原视频的延长、编辑和高清放大必须保留在原配置文件和原项目上执行；本地上传的视频编辑则使用所选配置文件池。你可以在队列中查看因配置文件忙碌、冻结、冷却、上限或已知余额不足导致的等待原因；某项任务受阻不会卡死后面的所有任务。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Each job runs only on an eligible account, or shows why it must wait.",
      "zh": "每项任务只会在符合条件的账号上运行，否则会清晰显示等待原因。"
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
          "en": "Why wasn’t the richest profile picked?",
          "zh": "为什么没有选中积分最多的配置文件？"
        },
        "a": {
          "en": "Character readiness is ranked first, and the profile must also be in the selected pool, free and unblocked.",
          "zh": "角色就绪状态排在第一优先级；同时该配置文件还必须位于所选配置文件池中、处于空闲状态且未被阻塞。"
        }
      },
      {
        "q": {
          "en": "Can I rotate a source video to another account?",
          "zh": "可以把源视频轮换到另一个账号处理吗？"
        },
        "a": {
          "en": "No. Flow-source follow-ups require the original profile/project. Upload editing is a separate workflow, not a transfer of Flow ownership.",
          "zh": "不能。基于 Flow 原视频的后续操作必须使用原配置文件和原项目。上传编辑是独立流程，不会转移 Flow 素材的归属权。"
        }
      }
    ],
    "related": [
      "jobs-per-profile",
      "sync-characters",
      "credits-and-cost"
    ],
    "appScreen": "queue",
    "updated": "2026-11-05",
    "chapter": "queue",
    "order": 3
  },
  {
    "slug": "retry-cancel",
    "title": {
      "en": "Retry, resume or cancel a job",
      "zh": "重试、继续或取消任务"
    },
    "summary": {
      "en": "Distinguish free recovery from a new generation before retrying a failed or cancelled job.",
      "zh": "重试失败或已取消的任务前，先区分免费恢复与重新生成。"
    },
    "before": [
      {
        "en": "Find the failed or cancelled job and read its error and saved outputs.",
        "zh": "找到失败或已取消的任务，查看报错信息以及已保存的成品。"
      },
      {
        "en": "Keep its original profile available; inspect Flow if submission is uncertain.",
        "zh": "保持原配置文件可用；如果无法确定是否已提交，请先在 Flow 中核查。"
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Inspect the problem row",
          "zh": "检查异常任务行"
        },
        "body": {
          "en": "Filter Queue to **Failed / cancelled**. Read the reason before acting; a network or download failure after Flow acceptance is not the same as a failure before submission.",
          "zh": "在队列中筛选**失败 / 已取消**，操作前先阅读原因；Flow 接收任务后出现的网络或下载失败，与提交前的失败完全不同。"
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Resume accepted unsaved work",
          "zh": "继续未保存完整的已接收任务"
        },
        "body": {
          "en": "Use **Download results again** when the job was accepted but not all available results were saved. It resumes monitoring/downloading the same Flow work with 0 additional credits, not a second generation. Keep the source profile/session intact.",
          "zh": "当任务已被接收但并非所有可用成品都已保存时，点击**重新下载成品**。该操作会继续跟踪并下载同一个 Flow 任务，额外消耗为 0 积分，不会发起第二次生成。请保持源配置文件及其登录会话完好。"
        }
      },
      {
        "title": {
          "en": "Retry a pre-submission failure",
          "zh": "重试提交前失败的任务"
        },
        "body": {
          "en": "If Flow did not accept the job and the row offers **Retry**, fix the reported cause first, then select it. The job returns to Queue and can submit a new generation that may cost credits. Do not confuse this with recovery of an already accepted result.",
          "zh": "如果 Flow 尚未接收任务且该行提供**重试**按钮，请先修复报错原因，再点击重试。任务会重新进入队列并可能提交一次消耗积分的新生成，不要将其与已接收成品的下载恢复混淆。"
        }
      },
      {
        "title": {
          "en": "Confirm a real regeneration",
          "zh": "确认真正的重新生成"
        },
        "body": {
          "en": "If Flow accepted the job and all its results were saved, the action is **Generate again…**. **Generate this job again?** asks permission to create a new generation that may cost credits again; cancel if you only wanted to reopen a saved file.",
          "zh": "如果 Flow 已接收任务且所有成品都已保存，操作按钮会显示为**重新生成…**。弹窗**要重新生成此任务吗？**是在请求你授权发起一次可能再次消耗积分的新生成；如果你只是想重新打开已保存的文件，请取消此弹窗。"
        },
        "shot": "queue-confirm"
      },
      {
        "title": {
          "en": "Check uncertain submissions in Flow",
          "zh": "在 Flow 中核查状态不确定的提交"
        },
        "body": {
          "en": "If the app cannot tell whether Flow accepted the click, it does not automatically submit again. Inspect the original project in Flow first; forcing retry requires the regeneration confirmation and may duplicate a paid generation.",
          "zh": "如果应用无法确定 Flow 是否成功接收了上次提交，它不会自动重发。请先在 Flow 中查看原项目；强制重试需要通过重新生成确认，并可能导致重复扣费生成。"
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Cancel without assuming a refund",
          "zh": "取消任务但不默认会自动退分"
        },
        "body": {
          "en": "Use **Cancel** on a queued or running job. Queued work is marked cancelled; running cancellation stops the local worker but cannot guarantee cancellation or a refund in Flow. Removing a job from the list hides its indexed Library results while keeping files on disk.",
          "zh": "对排队中或运行中的任务点击**取消**。排队中的任务会被标记为已取消；取消运行中的任务会停止本地执行流程，但无法保证 Flow 端同步中止或退还积分。从列表中移除任务会隐藏其在素材库索引中的条目，同时保留磁盘上的文件。"
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Recovery continues the same accepted work, or you explicitly approve a new generation and its possible cost.",
      "zh": "恢复操作会延续同一个已接收任务，或者由你明确批准一次新的生成及其可能产生的积分消耗。"
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is retry asking about credits?",
          "zh": "为什么点击重试会提示积分消耗？"
        },
        "a": {
          "en": "The job is uncertain or accepted and fully saved, so this can be a new generation. Inspect Flow and existing files before confirming.",
          "zh": "因为该任务状态不确定，或已被接收且全部保存，所以继续操作会发起新的生成。确认前请先检查 Flow 和本地已有文件。"
        }
      },
      {
        "q": {
          "en": "Why did a cancelled job still appear in Flow?",
          "zh": "为什么已取消的任务仍出现在 Flow 里？"
        },
        "a": {
          "en": "Local cancellation cannot retract a generation Flow already accepted. Check that original project instead of sending again.",
          "zh": "本地取消无法撤回 Flow 已经接收的生成请求。请直接查看原项目，不要再次发送。"
        }
      },
      {
        "q": {
          "en": "Will repeated download recovery create again?",
          "zh": "多次点击重新下载成品会触发重新生成吗？"
        },
        "a": {
          "en": "Recovery for accepted, incompletely saved work only resumes or downloads. If the action changes to Generate again…, stop and review the confirmation.",
          "zh": "针对已接收但未保存完整任务的恢复操作只会继续跟踪或下载。一旦按钮变成“重新生成…”，请停下来仔细阅读确认提示。"
        }
      }
    ],
    "related": [
      "queue-overview",
      "credits-and-cost",
      "open-in-flow"
    ],
    "appScreen": "queue",
    "updated": "2026-11-05",
    "chapter": "queue",
    "order": 4
  }
];
