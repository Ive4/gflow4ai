import type { GuideArticle } from "../types";

export const HELP: GuideArticle[] = [
  {
    "slug": "troubleshooting",
    "chapter": "help",
    "order": 1,
    "title": {
      "en": "Troubleshoot without duplicate work",
      "vi": "Xử lý lỗi mà không tạo trùng"
    },
    "summary": {
      "en": "Find the failing stage before changing profiles or resubmitting an accepted job.",
      "vi": "Tìm đúng giai đoạn lỗi trước khi đổi hồ sơ hoặc gửi lại việc đã nhận."
    },
    "before": [
      {
        "en": "Keep the original job and profile identifiable.",
        "vi": "Xác định được việc và hồ sơ gốc."
      },
      {
        "en": "Record the visible error without exposing passwords, cookies, or API keys.",
        "vi": "Ghi thông báo lỗi nhưng không lộ mật khẩu, cookie hay khóa API."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check app and browser first",
          "vi": "Kiểm tra app và trình duyệt trước"
        },
        "body": {
          "en": "If the app will not open, verify that the whole portable ZIP was extracted and launch `FlowStudio.exe` outside the ZIP. Review [installation](/docs/install) for unsigned-package warnings.\n\nIf the app opens but Chrome does not, inspect **Settings → Chrome → Browser** and select **Choose chrome.exe** if needed.\n\nIf the open-browser limit is reached, close an idle profile or adjust the 1–24 limit in Chrome settings. If creation reports “Profile created, but Chrome couldn't open”, repair the existing card; do not add it again.",
          "vi": "Nếu app không mở, kiểm tra đã giải nén toàn bộ ZIP và chạy `FlowStudio.exe` bên ngoài ZIP. Xem [cài đặt](/docs/install) về cảnh báo gói chưa ký số.\n\nNếu app mở nhưng Chrome không mở, kiểm tra **Cài đặt → Chrome → Trình duyệt** và dùng **Chọn chrome.exe** nếu cần.\n\nNếu chạm giới hạn trình duyệt mở, bạn đóng hồ sơ rảnh hoặc chỉnh giới hạn 1–24 trong cài đặt Chrome. Nếu thấy “Đã tạo hồ sơ nhưng chưa mở được Chrome”, bạn sửa thẻ đã có, không thêm lại."
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Separate network and account checks",
          "vi": "Tách lỗi mạng khỏi tài khoản"
        },
        "body": {
          "en": "On the original profile, use More actions → Check proxy, Check Google session and, for controlled running Chrome, Check identity. Compare the IP and time/language report rather than removing a required proxy just to suppress its error. Finish Google MFA or CAPTCHA yourself.\n\nA 401/403 while reading accepted-job status alone does not prove a broken proxy or Google logout: the app returns to Flow to track that job. If Google actually asks you to sign in again in Chrome, complete sign-in there.",
          "vi": "Trên đúng hồ sơ, bạn dùng Thêm thao tác → Kiểm proxy, Kiểm phiên Google và Kiểm danh tính khi Chrome có điều khiển đang chạy. So IP và báo cáo giờ/ngôn ngữ thay vì bỏ proxy bắt buộc chỉ để hết báo lỗi. Bạn tự hoàn tất MFA hoặc CAPTCHA của Google.\n\nRiêng lỗi 401/403 khi đọc trạng thái việc đã nhận không chứng minh proxy hỏng hay Google đã đăng xuất: app quay về Flow để theo dõi việc đó. Nếu Google thật sự yêu cầu đăng nhập lại trong Chrome, bạn hoàn tất tại đó."
        },
        "shot": "profile-menu"
      },
      {
        "title": {
          "en": "Read Queue before retrying",
          "vi": "Đọc hàng chờ trước khi thử lại"
        },
        "body": {
          "en": "Find the job in [Queue](/docs/queue-overview) and read its reason. A queued job may be waiting for a profile, credit cap, concurrency slot, or an open Chrome when auto-start is off.\n\nFor an accepted job, inspect or recover the original result before using [retry or cancel](/docs/retry-cancel). A tracking deadline does not establish that Flow failed.\n\nClosing Chrome is not the same as cancelling a job. For accepted but not fully saved work, recovery resumes/downloads with no new generation credit. If every accepted output was already saved, Generate again… asks for confirmation and may cost credits again; read the dialog before proceeding.",
          "vi": "Tìm việc trong [hàng chờ](/docs/queue-overview) và đọc lý do. Việc có thể chờ hồ sơ, trần credit, suất chạy đồng thời hoặc Chrome đang mở nếu tắt tự mở.\n\nVới việc đã nhận, kiểm tra hoặc phục hồi kết quả gốc trước khi [thử lại hay hủy](/docs/retry-cancel). Hết thời gian theo dõi không khẳng định Flow đã tạo thất bại.\n\nĐóng Chrome không đồng nghĩa huỷ việc. Việc đã nhận nhưng chưa lưu hết được tiếp tục/tải mà không tốn credit tạo mới. Nếu mọi kết quả đã nhận đều lưu xong, Tạo lại… hỏi xác nhận và có thể tốn credit lần nữa; bạn đọc hộp thoại trước khi tiếp tục."
        },
        "shot": "queue-problems"
      },
      {
        "title": {
          "en": "Check outputs and collect a safe report",
          "vi": "Kiểm tra đầu ra và chuẩn bị báo lỗi an toàn"
        },
        "body": {
          "en": "Inspect [Library](/docs/library-browse) and the actual **Save folder**. Distinguish generation failure from download failure; reopening the original Flow project can help inspect what already exists.\n\nWhen asking for help, include the app version, operation/model, approximate time, visible message, and whether Flow accepted the job. Remove proxy passwords, Google credentials, cookies, and API keys from screenshots.",
          "vi": "Kiểm tra [thư viện](/docs/library-browse) và **Thư mục kết quả** thực tế. Phân biệt lỗi tạo với lỗi tải; mở lại dự án Flow gốc giúp kiểm tra nội dung đã có.\n\nKhi nhờ hỗ trợ, gửi phiên bản app, thao tác/model, thời điểm gần đúng, thông báo và việc Flow đã nhận hay chưa. Che mật khẩu proxy, thông tin Google, cookie và khóa API trong ảnh chụp."
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Share only a redacted log excerpt",
          "vi": "Chỉ chia sẻ trích đoạn nhật ký đã che"
        },
        "body": {
          "en": "Open the data folder from Settings → General and inspect `logs/main.log`; logging rotates at 2 MB with two backups. Share only the relevant redacted lines around the failure, with version, time and job context. Never upload the whole database, Chrome cookie folder, API keys or a full profile backup.",
          "vi": "Bạn mở thư mục dữ liệu từ Cài đặt → Chung rồi xem `logs/main.log`; nhật ký xoay vòng ở 2 MB với hai bản lưu. Chỉ chia sẻ các dòng liên quan đã che thông tin quanh lỗi, kèm phiên bản, thời gian và ngữ cảnh việc. Không tải lên toàn bộ cơ sở dữ liệu, thư mục cookie Chrome, khoá API hay bản sao hồ sơ."
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "You have isolated the failing stage and a safe next action without blindly submitting the same work again.",
      "vi": "Bạn xác định được giai đoạn lỗi và bước tiếp theo an toàn, không gửi lại cùng việc một cách mù quáng."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Can I continue if the proxy fails?",
          "vi": "Proxy lỗi thì có tiếp tục được không?"
        },
        "a": {
          "en": "Repair or check the configured proxy first. The app does not silently switch a proxy profile to your real IP.",
          "vi": "Hãy kiểm tra hoặc sửa proxy đã cấu hình trước. App không âm thầm chuyển hồ sơ dùng proxy sang IP thật của bạn."
        }
      },
      {
        "q": {
          "en": "Chrome closed while Flow was working. Did the app crash?",
          "vi": "Chrome đóng khi Flow đang làm, app có bị lỗi không?"
        },
        "a": {
          "en": "Check the waiting mode. **Close Chrome** intentionally closes eligible app-managed browsers after acceptance and valid status checks. Follow the same Queue entry.",
          "vi": "Kiểm tra chế độ chờ. **Tắt Chrome** chủ động đóng trình duyệt đủ điều kiện do app quản lý sau khi nhận việc và kiểm tra trạng thái đạt. Theo dõi cùng mục hàng chờ."
        }
      },
      {
        "q": {
          "en": "Should I resend when downloads fail?",
          "vi": "Tải lỗi có nên gửi tạo lại không?"
        },
        "a": {
          "en": "First inspect the accepted job and its original Flow result. Download recovery can use the original profile; creating again is a separate request and can consume credits.",
          "vi": "Trước tiên kiểm tra việc đã nhận và kết quả Flow gốc. Phục hồi tải có thể dùng hồ sơ gốc; tạo lại là yêu cầu khác và có thể tốn credit."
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
      "vi": "Câu hỏi thường gặp"
    },
    "summary": {
      "en": "Review the account, billing, storage, and automation boundaries before using the app.",
      "vi": "Nắm ranh giới tài khoản, chi phí, lưu trữ và tự động hóa trước khi dùng app."
    },
    "before": [
      {
        "en": "Use a Windows x64 PC with internet access.",
        "vi": "Dùng máy Windows x64 có kết nối internet."
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "vi": "Cài Google Chrome và chuẩn bị tài khoản Google của bạn có quyền dùng Flow."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Understand who provides generation",
          "vi": "Hiểu bên cung cấp việc tạo"
        },
        "body": {
          "en": "Google Flow generates results using your own Google account. GFlow4AI operates Flow through Chrome; it does not grant Google access, credits, or exemptions from account checks.\n\nThere is no separate Flow Studio account to sign in to.\n\nA likely signed-in profile is a cookie-based hint, not proof of Flow eligibility. Open Flow in that profile to check the actual account.",
          "vi": "Google Flow tạo kết quả bằng tài khoản Google của bạn. GFlow4AI thao tác Flow qua Chrome, không cấp quyền Google, credit hay miễn kiểm tra tài khoản.\n\nKhông có tài khoản Flow Studio riêng để đăng nhập.\n\nHồ sơ có vẻ đã đăng nhập là dấu hiệu từ cookie, không chứng minh đủ điều kiện dùng Flow. Bạn mở Flow trong đúng hồ sơ để kiểm tra tài khoản thật."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Read costs before scaling up",
          "vi": "Đọc chi phí trước khi tăng khối lượng"
        },
        "body": {
          "en": "Model, operation, and output count matter. The app reads Flow’s displayed creation price before submission and applies local caps; those caps do not replace Google’s balance or policies.\n\nReview [credit and cost](/docs/credits-and-cost) and test a small request before increasing concurrency.",
          "vi": "Model, thao tác và số đầu ra đều quan trọng. App đọc giá tạo Flow hiển thị trước khi gửi và áp dụng trần cục bộ; trần này không thay số dư hay chính sách Google.\n\nXem [credit và chi phí](/docs/credits-and-cost), thử yêu cầu nhỏ trước khi tăng mức đồng thời."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Know what stays on the PC",
          "vi": "Biết dữ liệu nào ở trên máy"
        },
        "body": {
          "en": "App settings, profile data, and local records are kept on this PC; output files use the results folder. Google sign-in and Flow work still need internet access.\n\nUse [safety and data](/docs/safety-and-data) before sharing files or backups. Keeping local data does not make cookies or API keys safe to publish.\n\nThe portable executable, app data and result files occupy separate folders. In a new profile form choose a proxy explicitly or No proxy for the machine network; an empty proxy entry is not direct mode.",
          "vi": "Cài đặt, dữ liệu hồ sơ và bản ghi cục bộ ở trên PC; đầu ra nằm trong thư mục kết quả. Đăng nhập Google và làm việc với Flow vẫn cần internet.\n\nXem [an toàn và dữ liệu](/docs/safety-and-data) trước khi chia sẻ tệp hoặc bản sao lưu. Lưu cục bộ không có nghĩa có thể công khai cookie hay khóa API.\n\nTệp chạy portable, dữ liệu app và tệp kết quả ở các thư mục riêng. Trong biểu mẫu hồ sơ mới, bạn chọn proxy rõ ràng hoặc Không dùng proxy để dùng mạng máy; để trống địa chỉ proxy không phải chế độ trực tiếp."
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Choose manual work or agent access",
          "vi": "Chọn thao tác trực tiếp hoặc agent"
        },
        "body": {
          "en": "You can work in Studio without configuring an agent. Local MCP and REST are optional and use API keys for client access.\n\nStart with [Connect an agent](/docs/connect-overview) only when you need it, set appropriate limits, and keep the desktop app available for local work.",
          "vi": "Bạn dùng Studio mà không cần cấu hình agent. MCP và REST cục bộ là tùy chọn, dùng khóa API để client truy cập.\n\nChỉ bắt đầu [kết nối agent](/docs/connect-overview) khi cần, đặt giới hạn phù hợp và giữ app desktop sẵn sàng cho công việc cục bộ."
        },
        "shot": "settings-api"
      }
    ],
    "success": {
      "en": "You understand the account and network requirements and can choose the appropriate guide for your next task.",
      "vi": "Bạn hiểu yêu cầu tài khoản, mạng và chọn được hướng dẫn phù hợp cho việc tiếp theo."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Can I use the website preview to create with my account?",
          "vi": "Có thể dùng bản xem trước web để tạo bằng tài khoản của tôi không?"
        },
        "a": {
          "en": "The web preview displays sample data. Use the Windows desktop app for real profiles and work.",
          "vi": "Bản xem trước web hiển thị dữ liệu mẫu. Dùng app Windows desktop cho hồ sơ và công việc thật."
        }
      },
      {
        "q": {
          "en": "Can several accounts be used?",
          "vi": "Có thể dùng nhiều tài khoản không?"
        },
        "a": {
          "en": "Profiles provide separate Chrome data and optional proxies. Each still needs its own Google sign-in and Flow access; rotation does not bypass account restrictions.",
          "vi": "Hồ sơ có dữ liệu Chrome riêng và proxy tùy chọn. Mỗi hồ sơ vẫn cần đăng nhập Google và quyền Flow riêng; xoay vòng không vượt hạn chế tài khoản."
        }
      },
      {
        "q": {
          "en": "Does closing Chrome always cancel a video?",
          "vi": "Đóng Chrome có luôn hủy video không?"
        },
        "a": {
          "en": "No. Qualified accepted jobs can be tracked with Chrome closed. Use the app’s waiting mode and job status rather than manually closing browsers during submission.",
          "vi": "Không. Việc đủ điều kiện đã nhận có thể được theo dõi khi tắt Chrome. Dùng chế độ chờ và trạng thái việc trong app thay vì tự đóng trình duyệt lúc đang gửi."
        }
      },
      {
        "q": {
          "en": "Are updates automatic?",
          "vi": "App có tự cập nhật không?"
        },
        "a": {
          "en": "The portable public package does not auto-update. Back up data and results, close the app, then replace the program files.",
          "vi": "Gói portable công khai không tự cập nhật. Sao lưu dữ liệu và kết quả, đóng app rồi thay tệp chương trình."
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
