import type { GuideArticle } from "../types";

export const START: GuideArticle[] = [
  {
    "slug": "what-is-gflow4ai",
    "chapter": "start",
    "order": 1,
    "title": {
      "en": "What is GFlow4AI?",
      "vi": "GFlow4AI là gì?"
    },
    "summary": {
      "en": "Understand the desktop app, your Google accounts, and the path from prompt to local results.",
      "vi": "Hiểu app desktop, tài khoản Google của bạn và hành trình từ câu lệnh đến kết quả trên máy."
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
          "en": "Separate the app from Flow",
          "vi": "Phân biệt app với Flow"
        },
        "body": {
          "en": "GFlow4AI (the app shows Flow Studio) operates Google Flow through Chrome using your own Google accounts. It is not a replacement model or a source of Google accounts. Google controls account access and the credits available there.\n\nUse the Windows desktop app for real work; the website preview uses sample data and does not connect your Google accounts.",
          "vi": "GFlow4AI (app hiển thị tên Flow Studio) thao tác Google Flow qua Chrome bằng tài khoản Google của bạn. Đây không phải mô hình thay thế hay dịch vụ cấp tài khoản. Google quyết định quyền truy cập và credit khả dụng.\n\nBạn dùng app Windows để làm việc thật; bản xem thử trên website dùng dữ liệu mẫu, không kết nối tài khoản Google của bạn."
        },
        "shot": "studio-home"
      },
      {
        "title": {
          "en": "Understand profiles and local work",
          "vi": "Hiểu hồ sơ và công việc trên máy"
        },
        "body": {
          "en": "Each profile has its own Chrome data directory and can have its own proxy. Studio sends work to Queue; finished outputs appear in Library. Local characters and voices can be prepared for use with Flow.\n\nA profile name is a label inside the app, not a Google email address.\n\nA likely signed-in session is only a cookie-based hint, not confirmation of Flow access. Studio does not require enabling the optional local API.",
          "vi": "Mỗi hồ sơ có thư mục dữ liệu Chrome riêng và có thể có proxy riêng. Studio gửi việc vào hàng chờ; kết quả hoàn tất xuất hiện trong thư viện. Bạn có thể chuẩn bị nhân vật và giọng cục bộ để dùng với Flow.\n\nTên hồ sơ chỉ là nhãn trong app, không phải địa chỉ email Google.\n\nPhiên có vẻ đã đăng nhập chỉ là dấu hiệu từ cookie, không xác nhận quyền dùng Flow. Studio không yêu cầu bật API cục bộ tùy chọn."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Choose a starting path",
          "vi": "Chọn cách bắt đầu"
        },
        "body": {
          "en": "Follow [installation](/docs/install), then [add a profile](/docs/add-profile). Try one small Studio request before a batch.\n\nAgent integration is optional: [Connect an agent](/docs/connect-overview) describes local MCP and REST access with API keys.",
          "vi": "Làm theo [cài đặt](/docs/install), rồi [thêm hồ sơ](/docs/add-profile). Thử một yêu cầu nhỏ trong Studio trước khi gửi hàng loạt.\n\nKết nối agent là tùy chọn: xem [kết nối agent](/docs/connect-overview) để dùng MCP và REST cục bộ với khóa API."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Follow a job to its files",
          "vi": "Theo dõi việc đến khi có tệp"
        },
        "body": {
          "en": "Open Queue to follow acceptance, generation and saving, then Library to inspect saved outputs. Supported accepted video jobs can continue while Chrome rests or closes; a closed browser alone does not mean a cancelled job.",
          "vi": "Mở hàng chờ để theo dõi lúc nhận việc, tạo và lưu, rồi vào thư viện xem kết quả. Việc video được hỗ trợ có thể tiếp tục sau khi Flow nhận việc dù Chrome nghỉ hoặc tắt; trình duyệt tắt không đồng nghĩa việc bị huỷ."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "You can distinguish Google Flow, a local profile, a queued job, and a saved output.",
      "vi": "Bạn phân biệt được Google Flow, hồ sơ cục bộ, việc trong hàng chờ và kết quả đã lưu."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does creating a profile sign me in?",
          "vi": "Tạo hồ sơ có tự đăng nhập không?"
        },
        "a": {
          "en": "No. A profile creates a separate Chrome data folder. Sign in yourself in that profile’s Chrome window.",
          "vi": "Không. Hồ sơ tạo thư mục dữ liệu Chrome riêng. Bạn cần tự đăng nhập trong cửa sổ Chrome của hồ sơ đó."
        }
      },
      {
        "q": {
          "en": "Do I need a Flow Studio account?",
          "vi": "Tôi cần tài khoản Flow Studio không?"
        },
        "a": {
          "en": "There is no separate Flow Studio account. Use your own Google account in the profile’s Chrome window.",
          "vi": "Không có tài khoản Flow Studio riêng. Bạn dùng tài khoản Google của mình trong cửa sổ Chrome của hồ sơ."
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
      "first-launch",
      "credits-and-cost",
      "connect-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "studio"
  },
  {
    "slug": "install",
    "chapter": "start",
    "order": 2,
    "title": {
      "en": "Install on Windows",
      "vi": "Cài đặt trên Windows"
    },
    "summary": {
      "en": "Download the one-click installer, get past the SmartScreen warning, and open GFlow4AI for the first time.",
      "vi": "Tải bộ cài một bấm, vượt cảnh báo SmartScreen và mở GFlow4AI lần đầu."
    },
    "before": [
      {
        "en": "Use a Windows 10/11 64-bit PC with internet access and about 500 MB of free disk space.",
        "vi": "Dùng máy Windows 10/11 64-bit có kết nối internet và khoảng 500 MB dung lượng trống."
      },
      {
        "en": "Install Google Chrome and have your own Google account with Flow access.",
        "vi": "Cài Google Chrome và chuẩn bị tài khoản Google của bạn có quyền dùng Flow."
      },
      {
        "en": "If the app is running, close it before installing or upgrading.",
        "vi": "Nếu app đang mở, đóng app trước khi cài hoặc nâng cấp."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Download the installer",
          "vi": "Tải bộ cài"
        },
        "body": {
          "en": "Open the [download page](https://gflow4ai.andrewbabo.com/download) and choose **Download installer** to get the `.exe` setup file. The page lists the version, size and SHA-256 of every package.\n\nThe installer is the recommended choice: one double-click installs the app, creates Start menu and desktop shortcuts, and can be removed from Windows Settings. The portable ZIP below it is only for people who prefer extracting and running by hand.",
          "vi": "Mở [trang tải](https://gflow4ai.andrewbabo.com/vi/download) và chọn **Tải bộ cài** để tải tệp cài `.exe`. Trang này ghi phiên bản, dung lượng và mã SHA-256 của từng gói.\n\nBộ cài là lựa chọn khuyên dùng: một cú bấm đúp là cài xong, có lối tắt trong menu Start và ngoài màn hình, gỡ được trong Cài đặt Windows. Bản ZIP portable bên dưới chỉ dành cho người muốn tự giải nén và chạy tay."
        },
        "shot": "download-page"
      },
      {
        "title": {
          "en": "Verify the file before running",
          "vi": "Kiểm tra tệp trước khi chạy"
        },
        "body": {
          "en": "The beta is not code-signed, so compare the file’s SHA-256 with the value published on the download page before running it. Open PowerShell in your Downloads folder and run:",
          "vi": "Bản thử nghiệm chưa ký số, nên bạn so mã SHA-256 của tệp với giá trị công bố trên trang tải trước khi chạy. Mở PowerShell trong thư mục Downloads và chạy:"
        },
        "code": {
          "lang": "powershell",
          "caption": {
            "en": "The Hash column must match the SHA-256 on the download page exactly.",
            "vi": "Cột Hash phải khớp đúng mã SHA-256 trên trang tải."
          },
          "text": "Get-FileHash \"$env:USERPROFILE\\Downloads\\GFlow4AI-*-Setup-win-x64.exe\""
        }
      },
      {
        "title": {
          "en": "Get past the SmartScreen warning",
          "vi": "Vượt cảnh báo SmartScreen"
        },
        "body": {
          "en": "When you open the file, Windows may show **Windows protected your PC**. This appears because the beta has no code-signing certificate, not because the file changed. After the hash matches, click **More info**, then **Run anyway**.\n\nWindows owns this dialog and its options depend on your system. Do not disable security protections or bypass your organization’s policy; if execution is blocked, ask your administrator.",
          "vi": "Khi mở tệp, Windows có thể hiện **Windows đã bảo vệ máy tính của bạn**. Cảnh báo này xuất hiện vì bản thử nghiệm chưa có chứng chỉ ký số, không phải vì tệp bị sửa. Sau khi mã băm khớp, bấm **Thông tin thêm**, rồi **Vẫn chạy**.\n\nHộp thoại này thuộc Windows và các lựa chọn phụ thuộc hệ thống. Đừng tắt bảo vệ hoặc vượt chính sách của tổ chức; nếu bị chặn chạy, bạn hãy hỏi quản trị viên."
        }
      },
      {
        "title": {
          "en": "Follow the setup wizard",
          "vi": "Làm theo trình cài"
        },
        "body": {
          "en": "Pick your language, read the notes, keep **Create a desktop shortcut** ticked if you want one, and click **Install**. No admin rights are needed: the app installs into your own user folder at `%LOCALAPPDATA%\\Programs\\GFlow4AI`.\n\nWhen the wizard finishes, leave **Open GFlow4AI** ticked to launch it right away. The installer only touches its own program folder; your profiles, queue, settings and library live elsewhere and are never modified.",
          "vi": "Chọn ngôn ngữ, đọc lưu ý, giữ dấu tick **Tạo lối tắt ngoài màn hình** nếu muốn, rồi bấm **Cài đặt**. Không cần quyền quản trị: app cài vào thư mục riêng của bạn tại `%LOCALAPPDATA%\\Programs\\GFlow4AI`.\n\nKhi trình cài xong, giữ dấu tick **Mở GFlow4AI** để mở app ngay. Trình cài chỉ đụng vào thư mục chương trình của nó; hồ sơ, hàng chờ, cài đặt và thư viện của bạn nằm ở nơi khác và không bị thay đổi."
        }
      },
      {
        "title": {
          "en": "Confirm the first launch",
          "vi": "Kiểm tra lần mở đầu"
        },
        "body": {
          "en": "Open GFlow4AI from the desktop or Start menu shortcut. In **Settings → About**, check the displayed version matches the download page. In **Settings → Chrome**, check the browser is detected and use **Choose chrome.exe** if needed.\n\nThe executable stays named `FlowStudio.exe` after the GFlow4AI branding change; the shortcuts point to it. Continue with [first launch](/docs/first-launch).",
          "vi": "Mở GFlow4AI từ lối tắt ngoài màn hình hoặc menu Start. Trong **Cài đặt → Giới thiệu**, kiểm tra phiên bản hiển thị khớp trang tải. Trong **Cài đặt → Chrome**, kiểm tra app đã nhận trình duyệt chưa và dùng **Chọn chrome.exe** nếu cần.\n\nTệp chạy vẫn tên `FlowStudio.exe` sau khi đổi nhận diện sang GFlow4AI; các lối tắt trỏ tới tệp này. Tiếp tục với [lần mở đầu tiên](/docs/first-launch)."
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Switching from the portable ZIP",
          "vi": "Chuyển từ bản ZIP portable"
        },
        "body": {
          "en": "If you used the portable ZIP before, just close it and run the installer. Both builds share the same data folder, so your profiles, proxies, queue and library reappear as soon as the installed app opens.\n\nDo not run the ZIP copy and the installed copy at the same time. After checking the installed app works, you can delete the old extracted folder; this never deletes your data, which lives outside it.",
          "vi": "Nếu trước đây bạn dùng bản ZIP portable, chỉ cần đóng nó rồi chạy bộ cài. Hai bản dùng chung thư mục dữ liệu, nên hồ sơ, proxy, hàng chờ và thư viện xuất hiện lại ngay khi app đã cài mở lên.\n\nĐừng mở bản ZIP và bản đã cài cùng lúc. Sau khi kiểm tra bản đã cài chạy tốt, bạn có thể xoá thư mục giải nén cũ; việc này không xoá dữ liệu vì dữ liệu nằm ngoài thư mục đó."
        }
      },
      {
        "title": {
          "en": "Updating and uninstalling later",
          "vi": "Nâng cấp và gỡ cài sau này"
        },
        "body": {
          "en": "There is no auto-update: when a new version appears on the download page, close the app and run the new installer over the old one. Your data is kept because it lives outside the program folder.\n\nTo remove the app, use **Windows Settings → Apps → GFlow4AI → Uninstall**. Uninstalling removes only the program; profiles, settings and the library stay on the machine until you delete them yourself. See [updates and backup](/docs/updates-backup) for the careful routine.",
          "vi": "App không tự cập nhật: khi trang tải có phiên bản mới, đóng app rồi chạy bộ cài mới đè lên bản cũ. Dữ liệu được giữ vì nằm ngoài thư mục chương trình.\n\nĐể gỡ app, dùng **Cài đặt Windows → Ứng dụng → GFlow4AI → Gỡ cài đặt**. Gỡ cài chỉ xoá chương trình; hồ sơ, cài đặt và thư viện vẫn nằm trên máy đến khi bạn tự xoá. Xem [cập nhật và sao lưu](/docs/updates-backup) để có quy trình cẩn thận."
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "GFlow4AI opens from its shortcut, Settings → About shows the current version, and Chrome is detected.",
      "vi": "GFlow4AI mở được từ lối tắt, Cài đặt → Giới thiệu hiện đúng phiên bản, và app nhận ra Chrome."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "SmartScreen shows no “Run anyway” button. What now?",
          "vi": "SmartScreen không có nút “Vẫn chạy” thì sao?"
        },
        "a": {
          "en": "Your organization’s policy is blocking unsigned apps. Do not disable protection; ask your administrator, or verify the SHA-256 and use the portable ZIP if your policy allows it.",
          "vi": "Chính sách của tổ chức đang chặn app chưa ký. Đừng tắt bảo vệ; hãy hỏi quản trị viên, hoặc kiểm tra SHA-256 và dùng bản ZIP portable nếu chính sách cho phép."
        }
      },
      {
        "q": {
          "en": "Does uninstalling delete my profiles and library?",
          "vi": "Gỡ cài có xoá hồ sơ và thư viện không?"
        },
        "a": {
          "en": "No. The uninstaller removes only the program folder. App data stays in `%APPDATA%\\Flow Studio` and results stay in your save folder until you delete them yourself.",
          "vi": "Không. Trình gỡ chỉ xoá thư mục chương trình. Dữ liệu app nằm ở `%APPDATA%\\Flow Studio` và kết quả nằm ở thư mục lưu của bạn cho tới khi bạn tự xoá."
        }
      },
      {
        "q": {
          "en": "Can I keep using the portable ZIP instead?",
          "vi": "Tôi có thể tiếp tục dùng bản ZIP portable không?"
        },
        "a": {
          "en": "Yes. Extract the whole ZIP to a writable folder and run `FlowStudio.exe` from there, never from inside the archive. Both builds share the same data; just never run both at once.",
          "vi": "Được. Giải nén toàn bộ ZIP vào thư mục có quyền ghi rồi chạy `FlowStudio.exe` từ đó, không chạy ngay trong ZIP. Hai bản dùng chung dữ liệu; chỉ nhớ không mở cả hai cùng lúc."
        }
      }
    ],
    "related": [
      "first-launch",
      "updates-backup",
      "safety-and-data"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:about"
  },
  {
    "slug": "first-launch",
    "chapter": "start",
    "order": 3,
    "title": {
      "en": "Your first launch",
      "vi": "Lần mở đầu tiên"
    },
    "summary": {
      "en": "Check Chrome, create a profile, and test one small request before scaling up.",
      "vi": "Kiểm tra Chrome, tạo hồ sơ và thử một yêu cầu nhỏ trước khi tăng khối lượng."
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
          "en": "Check the environment",
          "vi": "Kiểm tra môi trường"
        },
        "body": {
          "en": "Open **Settings → Chrome** and check **Browser**. If Chrome is not found, use **Choose chrome.exe** to select your installed Google Chrome.\n\nUse the desktop app for real accounts; the website preview uses sample data.",
          "vi": "Mở **Cài đặt → Chrome** và kiểm tra **Trình duyệt**. Nếu chưa tìm thấy Chrome, dùng **Chọn chrome.exe** để chọn Google Chrome đã cài.\n\nDùng app desktop cho tài khoản thật; bản xem trước trên web dùng dữ liệu mẫu."
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Add and sign in to one profile",
          "vi": "Thêm và đăng nhập một hồ sơ"
        },
        "body": {
          "en": "Follow [add a profile](/docs/add-profile). Choose your proxy explicitly, or **No proxy** for the machine’s network. Use **Create and open to sign in**, then enter your Google credentials directly in Chrome.\n\nWith plain Chrome sign-in, finish with **Done** on the profile card.\n\nNames must be unique ignoring case, at most 60 characters; notes allow 200. Password-protected proxies require the Windows vault. If Chrome fails to open after creation, keep and repair the saved profile rather than adding it again.",
          "vi": "Làm theo [thêm hồ sơ](/docs/add-profile). Chọn rõ proxy hoặc **Không dùng proxy** để dùng mạng máy. Bấm **Tạo và mở để đăng nhập**, rồi nhập thông tin Google trực tiếp trong Chrome.\n\nNếu đăng nhập bằng Chrome thường, hoàn tất bằng **Xong** trên thẻ hồ sơ.\n\nTên phải duy nhất không phân biệt hoa thường, tối đa 60 ký tự; ghi chú tối đa 200. Proxy có mật khẩu cần kho bảo mật Windows. Nếu tạo xong nhưng Chrome không mở được, bạn sửa hồ sơ đã lưu thay vì thêm lại."
        },
        "shot": "profiles-empty"
      },
      {
        "title": {
          "en": "Review limits before sending",
          "vi": "Kiểm tra giới hạn trước khi gửi"
        },
        "body": {
          "en": "In **Settings → Automation**, review **Credits cap per job** and **Daily credits cap (per profile)**. These are app safeguards, not extra Google credit.\n\nStart with a small [image request](/docs/create-image) or [video request](/docs/create-video). Review the selected model, output count, and cost before sending.",
          "vi": "Trong **Cài đặt → Tạo tự động**, kiểm tra **Trần credit mỗi việc** và **Trần credit mỗi ngày (mỗi hồ sơ)**. Đây là hàng rào trong app, không phải credit Google được cấp thêm.\n\nBắt đầu bằng một [yêu cầu ảnh](/docs/create-image) hoặc [yêu cầu video](/docs/create-video) nhỏ. Kiểm tra model, số đầu ra và chi phí trước khi gửi."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Follow the same job to completion",
          "vi": "Theo dõi cùng một việc đến khi xong"
        },
        "body": {
          "en": "Use [Queue](/docs/queue-overview) to inspect progress and [Library](/docs/library-browse) to find saved results. If progress stops, inspect the message and the original profile before submitting again.\n\nA waiting or recovery message alone does not prove Flow failed to create the output.\n\nCheck Flow access in the original profile: the app’s likely signed-in status does not prove entitlement or available credits. A new generation may cost credits.",
          "vi": "Dùng [hàng chờ](/docs/queue-overview) để xem tiến độ và [thư viện](/docs/library-browse) để tìm kết quả đã lưu. Nếu dừng tiến độ, xem thông báo và hồ sơ gốc trước khi gửi lại.\n\nThông báo chờ hoặc phục hồi không tự chứng minh Flow đã tạo thất bại.\n\nBạn kiểm tra quyền dùng Flow trong đúng hồ sơ: trạng thái có vẻ đã đăng nhập không chứng minh quyền truy cập hay credit còn lại. Tạo mới có thể tốn credit."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "One signed-in profile can run a test job, and you know where to inspect its result.",
      "vi": "Một hồ sơ đã đăng nhập chạy được việc thử và bạn biết nơi kiểm tra kết quả."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does creating a profile sign me in?",
          "vi": "Tạo hồ sơ có tự đăng nhập không?"
        },
        "a": {
          "en": "No. A profile creates a separate Chrome data folder. Sign in yourself in that profile’s Chrome window.",
          "vi": "Không. Hồ sơ tạo thư mục dữ liệu Chrome riêng. Bạn cần tự đăng nhập trong cửa sổ Chrome của hồ sơ đó."
        }
      },
      {
        "q": {
          "en": "Why does a queued job not start?",
          "vi": "Vì sao việc vẫn nằm chờ?"
        },
        "a": {
          "en": "Check the profile’s sign-in and network, credit caps, and available concurrency. If **Open Chrome automatically when needed** is off, only profiles whose Chrome is open can receive work.",
          "vi": "Kiểm tra đăng nhập, mạng hồ sơ, trần credit và khả năng chạy đồng thời. Nếu tắt **Tự mở Chrome khi tới lượt**, chỉ hồ sơ đang mở Chrome mới nhận việc."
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
      "add-profile",
      "sign-in-google",
      "queue-overview",
      "settings-overview"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  },
  {
    "slug": "safety-and-data",
    "chapter": "start",
    "order": 4,
    "title": {
      "en": "Safety and local data",
      "vi": "An toàn và dữ liệu cục bộ"
    },
    "summary": {
      "en": "Understand Google sign-in, local profile data, proxy secrets, and agent access.",
      "vi": "Hiểu đăng nhập Google, dữ liệu hồ sơ cục bộ, bí mật proxy và quyền truy cập agent."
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
          "en": "Sign in only in Chrome",
          "vi": "Chỉ đăng nhập trong Chrome"
        },
        "body": {
          "en": "The app does not store your Google password or 2FA code. Enter these directly into Google’s page in the correct profile’s Chrome. Plain Chrome sign-in does not attach app control while you type your password.\n\nGoogle may still require MFA, CAPTCHA, or another account check; complete it yourself.\n\nThis describes the app’s credential handling, not an absence of sensitive data: Chrome can persist cookies and other authentication state in its profile folder.",
          "vi": "App không lưu mật khẩu Google hay mã 2FA. Bạn nhập trực tiếp trên trang Google trong Chrome đúng hồ sơ. Chế độ đăng nhập Chrome thường không gắn điều khiển app khi bạn gõ mật khẩu.\n\nGoogle vẫn có thể yêu cầu MFA, CAPTCHA hoặc kiểm tra tài khoản khác; bạn cần tự hoàn tất.\n\nĐiều này mô tả cách app xử lý thông tin đăng nhập, không có nghĩa dữ liệu nhạy cảm không tồn tại: Chrome có thể lưu cookie và trạng thái xác thực trong thư mục hồ sơ."
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Treat profile folders as sensitive",
          "vi": "Bảo vệ thư mục hồ sơ"
        },
        "body": {
          "en": "Each profile keeps cookies and history in its own local directory. Open **Settings → General → Data and security → Open folder** to locate app data. Do not post that folder or a backup publicly.\n\nThe app works locally, but creating and downloading through Google Flow still requires network communication with Google and media services.",
          "vi": "Mỗi hồ sơ giữ cookie và lịch sử trong thư mục cục bộ riêng. Mở **Cài đặt → Chung → Dữ liệu và an toàn → Mở thư mục** để tìm dữ liệu app. Không đăng công khai thư mục này hoặc bản sao lưu.\n\nApp chạy cục bộ, nhưng tạo và tải qua Google Flow vẫn cần trao đổi mạng với Google và dịch vụ media."
        },
        "shot": "settings-general"
      },
      {
        "title": {
          "en": "Protect proxy and agent credentials",
          "vi": "Bảo vệ thông tin proxy và agent"
        },
        "body": {
          "en": "Proxy passwords are encrypted using Windows on this machine. If the vault is unavailable, password-protected proxies are blocked. A proxy failure does not trigger a silent switch to your real IP.\n\nLocal MCP/REST access uses separate API keys for applications. Give keys only to trusted clients and review [agent limits](/docs/agent-limits).\n\nWindows DPAPI protects proxy passwords, not every database field or media file. The proxy route is not a guarantee that all Chrome background DNS traffic is blocked.",
          "vi": "Mật khẩu proxy được mã hóa bằng Windows trên máy này. Nếu kho khóa không khả dụng, proxy có mật khẩu bị chặn. Proxy lỗi không khiến app âm thầm chuyển sang IP thật.\n\nMCP/REST cục bộ dùng khóa API riêng cho các ứng dụng. Chỉ cấp khóa cho client tin cậy và xem [giới hạn agent](/docs/agent-limits).\n\nWindows DPAPI bảo vệ mật khẩu proxy, không mã hoá toàn bộ trường cơ sở dữ liệu hay tệp media. Tuyến proxy không bảo đảm chặn mọi DNS nền của Chrome."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Back up before changing program files",
          "vi": "Sao lưu trước khi thay tệp chương trình"
        },
        "body": {
          "en": "Follow [updates and backup](/docs/updates-backup). Include both the app data directory and the actual results folder. Removing the program folder does not necessarily remove stored profiles or Library files.\n\nDo not assume a backup of Windows-encrypted secrets will work on another machine.",
          "vi": "Làm theo [cập nhật và sao lưu](/docs/updates-backup). Sao lưu cả thư mục dữ liệu app lẫn thư mục kết quả thực tế. Xóa thư mục chương trình không đồng nghĩa đã xóa hồ sơ hoặc tệp thư viện.\n\nKhông mặc định rằng bí mật mã hóa bằng Windows trong bản sao lưu sẽ dùng được trên máy khác."
        },
        "shot": "settings-about"
      },
      {
        "title": {
          "en": "Delete only after checking",
          "vi": "Kiểm tra trước khi xoá"
        },
        "body": {
          "en": "Finish work and close the profile’s Chrome, then use its menu to delete the profile. Confirm the named profile or keep it; deletion removes its Chrome directory and metadata and has no undo. Back up sensitive data privately first.",
          "vi": "Bạn chờ việc xong, đóng Chrome của hồ sơ rồi dùng menu để xoá hồ sơ. Kiểm tra tên trong xác nhận và chọn xoá hoặc giữ lại; thao tác xoá thư mục Chrome cùng dữ liệu hồ sơ, không có hoàn tác. Hãy sao lưu riêng tư trước."
        },
        "shot": "profile-menu"
      }
    ],
    "success": {
      "en": "You know which data is sensitive, where to find it, and what to protect before sharing or updating.",
      "vi": "Bạn biết dữ liệu nào nhạy cảm, tìm ở đâu và cần bảo vệ gì trước khi chia sẻ hoặc cập nhật."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does local-only mean no internet is used?",
          "vi": "Chạy cục bộ có nghĩa là không dùng internet không?"
        },
        "a": {
          "en": "No. Settings and stored app data are local; Google sign-in, Flow generation, and media downloads require network access.",
          "vi": "Không. Cài đặt và dữ liệu app lưu cục bộ; đăng nhập Google, tạo qua Flow và tải media cần mạng."
        }
      },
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
      "updates-backup",
      "proxy-setup",
      "api-keys",
      "agent-limits"
    ],
    "updated": "2026-11-05",
    "appScreen": "settings:general"
  }
];
