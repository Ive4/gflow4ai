import type { GuideArticle } from "../types";

export const SCREENS: GuideArticle[] = [
  {
    "slug": "screens-wall",
    "chapter": "screens",
    "order": 1,
    "title": {
      "en": "Monitor the screens wall",
      "vi": "Theo dõi Màn hình"
    },
    "summary": {
      "en": "Monitor the screens wall. Follow the controls and check the result before continuing.",
      "vi": "Theo dõi Màn hình. Làm theo các điều khiển và kiểm tra kết quả trước khi tiếp tục."
    },
    "before": [
      {
        "en": "Have at least one profile configured in Flow Studio.",
        "vi": "Có ít nhất một hồ sơ được cấu hình trong Flow Studio."
      },
      {
        "en": "Know which profile you intend to inspect; avoid manual changes while automation is using its composer.",
        "vi": "Biết hồ sơ cần kiểm tra; tránh sửa thủ công khi tự động hoá đang dùng ô soạn của hồ sơ đó."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the profile wall",
          "vi": "Mở màn hình tổng hợp"
        },
        "body": {
          "en": "Open **Browsers**. Open Chrome for the profiles you want to watch; running Chrome sessions appear together here.\n\nRead the header for the number of open/resting sessions and the screenshot refresh interval, or the notice that image updates are disabled in Settings.\n\nThe wall includes starting browsers and plain sign-in Chrome, but plain Chrome has no controllable image. If no Chrome is open, use the profile-name start buttons; closed profiles are not live tiles.",
          "vi": "Mở **Màn hình**. Mở Chrome cho hồ sơ muốn xem; các phiên Chrome đang mở xuất hiện cùng nhau tại đây.\n\nĐọc phần đầu để biết số phiên mở/nghỉ và khoảng cập nhật hình, hoặc thông báo đã tắt cập nhật hình trong Cài đặt.\n\nMàn này gồm cả trình duyệt đang mở và Chrome thường để đăng nhập, nhưng Chrome thường không có hình điều khiển được. Nếu chưa mở Chrome nào, bạn dùng nút tên hồ sơ để mở; hồ sơ tắt không phải ô hình trực tiếp."
        },
        "shot": "browsers-wall"
      },
      {
        "title": {
          "en": "Adjust the overview",
          "vi": "Điều chỉnh tổng quan"
        },
        "body": {
          "en": "Use **Tile size** → **Small**, **Medium** or **Large** to change tile size. Choose **Arrange windows** when available to arrange actual open Chrome windows into a desktop grid.\n\nClick a profile screen to open the large viewer and inspect its tabs.\n\nOnly controlled Chrome tiles open the interactive viewer. Tiling brings real controlled Chrome windows onto the desktop; it does not merely rearrange the wall tiles.",
          "vi": "Dùng **Cỡ màn** → **Nhỏ**, **Vừa** hoặc **Lớn** để đổi cỡ ô. Chọn **Xếp cửa sổ** khi có để xếp các cửa sổ Chrome thực đang mở thành lưới trên màn hình máy.\n\nBấm màn hình hồ sơ để mở khung xem lớn và kiểm tra tab.\n\nChỉ ô Chrome có điều khiển mở khung xem tương tác. Xếp cửa sổ đưa cửa sổ Chrome có điều khiển thật ra desktop, không chỉ sắp lại ô trên màn hình."
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Distinguish resting from failure",
          "vi": "Phân biệt nghỉ với lỗi"
        },
        "body": {
          "en": "A profile can have Chrome off while Flow continues generating and the app checks results over the network. This is not automatically a stopped job.\n\nOpening Chrome to inspect that profile returns the job to browser-based monitoring. Use **Queue** for the authoritative job stage.",
          "vi": "Hồ sơ có thể tắt Chrome trong khi Flow vẫn tạo và app hỏi kết quả qua mạng. Đây không tự động là việc đã dừng.\n\nMở Chrome để xem hồ sơ đó đưa việc về theo dõi trong trình duyệt. Dùng Hàng chờ để biết giai đoạn việc chính xác."
        }
      },
      {
        "title": {
          "en": "Restore image refresh if needed",
          "vi": "Bật lại cập nhật hình khi cần"
        },
        "body": {
          "en": "In Settings → General, choose a 2-, 5- or 10-second live-image interval instead of Off. Off disables automatic thumbnails, not the app’s network connection or queue. For a resting profile, Open to view starts Chrome rather than showing an old live frame.",
          "vi": "Trong Cài đặt → Chung, bạn chọn cập nhật hình mỗi 2, 5 hoặc 10 giây thay vì Tắt. Tắt chỉ dừng cập nhật hình tự động, không ngắt mạng hay hàng chờ. Với hồ sơ đang nghỉ, Mở để xem khởi động Chrome chứ không hiện lại hình cũ như hình trực tiếp."
        },
        "shot": "settings-general"
      }
    ],
    "success": {
      "en": "You can identify active, resting and closed profiles and open the intended viewer.",
      "vi": "Bạn phân biệt được hồ sơ đang mở, đang nghỉ và đã tắt, rồi mở đúng khung xem."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is there no live screen?",
          "vi": "Vì sao không có màn hình trực tiếp?"
        },
        "a": {
          "en": "Check whether Chrome is open or resting and whether image refresh is enabled in Settings. A closed Chrome has no live page to show.",
          "vi": "Kiểm tra Chrome đang mở hay nghỉ và cập nhật hình có bật trong Cài đặt không. Chrome đã tắt không có trang trực tiếp để hiển thị."
        }
      },
      {
        "q": {
          "en": "Does opening a resting profile cancel generation?",
          "vi": "Mở hồ sơ đang nghỉ có huỷ tạo không?"
        },
        "a": {
          "en": "It changes monitoring back to Chrome; it is not a cancellation action. Check the queue before making manual edits.",
          "vi": "Thao tác chuyển theo dõi về Chrome, không phải huỷ. Kiểm tra hàng chờ trước khi chỉnh thủ công."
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
      "vi": "Dùng khung xem Chrome trực tiếp"
    },
    "summary": {
      "en": "Use the live Chrome viewer. Follow the controls and check the result before continuing.",
      "vi": "Dùng khung xem Chrome trực tiếp. Làm theo các điều khiển và kiểm tra kết quả trước khi tiếp tục."
    },
    "before": [
      {
        "en": "Have at least one profile configured in Flow Studio.",
        "vi": "Có ít nhất một hồ sơ được cấu hình trong Flow Studio."
      },
      {
        "en": "Know which profile you intend to inspect; avoid manual changes while automation is using its composer.",
        "vi": "Biết hồ sơ cần kiểm tra; tránh sửa thủ công khi tự động hoá đang dùng ô soạn của hồ sơ đó."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the correct profile",
          "vi": "Mở đúng hồ sơ"
        },
        "body": {
          "en": "Click a screen in **Browsers** to open its viewer. Confirm the profile name before typing or signing in. Use **Previous profile (←)** and **Next profile (→)** to move between profiles when available.",
          "vi": "Bấm một màn hình trong Màn hình để mở khung xem. Xác nhận tên hồ sơ trước khi nhập hoặc đăng nhập. Dùng **Hồ sơ trước (←)** và **Hồ sơ sau (→)** để chuyển khi có."
        },
        "shot": "browsers-wall"
      },
      {
        "title": {
          "en": "Interact without disrupting work",
          "vi": "Thao tác mà không làm gián đoạn việc"
        },
        "body": {
          "en": "When controlled Chrome supports input and no job is active on that profile, click the frame to focus it, then click, drag, scroll or type. Click outside the frame when you want keyboard input to stop going to Chrome. During an active job the frame is read-only, not just during submission.\n\nUse the real Chrome window for native dialogs or context menus. Avoid changing tabs or closing them while automation is working, even though those tab controls remain available.",
          "vi": "Khi Chrome có điều khiển hỗ trợ nhập và hồ sơ không có việc đang chạy, bạn bấm khung để lấy tiêu điểm rồi bấm, kéo, cuộn hoặc gõ. Bấm ra ngoài khi muốn bàn phím ngừng gửi vào Chrome. Khi có việc đang chạy, khung chỉ xem được, không chỉ riêng lúc gửi việc.\n\nBạn dùng cửa sổ Chrome thật cho hộp thoại hoặc menu ngữ cảnh gốc. Tránh đổi hay đóng tab lúc tự động hoá làm việc, dù nút thao tác tab vẫn còn dùng được."
        },
        "shot": "viewer"
      },
      {
        "title": {
          "en": "Close the viewer, not the session",
          "vi": "Đóng khung xem, không đóng phiên"
        },
        "body": {
          "en": "Choose **Close (Esc)** to dismiss the viewer. **Close Chrome** is a different action that stops the profile browser, so do not use it merely to leave the enlarged view.\n\nFor sign-in in ordinary Chrome, follow the sign-in completion flow so the app can reopen controlled Chrome with the saved session.\n\nEscape or clicking the backdrop closes only the viewer. Left/right arrow navigation changes profiles except when an INPUT field is focused; avoid those keys when you do not mean to switch. Plain Chrome must be brought to the desktop for sign-in; it has no controllable preview.",
          "vi": "Chọn **Đóng (Esc)** để đóng khung xem. **Đóng Chrome** là thao tác khác, dừng trình duyệt hồ sơ; đừng dùng chỉ để thoát khung xem lớn.\n\nNếu đăng nhập bằng Chrome thường, làm theo luồng hoàn tất đăng nhập để app mở lại Chrome có điều khiển với phiên đã lưu.\n\nEscape hoặc bấm nền ngoài chỉ đóng khung xem. Phím mũi tên trái/phải chuyển hồ sơ trừ khi đang tập trung vào ô INPUT; bạn tránh bấm nếu không muốn chuyển. Chrome thường phải được đưa ra desktop để đăng nhập, không có hình xem điều khiển được."
        },
        "shot": "viewer-plain"
      },
      {
        "title": {
          "en": "Open an address in a new tab",
          "vi": "Mở địa chỉ trong tab mới"
        },
        "body": {
          "en": "Under the tab list, enter an address and press Enter or use Open new tab. An address without a scheme gets `https://` automatically. Check the profile name before navigation, and leave the working Flow tab intact.",
          "vi": "Dưới danh sách tab, bạn nhập địa chỉ rồi nhấn Enter hoặc bấm Mở tab mới. Địa chỉ không có giao thức sẽ được thêm `https://`. Bạn kiểm tra tên hồ sơ trước khi mở và giữ nguyên tab Flow đang làm việc."
        }
      }
    ],
    "success": {
      "en": "You can inspect the right Chrome session and leave the viewer without unintentionally closing the browser.",
      "vi": "Bạn kiểm tra được đúng phiên Chrome và rời khung xem mà không vô tình đóng trình duyệt."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can I not use a native Chrome menu in the frame?",
          "vi": "Vì sao không dùng được menu riêng Chrome trong khung?"
        },
        "a": {
          "en": "Bring the real Chrome window onto the desktop for its native menus/dialogs, then return it to the app.",
          "vi": "Đưa cửa sổ Chrome thật ra màn hình máy để dùng menu/hộp thoại riêng rồi đưa lại vào app."
        }
      },
      {
        "q": {
          "en": "Did Esc close Chrome?",
          "vi": "Esc có đóng Chrome không?"
        },
        "a": {
          "en": "The viewer close action dismisses the view. The separate **Close Chrome** control stops the browser.",
          "vi": "Thao tác đóng khung xem chỉ đóng phần xem. Điều khiển Đóng Chrome riêng mới dừng trình duyệt."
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
      "screens-wall",
      "sign-in-google",
      "chrome-off-waiting"
    ],
    "appScreen": "screens",
    "updated": "2026-11-05"
  }
];
