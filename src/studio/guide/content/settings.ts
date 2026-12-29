import type { GuideArticle } from "../types";

export const SETTINGS: GuideArticle[] = [
  {
    "slug": "settings-overview",
    "chapter": "settings",
    "order": 1,
    "title": {
      "en": "Review settings",
      "vi": "Kiểm tra cài đặt"
    },
    "summary": {
      "en": "Locate browser, automation, storage, and agent settings before running batches.",
      "vi": "Tìm cài đặt trình duyệt, tự động hóa, lưu trữ và agent trước khi chạy hàng loạt."
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "vi": "Mở app desktop, không dùng bản xem trước trên web với dữ liệu mẫu."
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "vi": "Xác định tài khoản Google và đường mạng bạn muốn dùng cho hồ sơ này."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Review general settings",
          "vi": "Kiểm tra cài đặt chung"
        },
        "body": {
          "en": "Open **Settings → General**. **Live previews** controls thumbnail refresh; less frequent capture reduces capture work. **Frosted glass** offers **Full**, **Light**, and **Flat**; the lighter choices suit virtual machines or RDP.\n\nUnder **Data and security**, inspect vault availability and use **Open folder** to locate app data.\n\nChanges save immediately; there is no global Save button. Language defaults to Vietnamese and changes only the app interface, not websites or Chrome. When the settings tabs are focused, use Left/Right, Home or End to select tabs; turning thumbnail refresh off does not disconnect the app.",
          "vi": "Mở **Cài đặt → Chung**. **Hình xem trực tiếp** điều chỉnh tần suất ảnh xem; chụp thưa giảm công việc chụp. **Hiệu ứng kính** có **Đầy đủ**, **Nhẹ** và **Phẳng**; lựa chọn nhẹ phù hợp máy ảo hoặc RDP.\n\nTrong **Dữ liệu và an toàn**, kiểm tra kho khóa và dùng **Mở thư mục** để tìm dữ liệu app.\n\nThay đổi lưu ngay, không có nút lưu chung. Ngôn ngữ mặc định là tiếng Việt và chỉ đổi giao diện app, không đổi website hay Chrome. Khi tiêu điểm ở tab cài đặt, bạn dùng Trái/Phải, Home hoặc End để chọn tab; tắt cập nhật hình không ngắt kết nối app."
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Review Chrome behavior",
          "vi": "Kiểm tra hành vi Chrome"
        },
        "body": {
          "en": "In **Chrome**, check browser detection, **Sign in to Google with**, and **Keep working Chrome inside the app**. Plain sign-in always opens visibly; controlled Chrome can be kept out of the way.\n\n**Maximum open at once** limits open Chrome instances. It is different from the number of profiles creating concurrently.\n\nOpen Chrome is limited to 1–24. This is separate from the 1–20 profiles generating at once. Plain sign-in remains visible even if working Chrome is kept inside the app.",
          "vi": "Trong **Chrome**, kiểm tra nhận diện trình duyệt, **Đăng nhập Google bằng** và **Chrome làm việc chạy gọn trong app**. Chrome thường để đăng nhập luôn hiện cửa sổ; Chrome có điều khiển có thể chạy gọn.\n\n**Mở cùng lúc tối đa** giới hạn số Chrome mở. Đây không phải số hồ sơ cùng tạo.\n\nSố Chrome mở cùng lúc giới hạn 1–24, khác với 1–20 hồ sơ tạo cùng lúc. Chrome thường để đăng nhập vẫn hiện ra ngoài dù Chrome làm việc được giữ gọn trong app."
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Review automation safeguards",
          "vi": "Kiểm tra hàng rào tự động hóa"
        },
        "body": {
          "en": "In **Automation**, review:\n- **Credits cap per job** and **Daily credits cap (per profile)**.\n- **Profiles generating at once** and **Jobs at once per profile**.\n- **Pause between jobs** and **Open Chrome automatically when needed**.\n- **Agree to Flow's image-rights question automatically** (on by default): when an input image is uploaded and Flow asks whether you have the rights to it, the app agrees for you in any Flow language. Only use images you have the rights to; turn it off to answer yourself.\n- **Close Chrome after its work** (15 seconds by default) and **Close unused Chrome** (10 minutes by default): a profile with no running or waiting jobs has its Chrome closed to free memory, and the app reopens it when new work arrives. Chrome is not closed while you view its screen or after you take it out.\n\nA daily cap of 0 means no daily app cap. Per-profile parallel jobs apply only with **Close Chrome**. Start conservatively and see [jobs per profile](/docs/jobs-per-profile).\n\nThe per-job cap accepts 0–1000 credits and the daily per-profile cap 0–100000, using this computer’s calendar day. Only the daily zero explicitly means unlimited. Jobs per profile is 1–4 with closed waiting; otherwise one. Items per working project is 10–200: the app starts a new project daily or sooner at the item limit. Pause choices are 5, 10, 20 or 40 seconds with ±20% variation.",
          "vi": "Trong **Tạo tự động**, kiểm tra:\n- **Trần credit mỗi việc** và **Trần credit mỗi ngày (mỗi hồ sơ)**.\n- **Hồ sơ tạo cùng lúc** và **Việc cùng lúc mỗi hồ sơ**.\n- **Nghỉ giữa hai việc** và **Tự mở Chrome khi tới lượt**.\n- **Tự đồng ý quyền dùng ảnh khi Flow hỏi** (mặc định bật): khi tải ảnh đầu vào mà Flow hỏi anh có quyền dùng ảnh không, app bấm đồng ý thay anh, Flow hiện ngôn ngữ nào cũng được. Chỉ dùng ảnh anh có quyền; tắt đi nếu muốn tự trả lời.\n- **Tắt Chrome sau khi xong việc** (mặc định 15 giây) và **Tắt Chrome để không** (mặc định 10 phút): hồ sơ hết việc đang chạy và đang chờ thì app đóng Chrome của hồ sơ đó cho nhẹ máy, có việc mới thì tự mở lại. Chrome không bị đóng khi anh đang xem màn hình hoặc đã lấy Chrome ra.\n\nTrần ngày bằng 0 nghĩa là không đặt trần ngày trong app. Nhiều việc trên một hồ sơ chỉ áp dụng với **Tắt Chrome**. Bắt đầu thận trọng và xem [việc mỗi hồ sơ](/docs/jobs-per-profile).\n\nTrần mỗi việc nhận 0–1000 credit, trần mỗi ngày mỗi hồ sơ nhận 0–100000 theo ngày trên máy. Chỉ giá trị 0 của trần ngày được xác định là không giới hạn. Mỗi hồ sơ có 1–4 việc khi chờ tắt Chrome, còn lại một việc. Mục mỗi dự án làm việc là 10–200: app tạo dự án mới mỗi ngày hoặc sớm hơn khi đạt ngưỡng. Thời gian nghỉ chọn 5, 10, 20 hoặc 40 giây, dao động ±20%."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Locate results and optional integrations",
          "vi": "Tìm kết quả và kết nối tùy chọn"
        },
        "body": {
          "en": "Under **Save folder**, use **Open** to inspect the current destination and **Change folder** to choose another. Do not assume changing the destination relocates older files.\n\n**API & agent** configures local clients; follow [Connect an agent](/docs/connect-overview) before issuing keys. **About** shows the version and whether you are in a sample-data web preview.",
          "vi": "Trong **Thư mục kết quả**, dùng **Mở** để xem nơi lưu hiện tại và **Đổi thư mục** để chọn nơi khác. Không mặc định đổi nơi lưu sẽ chuyển các tệp cũ.\n\n**API & agent** cấu hình client cục bộ; xem [kết nối agent](/docs/connect-overview) trước khi cấp khóa. **Giới thiệu** hiển thị phiên bản và cho biết có phải bản xem trước web dùng dữ liệu mẫu không."
        }
      },
      {
        "title": {
          "en": "Choose how accepted video waits",
          "vi": "Chọn cách chờ video đã nhận"
        },
        "body": {
          "en": "In While Flow generates video, choose Keep Flow open, Light Chrome or Close Chrome. Light mode keeps a small page; closed mode can monitor and download through the profile’s route with no browser image. Only supported accepted jobs use these modes; recovery follows the same accepted job rather than generating again. See [waiting with Chrome off](/docs/chrome-off-waiting) before increasing parallel jobs.",
          "vi": "Trong Trong lúc Flow làm video, bạn chọn Giữ Flow mở, Chrome nghỉ nhẹ hoặc Tắt Chrome. Chế độ nhẹ giữ trang nhỏ; chế độ tắt có thể theo dõi và tải qua tuyến của hồ sơ mà không có hình trình duyệt. Chỉ việc đã nhận được hỗ trợ mới dùng các chế độ này; khôi phục theo dõi đúng việc đã nhận chứ không tạo lại. Bạn xem [chờ khi Chrome tắt](/docs/chrome-off-waiting) trước khi tăng việc song song."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Protect optional API access",
          "vi": "Bảo vệ API tuỳ chọn"
        },
        "body": {
          "en": "Use API & agent only if you need local clients, then follow [Connect an agent](/docs/connect-overview). A newly created API key is shown once: copy it to a private location, set limits and revoke it if exposed. This integration is optional for Studio.",
          "vi": "Bạn chỉ dùng API & agent khi cần ứng dụng khách cục bộ rồi làm theo [kết nối agent](/docs/connect-overview). Khoá API mới chỉ hiện một lần: bạn sao chép vào nơi riêng tư, đặt giới hạn và thu hồi nếu lộ. Studio không bắt buộc có kết nối này."
        },
        "shot": "settings-api"
      }
    ],
    "success": {
      "en": "You know the active browser, output location, and automation limits before sending work.",
      "vi": "Bạn biết trình duyệt, nơi lưu kết quả và giới hạn tự động hóa trước khi gửi việc."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the per-profile job control disabled?",
          "vi": "Vì sao không chỉnh được số việc mỗi hồ sơ?"
        },
        "a": {
          "en": "It applies only when **While Flow generates video** is set to **Close Chrome**. Other waiting modes currently use one job per profile.",
          "vi": "Chỉ áp dụng khi **Trong lúc Flow làm video** chọn **Tắt Chrome**. Các chế độ chờ khác hiện dùng một việc mỗi hồ sơ."
        }
      },
      {
        "q": {
          "en": "Does changing a cap add Google credits?",
          "vi": "Đổi trần có tăng credit Google không?"
        },
        "a": {
          "en": "No. These settings constrain app submission; Google controls the account’s actual credits and access.",
          "vi": "Không. Cài đặt này giới hạn gửi việc trong app; Google quyết định credit và quyền truy cập thực tế."
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "vi": "Tôi xem trạng thái hiện tại ở đâu?"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "vi": "Bạn quay về thẻ hồ sơ gốc và hàng chờ trước khi lặp thao tác. Đọc lỗi đang hiện và giữ việc đã được nhận."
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
      "vi": "Cập nhật và sao lưu"
    },
    "summary": {
      "en": "Back up local data and results before replacing the portable program files.",
      "vi": "Sao lưu dữ liệu và kết quả trước khi thay tệp chương trình portable."
    },
    "before": [
      {
        "en": "Have the new release ZIP from the official download page.",
        "vi": "Chuẩn bị ZIP phát hành mới từ trang tải chính thức."
      },
      {
        "en": "Have a private backup destination with enough space for app data and result files.",
        "vi": "Chuẩn bị nơi sao lưu riêng tư đủ chỗ cho dữ liệu app và tệp kết quả."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Locate both storage locations",
          "vi": "Xác định cả hai nơi lưu"
        },
        "body": {
          "en": "In **Settings → General → Data and security**, use **Open folder** and record the actual data location. In **Automation → Save folder**, use **Open** and record the results location too.\n\nThese may be separate from the extracted program folder. Backing up only `FlowStudio.exe` does not back up profiles or outputs.\n\nDesktop defaults to Documents/Flow Studio for results; always use the actual displayed path if it differs. Data lives under Electron userData, separately from the portable executable.",
          "vi": "Trong **Cài đặt → Chung → Dữ liệu và an toàn**, dùng **Mở thư mục** và ghi lại vị trí dữ liệu thực tế. Trong **Tạo tự động → Thư mục kết quả**, dùng **Mở** và ghi cả nơi lưu kết quả.\n\nCác vị trí này có thể tách khỏi thư mục chương trình đã giải nén. Chỉ sao lưu `FlowStudio.exe` không sao lưu hồ sơ hay đầu ra.\n\nDesktop mặc định lưu kết quả ở Documents/Flow Studio; nếu khác, bạn luôn dùng đường dẫn thực tế đang hiển thị. Dữ liệu ở userData của Electron, riêng với tệp chạy portable."
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Finish work and close before copying",
          "vi": "Hoàn tất việc và đóng trước khi sao chép"
        },
        "body": {
          "en": "Let active jobs finish and inspect any accepted jobs still needing attention before updating. Close the app and its managed Chrome processes before copying the data, so files are not changing during backup.\n\nCopy the data directory and result directory to your private backup destination. Verify that the copies contain the expected files.",
          "vi": "Để việc đang chạy hoàn tất và kiểm tra việc đã nhận còn cần xử lý trước khi cập nhật. Đóng app và Chrome do app quản lý trước khi sao chép dữ liệu để tệp không thay đổi trong lúc sao lưu.\n\nSao chép thư mục dữ liệu và kết quả vào nơi sao lưu riêng tư. Kiểm tra bản sao có các tệp mong đợi."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Install the new release",
          "vi": "Cài bản phát hành mới"
        },
        "body": {
          "en": "There is no auto-update or in-app update button. With the app closed, download the new installer from the download page, check its published SHA-256, and run it over the old install. If you use the portable ZIP instead, extract the entire new ZIP into a writable program folder and launch `FlowStudio.exe`.\n\nEither way, do not delete the data or results folders when replacing program files; profiles, queue and library live outside them and are kept.",
          "vi": "App không tự cập nhật và không có nút cập nhật trong app. Khi app đã đóng, tải bộ cài mới từ trang tải, kiểm tra SHA-256 công bố rồi chạy đè lên bản cũ. Nếu dùng bản ZIP portable, giải nén toàn bộ ZIP mới vào thư mục chương trình có quyền ghi rồi chạy `FlowStudio.exe`.\n\nCả hai cách đều không được xoá thư mục dữ liệu hay kết quả khi thay tệp chương trình; hồ sơ, hàng chờ và thư viện nằm ngoài và được giữ nguyên."
        }
      },
      {
        "title": {
          "en": "Verify before resuming a batch",
          "vi": "Kiểm tra trước khi chạy lại hàng loạt"
        },
        "body": {
          "en": "Check **Settings → About**, profile cards, Queue history, and Library files. Open the results folder and try one small job before resuming a batch.\n\nKeep the backup until verification is complete. Treat profile backups as sensitive; Windows-protected secrets are machine-bound, so copying them is not a guaranteed migration to another PC.",
          "vi": "Kiểm tra **Cài đặt → Giới thiệu**, thẻ hồ sơ, lịch sử hàng chờ và tệp thư viện. Mở thư mục kết quả rồi thử một việc nhỏ trước khi chạy lại hàng loạt.\n\nGiữ bản sao lưu đến khi kiểm tra xong. Bảo vệ bản sao hồ sơ như dữ liệu nhạy cảm; bí mật bảo vệ bằng Windows gắn với máy nên sao chép không bảo đảm chuyển được sang PC khác."
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Keep a full backup before migration",
          "vi": "Giữ bản sao đầy đủ trước chuyển đổi"
        },
        "body": {
          "en": "Opening an older database creates a migration `.bak` before upgrading its schema. That is a database-only safety copy, not a full backup of Chrome cookies, profiles or media. Older app versions reject a newer schema; do not treat downgrading the executable as a safe restore. Windows-protected secrets may require the same Windows user and machine.",
          "vi": "Khi mở cơ sở dữ liệu cũ, app tạo `.bak` trước khi nâng cấu trúc. Đây chỉ là bản sao cơ sở dữ liệu, không phải sao lưu đầy đủ cookie Chrome, hồ sơ hay media. App cũ từ chối cấu trúc mới hơn; bạn đừng xem hạ tệp chạy là cách khôi phục an toàn. Bí mật do Windows bảo vệ có thể cần đúng người dùng Windows và máy cũ."
        }
      }
    ],
    "success": {
      "en": "The new version opens with your expected profiles and result files, and a private backup is retained.",
      "vi": "Phiên bản mới mở với hồ sơ và kết quả mong đợi, đồng thời bạn còn bản sao lưu riêng tư."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does deleting the program remove all my data?",
          "vi": "Xóa chương trình có xóa hết dữ liệu không?"
        },
        "a": {
          "en": "Not necessarily. Profiles and Library files can live outside the program directory. Identify their actual locations before removal.",
          "vi": "Không nhất thiết. Hồ sơ và thư viện có thể nằm ngoài thư mục chương trình. Xác định vị trí thực tế trước khi gỡ."
        }
      },
      {
        "q": {
          "en": "Can I open an upgraded database in an older app?",
          "vi": "Có thể mở cơ sở dữ liệu đã nâng cấp bằng app cũ không?"
        },
        "a": {
          "en": "Do not assume compatibility. The specification includes schema migrations and older-version rejection for newer databases. Keep a pre-update backup rather than relying on downgrading in place.",
          "vi": "Không mặc định tương thích. Đặc tả có di trú cấu trúc dữ liệu và cơ chế app cũ từ chối cơ sở dữ liệu mới hơn. Giữ bản sao trước cập nhật thay vì trông chờ hạ phiên bản trực tiếp."
        }
      },
      {
        "q": {
          "en": "Where should I check the current state?",
          "vi": "Tôi xem trạng thái hiện tại ở đâu?"
        },
        "a": {
          "en": "Return to the original profile card and Queue before repeating an action. Read any visible error and preserve accepted work.",
          "vi": "Bạn quay về thẻ hồ sơ gốc và hàng chờ trước khi lặp thao tác. Đọc lỗi đang hiện và giữ việc đã được nhận."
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
