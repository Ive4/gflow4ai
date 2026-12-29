import type { GuideArticle } from "../types";

export const QUEUE: GuideArticle[] = [
  {
    "slug": "queue-overview",
    "title": {
      "en": "Read and manage the Queue",
      "vi": "Đọc và quản lý Hàng chờ"
    },
    "summary": {
      "en": "Track stages, waiting reasons and completed outputs without submitting duplicate jobs.",
      "vi": "Theo dõi giai đoạn, lý do chờ và kết quả hoàn tất mà không gửi trùng việc."
    },
    "before": [
      {
        "en": "Submit a job from Studio or another supported entry point.",
        "vi": "Gửi một việc từ Studio hoặc điểm vào được hỗ trợ khác."
      },
      {
        "en": "Keep the app running while it processes and saves results.",
        "vi": "Giữ app chạy trong lúc xử lý và lưu kết quả."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Filter the job list",
          "vi": "Lọc danh sách việc"
        },
        "body": {
          "en": "Open **Queue**. Use **All**, **Running**, **Waiting**, **Failed / cancelled** or **Done**; Studio, batch, API and character-sync jobs share this list.",
          "vi": "Mở **Hàng chờ**. Dùng **Tất cả**, **Đang chạy**, **Chờ**, **Lỗi / huỷ** hoặc **Xong**; việc Studio, hàng loạt, API và đồng bộ nhân vật dùng chung danh sách này."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Read the current stage",
          "vi": "Đọc giai đoạn hiện tại"
        },
        "body": {
          "en": "Read each row’s stage and reason directly; there is no separate job-detail opener. Opening Flow/project, choosing settings, preparing assets and checking price precede submission; Flow generating and downloading follow it. The profile panel shows active work and last known balance.",
          "vi": "Đọc giai đoạn và lý do ngay trên từng dòng; không có nút mở trang chi tiết việc riêng. Mở Flow/dự án, chọn thiết lập, chuẩn bị tài nguyên và kiểm giá diễn ra trước khi gửi; Flow đang tạo và tải về diễn ra sau. Bảng hồ sơ cho biết việc đang chạy và số dư gần nhất."
        }
      },
      {
        "title": {
          "en": "Pause new dispatches",
          "vi": "Tạm dừng nhận việc mới"
        },
        "body": {
          "en": "Choose **Pause Queue** to stop starting new work. Running jobs continue; use **Resume Queue** when ready, rather than submitting the same prompts again.",
          "vi": "Chọn **Tạm dừng hàng chờ** để ngừng khởi chạy việc mới. Việc đang chạy tiếp tục; bấm **Chạy tiếp hàng chờ** khi sẵn sàng thay vì gửi lại câu lệnh."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Review problems before cleanup",
          "vi": "Kiểm tra lỗi trước khi dọn"
        },
        "body": {
          "en": "Use **Failed / cancelled** to inspect errors and recovery actions. A done job can have partial outputs if Flow failed to produce every requested copy; read the made/requested count instead of assuming a download is missing.",
          "vi": "Dùng **Lỗi / huỷ** để xem lỗi và thao tác khôi phục. Việc xong có thể chỉ có một phần kết quả nếu Flow không tạo đủ; đọc số bản đã tạo/yêu cầu thay vì cho rằng thiếu tải về."
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Clear finished entries carefully",
          "vi": "Dọn mục đã xong cẩn thận"
        },
        "body": {
          "en": "Choose **Clear finished jobs** and review the confirmation. It removes done, failed and cancelled jobs from Queue and their results from the Library list; files remain in the results folder on disk. Save any history you need before confirming.",
          "vi": "Chọn **Dọn việc đã xong** rồi đọc xác nhận. Thao tác bỏ việc xong, lỗi, đã hủy khỏi Hàng chờ và kết quả của chúng khỏi danh sách Thư viện; tệp vẫn ở thư mục kết quả trên đĩa. Giữ lại lịch sử cần dùng trước khi xác nhận."
        }
      }
    ],
    "success": {
      "en": "You can distinguish a waiting job, active generation, download and completed or failed entry.",
      "vi": "Bạn phân biệt được việc chờ, lượt đang tạo, đang tải và mục hoàn tất hoặc lỗi."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is my job waiting?",
          "vi": "Vì sao việc đang chờ?"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "vi": "Đọc lý do trong Hàng chờ: hồ sơ có thể đang bận, tạm dừng, nghỉ chờ hoặc không đủ credit theo ước tính. Bạn không cần gửi trùng."
        }
      },
      {
        "q": {
          "en": "Did cleanup delete my files?",
          "vi": "Dọn danh sách có xóa tệp không?"
        },
        "a": {
          "en": "No. Browse the results folder in Windows; removed job results no longer appear in the app’s Library index.",
          "vi": "Không. Mở thư mục kết quả trong Windows; kết quả của việc bị bỏ không còn trong chỉ mục Thư viện của app."
        }
      },
      {
        "q": {
          "en": "Did pause cancel Flow?",
          "vi": "Tạm dừng có hủy Flow không?"
        },
        "a": {
          "en": "No. Queue pause only prevents new dispatches; running jobs are allowed to finish.",
          "vi": "Không. Tạm dừng hàng chờ chỉ ngăn khởi chạy mới; việc đang chạy vẫn được hoàn tất."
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
      "vi": "Đặt số việc cùng lúc mỗi hồ sơ"
    },
    "summary": {
      "en": "Use the per-profile ceiling safely with qualified Close Chrome jobs.",
      "vi": "Dùng giới hạn mỗi hồ sơ an toàn với việc đủ điều kiện Tắt Chrome."
    },
    "before": [
      {
        "en": "Have working profiles and a small test workload.",
        "vi": "Có hồ sơ hoạt động tốt và lượng việc nhỏ để thử."
      },
      {
        "en": "Read the automation waiting-mode settings before raising concurrency.",
        "vi": "Đọc thiết lập cách chờ ở phần tự động trước khi tăng số việc."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open automation settings",
          "vi": "Mở thiết lập tự động"
        },
        "body": {
          "en": "Open Settings and its automation tab. Find **Jobs at once per profile**; its default is 1 and range is 1–4, not a guarantee that four jobs will run.",
          "vi": "Mở Cài đặt và tab tự động. Tìm **Việc cùng lúc mỗi hồ sơ**; mặc định là 1, phạm vi 1–4, không bảo đảm luôn chạy bốn việc."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Choose Close Chrome waiting",
          "vi": "Chọn chờ bằng Tắt Chrome"
        },
        "body": {
          "en": "Select **Close Chrome** for waiting to enable multiple jobs per profile. Other waiting modes keep one job per profile even with a higher saved ceiling.",
          "vi": "Chọn **Tắt Chrome** khi chờ để cho phép nhiều việc mỗi hồ sơ. Các cách chờ khác vẫn giữ một việc mỗi hồ sơ dù đã lưu giới hạn cao hơn."
        }
      },
      {
        "title": {
          "en": "Increase gradually",
          "vi": "Tăng dần giới hạn"
        },
        "body": {
          "en": "Try 2 before raising further. A profile can receive more work only after its accepted jobs are safely waiting with Chrome closed; reopening Chrome suppresses extra dispatches. Unqualified job types fall back to a supported waiting mode.",
          "vi": "Thử 2 trước khi tăng thêm. Hồ sơ chỉ nhận thêm việc khi các việc đã được Flow nhận đang chờ an toàn với Chrome đã tắt; mở lại Chrome ngăn nhận thêm. Loại việc chưa đủ điều kiện quay về cách chờ được hỗ trợ."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Inspect actual assignments",
          "vi": "Kiểm tra phân công thực tế"
        },
        "body": {
          "en": "Send a small batch and watch Queue rows rather than only the single active-worker display in the profile sidebar. The runner fills eligible accounts first; the global concurrency cap counts jobs, and credit/hold checks still apply. Uploaded edits are not live-qualified for Close Chrome.",
          "vi": "Gửi nhóm nhỏ và xem từng dòng Hàng chờ thay vì chỉ ô một worker đang hoạt động ở bảng hồ sơ. Bộ chạy ưu tiên lấp hồ sơ hợp lệ trước; trần cùng lúc toàn cục tính theo việc, kiểm credit/tạm giữ vẫn áp dụng. Sửa video tải lên chưa được xác minh trực tiếp để bật Tắt Chrome."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Queue assignments stay within the global limit and the safe per-profile ceiling.",
      "vi": "Phân công Hàng chờ nằm trong trần toàn cục và giới hạn an toàn mỗi hồ sơ."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does the setting stay disabled?",
          "vi": "Vì sao thiết lập bị khóa?"
        },
        "a": {
          "en": "Select Close Chrome as the waiting mode. Other modes only permit one job per profile.",
          "vi": "Chọn Tắt Chrome khi chờ. Cách chờ khác chỉ cho một việc mỗi hồ sơ."
        }
      },
      {
        "q": {
          "en": "Why is there still only one job?",
          "vi": "Vì sao vẫn chỉ có một việc?"
        },
        "a": {
          "en": "The job may be unqualified, Chrome may have reopened, or the profile may still be preparing/submitting. The ceiling never forces unsafe overlap.",
          "vi": "Việc có thể chưa đủ điều kiện, Chrome đã mở lại hoặc hồ sơ còn chuẩn bị/gửi. Giới hạn không ép chạy chồng thiếu an toàn."
        }
      },
      {
        "q": {
          "en": "Why is my job waiting?",
          "vi": "Vì sao việc đang chờ?"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "vi": "Đọc lý do trong Hàng chờ: hồ sơ có thể đang bận, tạm dừng, nghỉ chờ hoặc không đủ credit theo ước tính. Bạn không cần gửi trùng."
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
      "vi": "Chọn hồ sơ và hiểu luân phiên"
    },
    "summary": {
      "en": "Control the eligible profile pool and understand why a job selects or waits for an account.",
      "vi": "Chọn nhóm hồ sơ hợp lệ và hiểu vì sao việc chọn hoặc chờ một tài khoản."
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "vi": "Thêm hồ sơ Google và hoàn tất đăng nhập Google."
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "vi": "Chuẩn bị câu lệnh và kiểm tra hồ sơ được chọn có thể nhận việc."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the profile chooser",
          "vi": "Mở chọn hồ sơ"
        },
        "body": {
          "en": "In Studio open **Profiles to use** using the profile icon. Automatic selection uses the available pool; choose specific profiles to restrict who may receive the job.",
          "vi": "Trong Studio, mở **Hồ sơ chạy** bằng biểu tượng hồ sơ. Tự chọn dùng nhóm hồ sơ hiện có; chọn hồ sơ cụ thể để giới hạn ai được nhận việc."
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Review batch distribution",
          "vi": "Kiểm tra cách chia hàng loạt"
        },
        "body": {
          "en": "Enable the multiple-prompts mode when sending one prompt per line, up to 200 prompts. Sharing prompts across the pool creates one job per prompt; asking every selected profile to run every prompt creates pinned jobs for those profiles. Review the expanded total estimate.",
          "vi": "Bật chế độ nhiều câu lệnh khi gửi mỗi dòng một câu, tối đa 200 câu. Chia trong nhóm tạo một việc mỗi câu; cho mỗi hồ sơ đã chọn chạy mọi câu tạo việc ghim vào từng hồ sơ. Kiểm tra tổng ước tính đã tăng."
        }
      },
      {
        "title": {
          "en": "Understand account ranking",
          "vi": "Hiểu thứ tự ưu tiên"
        },
        "body": {
          "en": "For an ordinary pooled job, an eligible profile with all required characters ready ranks first, then higher fresh balance, then longer idle time. Unknown/stale balance does not automatically block scheduling; the app can reread it. Rotation is not fixed round-robin.",
          "vi": "Với việc thường trong nhóm, hồ sơ hợp lệ có đủ nhân vật sẵn sàng được ưu tiên trước, rồi số dư còn mới cao hơn, rồi thời gian rảnh lâu hơn. Số dư chưa rõ/cũ không tự chặn xếp việc; app có thể đọc lại. Luân phiên không phải vòng tròn cố định."
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Read pinned and blocked reasons",
          "vi": "Đọc lý do ghim và chặn"
        },
        "body": {
          "en": "Flow-source extend/edit/upscale stay on the original profile and project. Uploaded local edits use the selected pool instead. Read Queue reasons for busy profiles, holds, cooldowns, caps or insufficient known balance; a blocked job does not block every later job.",
          "vi": "Kéo dài/sửa/nâng nguồn Flow ở nguyên hồ sơ và dự án gốc. Sửa video tải từ máy dùng nhóm đã chọn. Đọc lý do Hàng chờ về bận, tạm giữ, nghỉ chờ, trần hoặc số dư đã biết không đủ; một việc bị chặn không ngăn mọi việc phía sau."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Each job runs only on an eligible account, or shows why it must wait.",
      "vi": "Mỗi việc chỉ chạy trên tài khoản hợp lệ hoặc hiển thị lý do phải chờ."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is my job waiting?",
          "vi": "Vì sao việc đang chờ?"
        },
        "a": {
          "en": "Read its reason in Queue: the profile may be busy, paused, cooling down or unable to cover the estimate. Do not submit a duplicate.",
          "vi": "Đọc lý do trong Hàng chờ: hồ sơ có thể đang bận, tạm dừng, nghỉ chờ hoặc không đủ credit theo ước tính. Bạn không cần gửi trùng."
        }
      },
      {
        "q": {
          "en": "Why wasn’t the richest profile picked?",
          "vi": "Vì sao không chọn hồ sơ nhiều credit nhất?"
        },
        "a": {
          "en": "Character readiness is ranked first, and the profile must also be in the selected pool, free and unblocked.",
          "vi": "Nhân vật sẵn sàng được ưu tiên trước; hồ sơ cũng phải thuộc nhóm đã chọn, rảnh và không bị chặn."
        }
      },
      {
        "q": {
          "en": "Can I rotate a source video to another account?",
          "vi": "Có chuyển video nguồn sang tài khoản khác không?"
        },
        "a": {
          "en": "No. Flow-source follow-ups require the original profile/project. Upload editing is a separate workflow, not a transfer of Flow ownership.",
          "vi": "Không. Việc tiếp nối nguồn Flow cần hồ sơ/dự án gốc. Sửa tải lên là quy trình khác, không chuyển quyền sở hữu nguồn Flow."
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
      "vi": "Thử lại, tiếp tục hoặc hủy việc"
    },
    "summary": {
      "en": "Distinguish free recovery from a new generation before retrying a failed or cancelled job.",
      "vi": "Phân biệt khôi phục miễn phí và tạo mới trước khi thử lại việc lỗi hoặc đã hủy."
    },
    "before": [
      {
        "en": "Find the failed or cancelled job and read its error and saved outputs.",
        "vi": "Tìm việc lỗi hoặc đã hủy rồi đọc lỗi và kết quả đã lưu."
      },
      {
        "en": "Keep its original profile available; inspect Flow if submission is uncertain.",
        "vi": "Giữ hồ sơ gốc hoạt động; kiểm tra Flow nếu chưa chắc việc đã gửi."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Inspect the problem row",
          "vi": "Xem dòng việc lỗi"
        },
        "body": {
          "en": "Filter Queue to **Failed / cancelled**. Read the reason before acting; a network or download failure after Flow acceptance is not the same as a failure before submission.",
          "vi": "Lọc Hàng chờ sang **Lỗi / huỷ**. Đọc lý do trước khi thao tác; lỗi mạng hoặc tải sau khi Flow nhận không giống lỗi trước khi gửi."
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Resume accepted unsaved work",
          "vi": "Tiếp tục việc đã nhận chưa lưu đủ"
        },
        "body": {
          "en": "Use **Download results again** when the job was accepted but not all available results were saved. It resumes monitoring/downloading the same Flow work with 0 additional credits, not a second generation. Keep the source profile/session intact.",
          "vi": "Dùng **Tải lại kết quả** khi việc đã được nhận nhưng chưa lưu hết kết quả có sẵn. Thao tác tiếp tục theo dõi/tải cùng việc Flow với 0 credit thêm, không tạo lượt thứ hai. Giữ nguyên hồ sơ/phiên nguồn."
        }
      },
      {
        "title": {
          "en": "Retry a pre-submission failure",
          "vi": "Thử lại lỗi trước khi gửi"
        },
        "body": {
          "en": "If Flow did not accept the job and the row offers **Retry**, fix the reported cause first, then select it. The job returns to Queue and can submit a new generation that may cost credits. Do not confuse this with recovery of an already accepted result.",
          "vi": "Nếu Flow chưa nhận việc và dòng có **Thử lại**, hãy sửa nguyên nhân được báo rồi bấm nút đó. Việc trở lại Hàng chờ và có thể gửi lượt tạo mới tốn credit. Đừng nhầm với khôi phục kết quả đã được nhận."
        }
      },
      {
        "title": {
          "en": "Confirm a real regeneration",
          "vi": "Xác nhận khi thực sự tạo lại"
        },
        "body": {
          "en": "If Flow accepted the job and all its results were saved, the action is **Generate again…**. **Generate this job again?** asks permission to create a new generation that may cost credits again; cancel if you only wanted to reopen a saved file.",
          "vi": "Nếu Flow đã nhận và mọi kết quả đã lưu, thao tác là **Tạo lại…**. **Tạo lại việc này?** xin phép tạo lượt mới có thể tốn credit lần nữa; bỏ qua nếu bạn chỉ muốn mở lại tệp đã lưu."
        },
        "shot": "queue-confirm"
      },
      {
        "title": {
          "en": "Check uncertain submissions in Flow",
          "vi": "Kiểm tra lượt gửi chưa chắc trong Flow"
        },
        "body": {
          "en": "If the app cannot tell whether Flow accepted the click, it does not automatically submit again. Inspect the original project in Flow first; forcing retry requires the regeneration confirmation and may duplicate a paid generation.",
          "vi": "Nếu app không biết chắc Flow đã nhận lần bấm hay chưa, app không tự gửi lại. Kiểm tra dự án gốc trong Flow trước; ép thử lại cần xác nhận tạo lại và có thể tạo trùng lượt trả phí."
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Cancel without assuming a refund",
          "vi": "Hủy nhưng không mặc định hoàn tiền"
        },
        "body": {
          "en": "Use **Cancel** on a queued or running job. Queued work is marked cancelled; running cancellation stops the local worker but cannot guarantee cancellation or a refund in Flow. Removing a job from the list hides its indexed Library results while keeping files on disk.",
          "vi": "Bấm **Huỷ** trên việc chờ hoặc đang chạy. Việc chờ được đánh dấu đã hủy; hủy việc chạy dừng worker cục bộ nhưng không bảo đảm Flow hủy hay hoàn tiền. Bỏ việc khỏi danh sách ẩn kết quả trong chỉ mục Thư viện nhưng giữ tệp trên đĩa."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "Recovery continues the same accepted work, or you explicitly approve a new generation and its possible cost.",
      "vi": "Khôi phục tiếp tục cùng việc đã nhận, hoặc bạn chủ động duyệt lượt tạo mới và chi phí có thể phát sinh."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is retry asking about credits?",
          "vi": "Vì sao thử lại hỏi về credit?"
        },
        "a": {
          "en": "The job is uncertain or accepted and fully saved, so this can be a new generation. Inspect Flow and existing files before confirming.",
          "vi": "Việc chưa chắc đã gửi hoặc đã nhận và lưu đủ nên có thể tạo lượt mới. Kiểm tra Flow và tệp hiện có trước khi xác nhận."
        }
      },
      {
        "q": {
          "en": "Why did a cancelled job still appear in Flow?",
          "vi": "Vì sao việc đã hủy vẫn có trong Flow?"
        },
        "a": {
          "en": "Local cancellation cannot retract a generation Flow already accepted. Check that original project instead of sending again.",
          "vi": "Hủy trên máy không rút lại được lượt Flow đã nhận. Kiểm tra dự án gốc thay vì gửi lại."
        }
      },
      {
        "q": {
          "en": "Will repeated download recovery create again?",
          "vi": "Tải lại nhiều lần có tạo lại không?"
        },
        "a": {
          "en": "Recovery for accepted, incompletely saved work only resumes or downloads. If the action changes to Generate again…, stop and review the confirmation.",
          "vi": "Khôi phục việc đã nhận chưa lưu đủ chỉ tiếp tục hoặc tải. Nếu thao tác đổi sang Tạo lại…, hãy dừng và đọc xác nhận."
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
