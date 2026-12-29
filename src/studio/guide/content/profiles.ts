import type { GuideArticle } from "../types";

export const PROFILES: GuideArticle[] = [
  {
    "slug": "add-profile",
    "chapter": "profiles",
    "order": 1,
    "title": {
      "en": "Add a Google profile",
      "vi": "Thêm hồ sơ Google"
    },
    "summary": {
      "en": "Create an isolated Chrome profile and choose how it connects.",
      "vi": "Tạo hồ sơ Chrome riêng và chọn cách kết nối."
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
          "en": "Open the profile form",
          "vi": "Mở biểu mẫu hồ sơ"
        },
        "body": {
          "en": "In Profiles, click Add profile to open the Add Google profile dialog. Pick one of eight avatars, enter a Name and optionally a Note. A profile name is a local label, not a Google email.\n\nNames are normalized to NFC, repeated whitespace is collapsed, and uniqueness ignores case. Use at most 60 Unicode characters for the name and 200 for the note; remove control or invalid characters.",
          "vi": "Trong Hồ sơ, bấm Thêm hồ sơ để mở hộp Thêm hồ sơ Google. Bạn chọn một trong tám hình đại diện, nhập Tên gọi và Ghi chú nếu cần. Tên hồ sơ là nhãn cục bộ, không phải email Google.\n\nTên được chuẩn hoá NFC, gộp khoảng trắng thừa và kiểm tra trùng không phân biệt hoa thường. Bạn dùng tối đa 60 ký tự Unicode cho tên, 200 cho ghi chú; bỏ ký tự điều khiển hoặc không hợp lệ."
        },
        "shot": "profile-add"
      },
      {
        "title": {
          "en": "Choose the network deliberately",
          "vi": "Chủ động chọn đường mạng"
        },
        "body": {
          "en": "Choose **Use proxy** and paste the proxy supplied to you, or explicitly choose **No proxy**. Leaving an empty proxy field in proxy mode is not the same as selecting no proxy.\n\nFollow [proxy setup](/docs/proxy-setup) to validate the address and check connectivity.",
          "vi": "Chọn **Dùng proxy** rồi dán proxy bạn có, hoặc chủ động chọn **Không dùng proxy**. Để trống ô proxy khi đang chọn dùng proxy không tương đương với chọn không dùng.\n\nXem [thiết lập proxy](/docs/proxy-setup) để kiểm tra địa chỉ và kết nối."
        },
        "shot": "profile-proxy-check"
      },
      {
        "title": {
          "en": "Set Chrome time and language",
          "vi": "Đặt giờ và ngôn ngữ Chrome"
        },
        "body": {
          "en": "Before opening Chrome, edit Time & language in Chrome in the form. Time zone can follow the proxy IP, use a fixed IANA zone such as `America/New_York`, or use the system. Website and Chrome menu language can follow the proxy IP, use a preset, or keep Chrome’s language. Without a proxy, IP-following uses system values; a preview is not proof that an already running browser changed.",
          "vi": "Trước khi mở Chrome, bạn chỉnh Giờ & ngôn ngữ trong Chrome ngay trong biểu mẫu. Múi giờ có thể theo IP proxy, dùng vùng IANA cố định như `America/New_York` hoặc theo máy. Ngôn ngữ trang web và menu Chrome có thể theo IP proxy, chọn từ danh sách hoặc giữ như Chrome. Không có proxy thì chế độ theo IP dùng giá trị của máy; bản xem trước không chứng minh trình duyệt đang chạy đã đổi."
        },
        "shot": "profile-network"
      },
      {
        "title": {
          "en": "Save or open for sign-in",
          "vi": "Lưu hoặc mở để đăng nhập"
        },
        "body": {
          "en": "Choose **Save only** to create the profile without opening Chrome, or **Create and open to sign in** to create it and open Google sign-in.\n\nCheck the new card before creating another profile. If Chrome could not open after creation, the saved profile may already exist; do not create a duplicate to solve a browser error.\n\n“Profile created, but Chrome couldn't open” means creation succeeded but launch failed. Find the existing card and fix Chrome or its proxy.",
          "vi": "Chọn **Chỉ lưu** để tạo hồ sơ mà chưa mở Chrome, hoặc **Tạo và mở để đăng nhập** để tạo rồi mở trang đăng nhập Google.\n\nKiểm tra thẻ mới trước khi tạo thêm. Nếu Chrome không mở được sau khi tạo, hồ sơ có thể đã lưu; đừng tạo bản trùng để xử lý lỗi trình duyệt.\n\nThông báo “Đã tạo hồ sơ nhưng chưa mở được Chrome” nghĩa là đã lưu nhưng mở thất bại. Bạn tìm thẻ vừa tạo rồi sửa Chrome hoặc proxy."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Complete Google sign-in",
          "vi": "Hoàn tất đăng nhập Google"
        },
        "body": {
          "en": "Sign in in the newly opened Chrome window. If you saved only, use **Open to sign in** on the profile card. Follow [Google sign-in](/docs/sign-in-google) and finish any verification before sending a job.",
          "vi": "Đăng nhập trong cửa sổ Chrome vừa mở. Nếu chỉ lưu, dùng **Mở để đăng nhập** trên thẻ hồ sơ. Làm theo [đăng nhập Google](/docs/sign-in-google) và hoàn tất xác minh trước khi gửi việc."
        },
        "shot": "viewer-plain"
      }
    ],
    "success": {
      "en": "A new profile card exists with the intended name and network choice.",
      "vi": "Thẻ hồ sơ mới xuất hiện với tên và lựa chọn mạng đúng ý bạn."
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
          "en": "Why can I not save?",
          "vi": "Vì sao không lưu được?"
        },
        "a": {
          "en": "Read the field error. Check the name, explicitly choose a network mode, and correct any proxy or network preference validation error. Password proxies also require the Windows vault.",
          "vi": "Đọc lỗi tại ô nhập. Kiểm tra tên, chọn rõ chế độ mạng và sửa lỗi proxy hoặc tùy chọn mạng. Proxy có mật khẩu còn cần kho khóa Windows."
        }
      },
      {
        "q": {
          "en": "Why does validation reject the form?",
          "vi": "Vì sao biểu mẫu báo lỗi?"
        },
        "a": {
          "en": "Provide a name, keep it within 60 characters, remove invalid characters and avoid a duplicate. Keep the note within 200 characters and select an avatar; the form shows “Give the profile a name”, “Names can be at most 60 characters”, “The name has characters that aren't allowed”, “A profile with this name already exists”, “Notes can be at most 200 characters” or “Choose an avatar”.",
          "vi": "Bạn nhập tên, giữ trong 60 ký tự, bỏ ký tự không hợp lệ và tránh tên trùng. Ghi chú không quá 200 ký tự và phải chọn hình đại diện; lỗi tương ứng là “Đặt tên cho hồ sơ”, “Tên tối đa 60 ký tự”, “Tên có ký tự không hợp lệ”, “Đã có hồ sơ cùng tên”, “Ghi chú tối đa 200 ký tự” và “Chọn một hình đại diện”."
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
      "vi": "Đăng nhập Google"
    },
    "summary": {
      "en": "Use the right Chrome window and hand it back to the app after plain sign-in.",
      "vi": "Dùng đúng cửa sổ Chrome và chuyển lại cho app sau khi đăng nhập bằng Chrome thường."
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
          "en": "Choose the sign-in mode",
          "vi": "Chọn chế độ đăng nhập"
        },
        "body": {
          "en": "In Settings → Chrome → Sign in to Google with, choose Plain Chrome or Controlled. Plain Chrome has no app control or live image while you enter credentials. It uses the profile’s proxy and language, but the system time; controlled Chrome follows the saved time zone preference, which may be proxy-based, fixed or system.",
          "vi": "Trong Cài đặt → Chrome → Đăng nhập Google bằng, bạn chọn Chrome thường hoặc Có điều khiển. Chrome thường không gắn điều khiển hay hình xem trực tiếp lúc bạn nhập thông tin. Nó dùng proxy và ngôn ngữ của hồ sơ nhưng giờ theo máy; Chrome có điều khiển dùng múi giờ đã lưu, có thể theo proxy, cố định hoặc theo máy."
        },
        "shot": "settings-chrome"
      },
      {
        "title": {
          "en": "Open the intended profile",
          "vi": "Mở đúng hồ sơ"
        },
        "body": {
          "en": "Use **Open to sign in** on that profile’s card. Check the profile name before entering credentials; signing in to your everyday Chrome window does not sign in this separate app profile.\n\nA running signed-out card offers Sign in; the More actions menu also offers Google sign-in. Starting plain sign-in from controlled Chrome closes controlled Chrome first, so finish active work before switching.",
          "vi": "Dùng **Mở để đăng nhập** trên thẻ hồ sơ cần dùng. Kiểm tra tên hồ sơ trước khi nhập thông tin; đăng nhập trong Chrome hằng ngày không đăng nhập cho hồ sơ riêng của app.\n\nThẻ đang chạy nhưng chưa đăng nhập có nút Đăng nhập; menu Thêm thao tác cũng có mục đăng nhập Google. Khi chuyển từ Chrome có điều khiển sang đăng nhập thường, app đóng Chrome có điều khiển trước, nên bạn chờ việc đang chạy xong rồi mới chuyển."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Complete checks directly with Google",
          "vi": "Hoàn tất kiểm tra trực tiếp với Google"
        },
        "body": {
          "en": "Enter your Google email and password in Chrome, then complete any MFA or CAPTCHA yourself. Do not put a password or verification code in a profile note, Studio prompt, or support message.\n\nConfirm that this account can access Flow. A successful Google sign-in alone does not grant Flow eligibility or credits.",
          "vi": "Nhập email và mật khẩu Google trong Chrome, rồi tự hoàn tất MFA hoặc CAPTCHA nếu có. Không ghi mật khẩu hay mã xác minh vào ghi chú hồ sơ, câu lệnh Studio hoặc tin nhắn hỗ trợ.\n\nKiểm tra tài khoản này truy cập được Flow. Đăng nhập Google thành công không tự cấp quyền dùng Flow hay credit."
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Hand plain Chrome back for work",
          "vi": "Chuyển Chrome thường sang làm việc"
        },
        "body": {
          "en": "After finishing plain sign-in, click **Done** on the profile card. The app closes plain Chrome, reads the saved session and leaves Chrome closed to keep the computer light; it opens the working Chrome by itself when a job is due, or when you click **Open Chrome**.\n\nInspect [profile status](/docs/profile-status), then run a small test instead of immediately submitting a large batch.\n\nThe session is read from the profile directory after plain Chrome has closed. The card then shows whether the profile is signed in.",
          "vi": "Sau khi đăng nhập bằng Chrome thường, bấm **Xong** trên thẻ hồ sơ. App đóng Chrome thường, đọc phiên đã lưu và để Chrome tắt cho nhẹ máy; khi có việc tới lượt, hoặc khi bạn bấm **Mở Chrome**, app tự mở Chrome làm việc.\n\nKiểm tra [trạng thái hồ sơ](/docs/profile-status), rồi thử một việc nhỏ thay vì gửi ngay hàng loạt.\n\nPhiên được đọc từ thư mục hồ sơ sau khi Chrome thường đóng. Thẻ hồ sơ sau đó cho biết hồ sơ đã đăng nhập hay chưa."
        },
        "shot": "viewer"
      }
    ],
    "success": {
      "en": "The same profile opens in working Chrome and can access Flow with your intended account.",
      "vi": "Cùng hồ sơ mở được bằng Chrome làm việc và truy cập Flow bằng đúng tài khoản."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is there no live preview while signing in?",
          "vi": "Vì sao không có hình xem khi đăng nhập?"
        },
        "a": {
          "en": "Plain Chrome sign-in is intentionally not controlled. Finish sign-in and choose **Done**, then **Open Chrome**, before using the controlled viewer.",
          "vi": "Chrome thường khi đăng nhập chủ ý không gắn điều khiển. Hoàn tất đăng nhập rồi chọn **Xong** rồi **Mở Chrome** trước khi dùng trình xem có điều khiển."
        }
      },
      {
        "q": {
          "en": "Google asks for verification again. Should I keep retrying?",
          "vi": "Google lại yêu cầu xác minh, có nên thử liên tục không?"
        },
        "a": {
          "en": "Complete the check yourself in the correct profile. The app does not bypass Google verification; repeated automated retries are not a substitute for completing it.",
          "vi": "Hãy tự hoàn tất kiểm tra trong đúng hồ sơ. App không vượt xác minh Google; thử tự động liên tục không thay thế được bước xác minh."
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
      "vi": "Thiết lập proxy hồ sơ"
    },
    "summary": {
      "en": "Enter a supported proxy, check it, and apply changes to the next Chrome launch.",
      "vi": "Nhập proxy được hỗ trợ, kiểm tra và áp dụng khi mở lại Chrome."
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "vi": "Mở app desktop, không dùng bản xem trước trên web với dữ liệu mẫu."
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "vi": "Xác định tài khoản Google và đường mạng bạn muốn dùng cho hồ sơ này."
      },
      {
        "en": "Have the proxy host, port, and any required credentials from your provider.",
        "vi": "Chuẩn bị host, port và thông tin xác thực proxy từ nhà cung cấp."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Select the proxy mode",
          "vi": "Chọn chế độ proxy"
        },
        "body": {
          "en": "In the profile form, use **Use proxy** for a new proxy. When editing a profile with an existing proxy, use **Keep current proxy** to keep it or **Change proxy** to replace it. Choose **No proxy** only if you intend to use the machine’s network.",
          "vi": "Trong biểu mẫu hồ sơ, dùng **Dùng proxy** để nhập proxy mới. Khi sửa hồ sơ có proxy, dùng **Giữ proxy cũ** để giữ hoặc **Đổi proxy** để thay. Chỉ chọn **Không dùng proxy** khi bạn muốn dùng mạng máy."
        },
        "shot": "profile-add"
      },
      {
        "title": {
          "en": "Paste a supported address",
          "vi": "Dán địa chỉ được hỗ trợ"
        },
        "body": {
          "en": "Supported forms include:\n- `host:port`\n- `host:port:user:pass`\n- `user:pass@host:port`\n- `http://host:port`, `https://host:port`, or `socks5://host:port`\n\nReplace placeholders with your real settings. Do not include spaces. Bracket an IPv6 host, for example `[::1]:8080`.\n\nPorts must be 1–65535. SOCKS aliases `socks` and `socks5h` are accepted; percent-encoded credentials must decode correctly. Parsing an address is separate from testing its connection.",
          "vi": "Các dạng hỗ trợ gồm:\n- `host:port`\n- `host:port:user:pass`\n- `user:pass@host:port`\n- `http://host:port`, `https://host:port` hoặc `socks5://host:port`\n\nThay phần mẫu bằng cấu hình thật của bạn. Không có khoảng trắng. Đặt host IPv6 trong ngoặc vuông, ví dụ `[::1]:8080`.\n\nCổng phải trong 1–65535. App nhận các bí danh SOCKS `socks` và `socks5h`; thông tin đăng nhập mã hoá phần trăm phải giải mã hợp lệ. Phân tích cú pháp địa chỉ khác với kiểm tra kết nối."
        }
      },
      {
        "title": {
          "en": "Check before relying on it",
          "vi": "Kiểm tra trước khi sử dụng"
        },
        "body": {
          "en": "Use the proxy check offered in the form and inspect the returned result. Correct a failed connection or authentication check before sending work. A successful proxy check is not proof that Google has granted the account access to Flow.\n\nIf Windows encryption is unavailable, the app blocks saving a proxy password rather than storing it unprotected.\n\nConnectivity checking is optional for saving; valid syntax, valid network preferences and an available vault for passwords are not optional. A previous check result is historical, not a live guarantee of the browser’s route.",
          "vi": "Dùng chức năng kiểm proxy trong biểu mẫu và đọc kết quả trả về. Sửa lỗi kết nối hoặc xác thực trước khi gửi việc. Kiểm proxy thành công không chứng minh Google đã cấp quyền Flow cho tài khoản.\n\nNếu mã hóa Windows không khả dụng, app chặn lưu mật khẩu proxy thay vì lưu không bảo vệ.\n\nKiểm tra kết nối không bắt buộc để lưu; cú pháp, lựa chọn mạng hợp lệ và kho bảo mật khả dụng khi có mật khẩu là bắt buộc. Kết quả kiểm trước đó chỉ là lịch sử, không bảo đảm tuyến hiện tại của trình duyệt."
        },
        "shot": "profile-proxy-check"
      },
      {
        "title": {
          "en": "Save and reopen Chrome",
          "vi": "Lưu rồi mở lại Chrome"
        },
        "body": {
          "en": "Choose **Save changes** when editing. Proxy or network preference changes made while Chrome is running apply when Chrome is reopened. Wait for ongoing work to finish before closing its browser.\n\nIf the proxy fails later, repair that route; the app does not silently fall back to your real IP.",
          "vi": "Chọn **Lưu thay đổi** khi sửa. Thay đổi proxy hoặc tùy chọn mạng lúc Chrome đang chạy sẽ áp dụng khi mở lại Chrome. Chờ công việc đang chạy hoàn tất trước khi đóng trình duyệt của nó.\n\nNếu proxy lỗi về sau, hãy sửa đường mạng đó; app không âm thầm dùng IP thật."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Inspect the running identity",
          "vi": "Kiểm danh tính đang chạy"
        },
        "body": {
          "en": "On a controlled running profile, use the profile menu’s identity check and compare the reported IP, time zone and language with your intention. This inspects what Chrome exposes; it does not guarantee anonymity, anti-detection or Flow eligibility.",
          "vi": "Với hồ sơ đang chạy Chrome có điều khiển, bạn dùng mục kiểm danh tính trong menu rồi so IP, múi giờ và ngôn ngữ với dự định. Đây là kiểm tra thông tin Chrome lộ ra, không bảo đảm ẩn danh, chống phát hiện hay quyền dùng Flow."
        },
        "shot": "profile-identity"
      }
    ],
    "success": {
      "en": "The profile saves the intended proxy and its reopened Chrome uses the updated configuration.",
      "vi": "Hồ sơ lưu đúng proxy và Chrome mở lại dùng cấu hình mới."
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
          "en": "Why does the old route still appear?",
          "vi": "Vì sao vẫn thấy đường mạng cũ?"
        },
        "a": {
          "en": "Saving does not reconfigure an already running Chrome. Finish current work and reopen that profile’s Chrome after saving.",
          "vi": "Lưu không đổi cấu hình Chrome đang chạy. Hoàn tất việc hiện tại rồi mở lại Chrome của hồ sơ sau khi lưu."
        }
      },
      {
        "q": {
          "en": "Can I share a screenshot of the proxy field?",
          "vi": "Có thể chia sẻ ảnh ô proxy không?"
        },
        "a": {
          "en": "Remove usernames, passwords, and other sensitive details first. Use masked information when asking for help.",
          "vi": "Hãy che tên đăng nhập, mật khẩu và thông tin nhạy cảm trước. Dùng thông tin đã che khi nhờ hỗ trợ."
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
      "vi": "Thêm nhiều hồ sơ"
    },
    "summary": {
      "en": "Preview a batch of proxy or no-proxy profiles before creating them.",
      "vi": "Xem trước nhóm hồ sơ dùng proxy hoặc không dùng proxy trước khi tạo."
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
          "en": "Open the batch dialog",
          "vi": "Mở hộp thoại tạo nhiều"
        },
        "body": {
          "en": "In Profiles, open Bulk → Add many profiles from a proxy list. Enter Name prefix, up to 40 characters; the planner generates numbered names avoiding existing profile names. This creates local profiles, not Google accounts or authenticated sessions.",
          "vi": "Trong Hồ sơ, bạn mở Hàng loạt → Thêm nhiều hồ sơ từ danh sách proxy. Nhập Tên bắt đầu bằng, tối đa 40 ký tự; app đánh số để tránh tên hồ sơ đã có. Đây là tạo hồ sơ cục bộ, không tạo tài khoản Google hay phiên đã đăng nhập."
        },
        "shot": "bulk-menu"
      },
      {
        "title": {
          "en": "Choose list or no-proxy creation",
          "vi": "Chọn danh sách hoặc tạo không proxy"
        },
        "body": {
          "en": "For proxy profiles choose **One proxy per line** and paste one proxy per line, without headings. Alternatively use the no-proxy mode and specify the count; these profiles use the machine’s IP.\n\nThe planner accepts up to 50 rows in a batch. Review any truncation notice and split a longer list into smaller batches.\n\nBlank lines and comment lines are ignored. In no-proxy mode the count is clamped to 1–50.",
          "vi": "Để tạo hồ sơ proxy, chọn **Mỗi dòng một proxy** và dán mỗi dòng một proxy, không có tiêu đề. Hoặc dùng chế độ không proxy và nhập số lượng; các hồ sơ đó dùng IP máy.\n\nBộ lập danh sách nhận tối đa 50 dòng mỗi đợt. Xem thông báo phần bị cắt và chia danh sách dài thành đợt nhỏ hơn.\n\nDòng trống và dòng chú thích được bỏ qua. Ở chế độ không proxy, số hồ sơ bị giới hạn trong 1–50."
        },
        "shot": "bulk-add"
      },
      {
        "title": {
          "en": "Review and check rows",
          "vi": "Xem trước và kiểm tra từng dòng"
        },
        "body": {
          "en": "Read Preview: invalid or duplicate proxy rows are skipped and rows beyond 50 are truncated. You may create the valid rows without fixing every rejected row. Check all proxies tests valid rows with three workers; failed connectivity checks are warnings and do not block creation.",
          "vi": "Bạn đọc Xem trước: dòng proxy sai hoặc trùng bị bỏ qua, các dòng quá 50 bị cắt. Bạn có thể tạo các dòng hợp lệ mà không cần sửa hết dòng lỗi. Kiểm tất cả proxy chạy ba lượt kiểm song song trên các dòng hợp lệ; lỗi kết nối là cảnh báo, không chặn tạo."
        }
      },
      {
        "title": {
          "en": "Create and sign in individually",
          "vi": "Tạo rồi đăng nhập từng hồ sơ"
        },
        "body": {
          "en": "Click **Create … profiles** and review the result for each row. If only some rows succeed, inspect the failures and existing cards before trying again.\n\nOn each new card, use **Open to sign in** and complete [Google sign-in](/docs/sign-in-google). Batch creation does not open and sign in all accounts for you.\n\nCreation runs sequentially and does not open Chrome automatically. If a later row fails, earlier profiles remain; inspect the cards before retrying, because a new preview can assign new numbered names and create additional profiles.",
          "vi": "Bấm **Tạo … hồ sơ** rồi xem kết quả từng dòng. Nếu chỉ một phần thành công, kiểm tra dòng lỗi và các thẻ đã có trước khi thử lại.\n\nTrên từng thẻ mới, dùng **Mở để đăng nhập** và hoàn tất [đăng nhập Google](/docs/sign-in-google). Tạo nhiều hồ sơ không tự mở và đăng nhập mọi tài khoản.\n\nApp tạo lần lượt và không tự mở Chrome. Nếu dòng sau thất bại, hồ sơ tạo trước vẫn còn; bạn kiểm tra thẻ trước khi thử lại vì bản xem trước mới có thể đánh số tên mới và tạo thêm hồ sơ."
        },
        "shot": "profiles-list"
      }
    ],
    "success": {
      "en": "The successful rows have profile cards, and each still has its own sign-in to complete.",
      "vi": "Các dòng tạo thành công có thẻ hồ sơ và từng hồ sơ vẫn cần đăng nhập riêng."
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
          "en": "Why was one proxy row excluded?",
          "vi": "Vì sao một dòng proxy bị loại?"
        },
        "a": {
          "en": "Read its preview error. The planner rejects invalid proxy syntax and duplicate proxy identities in the same list. Correct that row and review the batch again.",
          "vi": "Đọc lỗi trong phần xem trước. Bộ lập danh sách loại cú pháp proxy sai và proxy trùng trong cùng danh sách. Sửa dòng đó rồi kiểm tra lại đợt tạo."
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
      "vi": "Chờ khi tắt Chrome"
    },
    "summary": {
      "en": "Reduce browser memory for qualified video jobs without resubmitting accepted work.",
      "vi": "Giảm bộ nhớ trình duyệt cho việc video đủ điều kiện mà không gửi lại việc đã nhận."
    },
    "before": [
      {
        "en": "Open the desktop app, not the website preview with sample data.",
        "vi": "Mở app desktop, không dùng bản xem trước trên web với dữ liệu mẫu."
      },
      {
        "en": "Know which Google account and network route this profile should use.",
        "vi": "Xác định tài khoản Google và đường mạng bạn muốn dùng cho hồ sơ này."
      },
      {
        "en": "Start with one test video and keep track of its original profile and Queue entry.",
        "vi": "Bắt đầu bằng một video thử và theo dõi hồ sơ gốc cùng mục hàng chờ của nó."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Find the waiting choice",
          "vi": "Tìm lựa chọn lúc chờ"
        },
        "body": {
          "en": "Open **Settings → Automation → While Flow generates video**. The choices are **Keep Flow open**, **Light Chrome**, and **Close Chrome**.\n\nKeeping Flow open retains its page until download finishes. Light waiting retains a lightweight Chrome page. Chrome-off waiting can close the app-managed browser after Flow accepts a qualified job.",
          "vi": "Mở **Cài đặt → Tạo tự động → Trong lúc Flow làm video**. Các lựa chọn là **Giữ Flow mở**, **Chrome nghỉ nhẹ** và **Tắt Chrome**.\n\nGiữ Flow mở giữ trang đến khi tải xong. Nghỉ nhẹ giữ một trang Chrome nhẹ. Tắt Chrome có thể đóng trình duyệt do app quản lý sau khi Flow nhận việc đủ điều kiện."
        },
        "shot": "settings-auto"
      },
      {
        "title": {
          "en": "Test Chrome-off on a supported job",
          "vi": "Thử tắt Chrome với việc được hỗ trợ"
        },
        "body": {
          "en": "Select **Close Chrome**, then send a small video job. Closing happens only after acceptance is recorded and a valid status read succeeds. The app keeps the profile’s own network route while waiting and downloading.\n\nNot every model, output count, or operation qualifies. Read the scope text beside the setting; unsupported combinations continue with Chrome rather than being blocked from creation.\n\nClosed waiting is only used after Flow accepts a supported job, not immediately on submission. The app does not close Chrome you are using; unsupported combinations keep the full Flow tab.",
          "vi": "Chọn **Tắt Chrome**, rồi gửi một việc video nhỏ. App chỉ đóng sau khi ghi nhận Flow đã nhận việc và đọc trạng thái hợp lệ. Khi chờ và tải, app vẫn dùng đường mạng của hồ sơ.\n\nKhông phải mọi model, số đầu ra hoặc thao tác đều đủ điều kiện. Đọc phạm vi bên cạnh cài đặt; tổ hợp chưa hỗ trợ vẫn chạy với Chrome chứ không bị chặn tạo.\n\nChờ tắt Chrome chỉ bắt đầu sau khi Flow nhận việc được hỗ trợ, không phải ngay khi gửi. App không đóng Chrome bạn đang dùng; tổ hợp chưa hỗ trợ vẫn giữ trang Flow đầy đủ."
        }
      },
      {
        "title": {
          "en": "Let recovery follow the original job",
          "vi": "Để phục hồi theo dõi đúng việc gốc"
        },
        "body": {
          "en": "If status reading or downloading needs browser recovery, the app reopens the original profile and project to inspect or download the **same accepted job**, not to create another one.\n\nIf Google requires sign-in or verification, complete it yourself. A needs-attention or waiting deadline is not proof that Flow generation failed.",
          "vi": "Nếu đọc trạng thái hoặc tải cần phục hồi bằng trình duyệt, app mở lại hồ sơ và dự án gốc để kiểm tra hoặc tải **cùng việc đã nhận**, không tạo việc khác.\n\nNếu Google yêu cầu đăng nhập hoặc xác minh, bạn tự hoàn tất. Trạng thái cần kiểm tra hay hết thời gian chờ không chứng minh Flow đã tạo thất bại."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Keep concurrency conservative",
          "vi": "Giữ mức đồng thời thận trọng"
        },
        "body": {
          "en": "**Jobs at once per profile** applies only with **Close Chrome**. Its default is 1 and the setting permits up to 4. Raising it sends creation requests more densely to the same Google account; it does not increase Google entitlement.\n\nIf you switch back to keeping Flow open, detached work returns to browser tracking rather than being cancelled or recreated.",
          "vi": "**Việc cùng lúc mỗi hồ sơ** chỉ áp dụng khi chọn **Tắt Chrome**. Mặc định là 1 và cài đặt cho phép tối đa 4. Tăng số này khiến yêu cầu tạo dày hơn trên cùng tài khoản Google, không tăng quyền lợi Google.\n\nNếu chuyển về giữ Flow mở, việc đang theo dõi ngoài Chrome quay lại theo dõi bằng trình duyệt, không bị hủy hay tạo lại."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Check the supported scope",
          "vi": "Kiểm tra phạm vi hỗ trợ"
        },
        "body": {
          "en": "For text video, Omni 1.1 Flash, Veo 3.1 Lite and Fast support 1–4 outputs, Quality supports 1. Frames support Omni up to 2, Lite/Fast 1; ingredients support Omni/Lite/Fast 1. Editing a Flow-made clip supports Omni 1; extending supports Lite 1 and reopens Flow to export the scene. Images, upscales, uploaded-video edits and other combinations retain full browser waiting.",
          "vi": "Video từ câu lệnh hỗ trợ Omni 1.1 Flash, Veo 3.1 Lite và Fast 1–4 bản, Quality 1 bản. Khung hình hỗ trợ Omni tối đa 2, Lite/Fast 1; thành phần hỗ trợ Omni/Lite/Fast 1. Sửa clip do Flow tạo hỗ trợ Omni 1; kéo dài hỗ trợ Lite 1 và mở lại Flow để xuất cảnh. Ảnh, nâng cấp, sửa video tải lên và các tổ hợp khác vẫn chờ trong trình duyệt đầy đủ."
        }
      },
      {
        "title": {
          "en": "Follow progress without a frame",
          "vi": "Theo dõi khi không có hình"
        },
        "body": {
          "en": "Use Queue for the accepted job’s progress; a closed browser cannot supply a live screenshot. Light or closed tracking falls back to Flow for the same accepted job when necessary, including after its 15-minute tracking limit. Jobs at once per profile permits 1–4 only in closed-wait mode; it is not permission to duplicate an accepted job.",
          "vi": "Bạn xem tiến độ việc đã nhận trong hàng chờ; Chrome đã tắt không thể cung cấp hình trực tiếp. Khi cần, gồm lúc đạt giới hạn theo dõi 15 phút, chế độ nhẹ hoặc tắt chuyển về Flow để theo dõi đúng việc đã nhận. Việc cùng lúc mỗi hồ sơ cho phép 1–4 chỉ trong chế độ chờ tắt Chrome; đó không phải lý do gửi trùng việc đã nhận."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "A qualified accepted job can finish with Chrome closed, or recover through its original browser without duplicate submission.",
      "vi": "Việc đủ điều kiện đã được nhận có thể hoàn tất khi tắt Chrome, hoặc phục hồi qua trình duyệt gốc mà không gửi trùng."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why did Chrome stay open?",
          "vi": "Vì sao Chrome vẫn mở?"
        },
        "a": {
          "en": "The operation may be outside the qualified scope, its status control may have failed, or you may be actively using the browser. The app keeps Chrome when closing is not safe.",
          "vi": "Thao tác có thể ngoài phạm vi, kiểm tra đọc trạng thái chưa đạt hoặc bạn đang dùng trình duyệt. App giữ Chrome khi chưa an toàn để đóng."
        }
      },
      {
        "q": {
          "en": "Does Chrome reopening mean a second charge?",
          "vi": "Chrome mở lại có nghĩa bị tính phí lần hai không?"
        },
        "a": {
          "en": "Recovery is intended to read and download the accepted job, not click Create again. Inspect the original job before deciding to retry manually.",
          "vi": "Phục hồi nhằm đọc và tải việc đã nhận, không bấm tạo lần nữa. Kiểm tra việc gốc trước khi quyết định thử lại thủ công."
        }
      },
      {
        "q": {
          "en": "Can this bypass Google checks?",
          "vi": "Chế độ này vượt kiểm tra Google được không?"
        },
        "a": {
          "en": "No. Login, MFA, CAPTCHA, and account restrictions still require normal handling.",
          "vi": "Không. Đăng nhập, MFA, CAPTCHA và hạn chế tài khoản vẫn phải được xử lý bình thường."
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
      "vi": "Đọc trạng thái hồ sơ"
    },
    "summary": {
      "en": "Distinguish browser state, account readiness, network health, and job progress.",
      "vi": "Phân biệt trạng thái trình duyệt, tài khoản, mạng và tiến độ việc."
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
          "en": "Identify the right card",
          "vi": "Xác định đúng thẻ"
        },
        "body": {
          "en": "Locate the profile by its name and avatar. Check its network information before acting. Do not diagnose a stalled job from a different account’s Chrome window.\n\nThe app keeps each profile’s Chrome data separate.\n\nSession states distinguish likely signed in, needs Google sign-in and unknown. Chrome states distinguish plain open, controlled open, starting, stopping, error and stopped; an ordinary controlled-running card can omit the Chrome chip. Error or proxy-error summaries take priority over ready/running summaries.",
          "vi": "Tìm hồ sơ theo tên và hình đại diện. Kiểm tra thông tin mạng trước khi thao tác. Không chẩn đoán việc bị dừng bằng cửa sổ Chrome của tài khoản khác.\n\nApp giữ dữ liệu Chrome riêng cho từng hồ sơ.\n\nTrạng thái phiên phân biệt có vẻ đã đăng nhập, cần đăng nhập Google và chưa rõ phiên. Chrome phân biệt thường đang mở, có điều khiển đang mở, đang mở, đang đóng, lỗi và đã tắt; thẻ Chrome có điều khiển đang chạy bình thường có thể không hiện chip Chrome. Tóm tắt lỗi hoặc lỗi proxy được ưu tiên hơn sẵn sàng/đang mở."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Separate browser state from sign-in",
          "vi": "Phân biệt trình duyệt với đăng nhập"
        },
        "body": {
          "en": "An open Chrome process does not by itself prove that Google sign-in or Flow access is ready. If plain sign-in is in progress, finish it and click **Done**.\n\nUse [Google sign-in](/docs/sign-in-google) if Google asks for login or verification.",
          "vi": "Chrome đang mở không tự chứng minh đã đăng nhập Google hay sẵn sàng dùng Flow. Nếu đang đăng nhập Chrome thường, hoàn tất rồi bấm **Xong**.\n\nXem [đăng nhập Google](/docs/sign-in-google) nếu Google yêu cầu đăng nhập hoặc xác minh."
        },
        "shot": "profile-menu"
      },
      {
        "title": {
          "en": "Check network and credit separately",
          "vi": "Kiểm tra mạng và credit riêng"
        },
        "body": {
          "en": "A successful proxy check measures that route, not the account’s eligibility. Read errors where they occur and review [credit and cost](/docs/credits-and-cost) before assuming a displayed balance permits the next job.\n\nLocal credit caps can stop submission even when Google has credits available.",
          "vi": "Kiểm proxy thành công phản ánh đường mạng, không phải quyền dùng của tài khoản. Đọc lỗi tại nơi xuất hiện và xem [credit và chi phí](/docs/credits-and-cost) trước khi cho rằng số dư hiển thị cho phép gửi việc tiếp.\n\nTrần credit cục bộ có thể chặn gửi dù Google còn credit."
        },
        "shot": "profile-identity"
      },
      {
        "title": {
          "en": "Inspect the job itself",
          "vi": "Kiểm tra chính việc đang chạy"
        },
        "body": {
          "en": "Open [Queue](/docs/queue-overview) for the job’s progress and message. With Chrome-off waiting, a closed browser can be normal while Flow continues working.\n\nUse [Screens](/docs/screens-wall) or [Live viewer](/docs/live-viewer) when a controlled browser is available; do not recreate a job simply because no browser image is visible.",
          "vi": "Mở [hàng chờ](/docs/queue-overview) để xem tiến độ và thông báo của việc. Khi chờ tắt Chrome, trình duyệt đóng có thể là bình thường trong lúc Flow vẫn làm.\n\nDùng [màn hình](/docs/screens-wall) hoặc [xem trực tiếp](/docs/live-viewer) khi có trình duyệt điều khiển; đừng tạo lại chỉ vì chưa thấy hình trình duyệt."
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Find and repair the right card",
          "vi": "Tìm và sửa đúng thẻ"
        },
        "body": {
          "en": "Use the profile filters and search by name or note. The need-sign-in filter includes unknown sessions; reset the search if the card disappears. A failed card offers Fix proxy only for proxy errors, otherwise Edit profile; a saved proxy check may be older than the current route.",
          "vi": "Bạn dùng bộ lọc và tìm theo tên hoặc ghi chú. Bộ lọc cần đăng nhập gồm cả phiên chưa rõ; xoá tìm kiếm nếu không thấy thẻ. Thẻ lỗi chỉ hiện Sửa proxy cho lỗi proxy, còn lỗi khác hiện Sửa hồ sơ; kết quả kiểm proxy đã lưu có thể cũ hơn tuyến hiện tại."
        },
        "shot": "profiles-list"
      },
      {
        "title": {
          "en": "Close before deleting",
          "vi": "Đóng trước khi xoá"
        },
        "body": {
          "en": "Finish jobs, close Chrome and wait until it has stopped before deleting from the profile menu. Confirm the named profile only if you intend to remove its Chrome data and metadata; there is no undo. If folder removal fails, wait a few seconds for background Chrome to exit and try again.",
          "vi": "Bạn chờ việc xong, đóng Chrome và đợi tắt hẳn trước khi xoá từ menu hồ sơ. Chỉ xác nhận đúng tên khi muốn xoá dữ liệu Chrome và hồ sơ; không có hoàn tác. Nếu xoá thư mục thất bại, bạn đợi vài giây cho Chrome nền thoát rồi thử lại."
        },
        "shot": "profile-menu"
      }
    ],
    "success": {
      "en": "You can identify whether the next action belongs to Chrome, Google sign-in, the proxy, or a particular job.",
      "vi": "Bạn xác định được cần xử lý Chrome, đăng nhập Google, proxy hay một việc cụ thể."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "The browser is closed but the job is running. Is that wrong?",
          "vi": "Trình duyệt đóng nhưng việc đang chạy, có lỗi không?"
        },
        "a": {
          "en": "Not necessarily. With Chrome-off waiting, accepted qualified jobs are tracked without Chrome. Check the job’s message and selected waiting mode.",
          "vi": "Chưa chắc. Khi chọn tắt Chrome, việc đủ điều kiện đã nhận được theo dõi ngoài Chrome. Kiểm tra thông báo việc và chế độ chờ."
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
      "sign-in-google",
      "chrome-off-waiting",
      "queue-overview",
      "credits-and-cost"
    ],
    "updated": "2026-11-05",
    "appScreen": "profiles"
  }
];
