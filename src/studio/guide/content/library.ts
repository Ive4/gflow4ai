import type { GuideArticle } from "../types";

export const LIBRARY: GuideArticle[] = [
  {
    "slug": "library-browse",
    "title": {
      "en": "Browse and manage the library",
      "vi": "Duyệt và quản lý Thư viện"
    },
    "summary": {
      "en": "Find saved results, inspect them and delete selected local files deliberately.",
      "vi": "Tìm kết quả đã lưu, kiểm tra và chủ động xóa tệp đã chọn trên máy."
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "vi": "Có ảnh hoặc video hoàn tất được tạo qua app."
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "vi": "Giữ hồ sơ nguồn sẵn sàng cho thao tác Flow và khôi phục tải."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Filter and search results",
          "vi": "Lọc và tìm kết quả"
        },
        "body": {
          "en": "Open **Library** and choose **All**, **Video**, **Image** or **Favorites**. Search with **Search by prompt…**; search matches prompt text, not filenames or every field. Only completed jobs contribute results, newest finished jobs first. Matching ignores letter case; an unaccented query matches accented text, while an accented query keeps its accents.",
          "vi": "Mở **Thư viện** rồi chọn **Tất cả**, **Video**, **Ảnh** hoặc **Yêu thích**. Tìm bằng **Tìm theo câu lệnh…**; ô này tìm nội dung câu lệnh, không tìm tên tệp hay mọi trường. Chỉ việc hoàn tất có kết quả trong danh sách, việc xong gần nhất đứng trước. Tìm kiếm không phân biệt chữ hoa/thường; từ khóa không dấu tìm được chữ có dấu, còn từ khóa có dấu chỉ khớp đúng dấu."
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Load older tracked results",
          "vi": "Tải kết quả cũ được theo dõi"
        },
        "body": {
          "en": "If needed, choose **Load more older results from your computer** when offered. The initial snapshot contains up to 400 jobs; each request adds 200, up to 5,000 jobs. This is a local job index, not a browser of all disk files or pre-existing Flow projects.",
          "vi": "Khi cần, chọn **Tải thêm kết quả cũ hơn từ máy** nếu có. Dữ liệu ban đầu chứa tối đa 400 việc; mỗi lần tải thêm 200, tối đa 5.000 việc. Đây là chỉ mục việc trên máy, không duyệt mọi tệp trên đĩa hay dự án Flow có sẵn."
        }
      },
      {
        "title": {
          "en": "Inspect and favorite an item",
          "vi": "Kiểm tra và đánh dấu yêu thích"
        },
        "body": {
          "en": "Click a thumbnail to open its viewer and play a video. Review the profile, file, dimensions and credit information; choose **Favorites** to find it through the favorites filter later. Use the previous/next controls or arrow keys, and Esc to close; arrows do not navigate while an input, text area or video has focus.",
          "vi": "Bấm ảnh thu nhỏ để mở khung xem và phát video. Xem hồ sơ, tệp, kích thước và thông tin credit; chọn **Yêu thích** để tìm lại bằng bộ lọc yêu thích. Dùng nút trước/sau hoặc phím mũi tên, Esc để đóng; mũi tên không chuyển mục khi ô nhập, vùng văn bản hoặc video đang được chọn."
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Select visible items",
          "vi": "Chọn các mục đang thấy"
        },
        "body": {
          "en": "Close the viewer and choose **Select multiple**, then click the intended thumbnails or use the select-all button with its visible count. Changing the filter or search clears your selection. Review the selected count again before any bulk action.",
          "vi": "Đóng khung xem và chọn **Chọn nhiều**, rồi bấm các ảnh thu nhỏ cần chọn hoặc nút chọn tất cả có số mục đang thấy. Đổi bộ lọc hoặc tìm kiếm sẽ bỏ lựa chọn hiện tại. Kiểm tra lại số mục đã chọn trước thao tác hàng loạt."
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Delete local files deliberately",
          "vi": "Chủ động xóa tệp trên máy"
        },
        "body": {
          "en": "Choose **Delete from computer** and read the confirmation before approving. This deletes the selected local files and removes their Library entries, not the copies in Flow. Use **Done** to leave selection mode without deleting; use **Open folder** when available to inspect the results folder instead.",
          "vi": "Chọn **Xoá khỏi máy** và đọc xác nhận trước khi đồng ý. Thao tác xóa các tệp đã chọn trên máy và mục Thư viện tương ứng, không xóa bản trong Flow. Dùng **Xong** để thoát chế độ chọn mà không xóa; dùng **Mở thư mục** khi có để kiểm tra thư mục kết quả."
        }
      }
    ],
    "success": {
      "en": "You can find and inspect the intended result, with only explicitly confirmed local files deleted.",
      "vi": "Bạn tìm và kiểm tra được kết quả cần dùng; chỉ tệp trên máy đã xác nhận mới bị xóa."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the library empty?",
          "vi": "Vì sao Thư viện trống?"
        },
        "a": {
          "en": "Clear search and filters, check that jobs finished, and load older results when offered. Clearing jobs in Queue also removes their indexed Library results, but leaves files on disk.",
          "vi": "Bỏ tìm kiếm và bộ lọc, kiểm tra việc đã hoàn tất rồi tải kết quả cũ khi có. Dọn việc trong Hàng chờ cũng bỏ kết quả khỏi chỉ mục Thư viện nhưng giữ tệp trên đĩa."
        }
      },
      {
        "q": {
          "en": "Why did my selection disappear?",
          "vi": "Vì sao mất lựa chọn?"
        },
        "a": {
          "en": "Changing search or filter clears selection so hidden items are not carried into a bulk action. Select the visible items again.",
          "vi": "Đổi tìm kiếm hoặc bộ lọc sẽ bỏ lựa chọn để mục bị ẩn không đi theo vào thao tác hàng loạt. Chọn lại các mục đang thấy."
        }
      },
      {
        "q": {
          "en": "Why does a demo video show a still image?",
          "vi": "Vì sao video mẫu chỉ hiện ảnh tĩnh?"
        },
        "a": {
          "en": "The preview can use a poster instead of a sample video and labels that limitation. Inspect a real saved video for playback verification.",
          "vi": "Bản xem trước có thể dùng ảnh đại diện thay video mẫu và có thông báo giới hạn này. Kiểm tra video thực đã lưu để xác nhận phát được."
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
      "vi": "Tải và khôi phục kết quả"
    },
    "summary": {
      "en": "Recover existing Flow outputs without accidentally requesting a new generation.",
      "vi": "Khôi phục kết quả Flow hiện có mà không vô tình yêu cầu lượt tạo mới."
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "vi": "Có ảnh hoặc video hoàn tất được tạo qua app."
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "vi": "Giữ hồ sơ nguồn sẵn sàng cho thao tác Flow và khôi phục tải."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check generation and download stages",
          "vi": "Kiểm tra giai đoạn tạo và tải"
        },
        "body": {
          "en": "Check Queue before submitting anything again. Flow generation is followed by local download; an accepted result can exist in Flow even if saving failed. Use the existing job’s recovery action rather than sending the prompt again.",
          "vi": "Kiểm tra Hàng chờ trước khi gửi lại bất cứ thứ gì. Sau khi Flow tạo là bước tải về máy; kết quả đã nhận có thể tồn tại trong Flow dù lưu lỗi. Dùng thao tác khôi phục của việc hiện có thay vì gửi lại câu lệnh."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Locate files on disk",
          "vi": "Tìm tệp trên đĩa"
        },
        "body": {
          "en": "In Library, use **Open folder** when available, or open an item and use its reveal-in-folder action. The default folder is `Documents\\Flow Studio`, unless changed in settings, with a `YYYY-MM-DD` creation-day subfolder. Filenames contain a timestamp, prompt slug, eight-character job ID and one-based output index; variants can add `-1080p`, `-720p`, `-ext` or `-edit`.",
          "vi": "Trong Thư viện, dùng **Mở thư mục** khi có, hoặc mở một mục và dùng thao tác hiện tệp trong thư mục. Thư mục mặc định là `Documents\\Flow Studio`, trừ khi đổi trong cài đặt, với thư mục con ngày tạo `YYYY-MM-DD`. Tên tệp có thời gian, câu lệnh rút gọn, mã việc tám ký tự và số bản tính từ một; bản biến thể có thể thêm `-1080p`, `-720p`, `-ext` hoặc `-edit`."
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Recover the existing output",
          "vi": "Khôi phục kết quả hiện có"
        },
        "body": {
          "en": "For an accepted job with unsaved results, choose **Download results again** in Queue. For a missing local file, open its Library entry and choose **Download again from Flow** when offered. These recover existing outputs without a new generation or additional generation credits; **Generate again…** instead creates new work and requires confirmation.",
          "vi": "Với việc đã nhận còn kết quả chưa lưu, chọn **Tải lại kết quả** trong Hàng chờ. Nếu thiếu tệp trên máy, mở mục Thư viện rồi chọn **Tải lại từ Flow** khi có. Đây là khôi phục kết quả hiện có, không tạo lượt mới hay tốn thêm credit tạo; ngược lại, **Tạo lại…** tạo việc mới và cần xác nhận."
        }
      },
      {
        "title": {
          "en": "Restore source authorization and verify",
          "vi": "Khôi phục quyền nguồn và kiểm tra"
        },
        "body": {
          "en": "Keep the original profile signed in with a working network route. If a signed download link returns 401/403, the app can fall back to downloading through that profile’s Chrome; fix its session or connection if recovery still fails. Wait for saving to finish, then reopen and play or inspect the local result.",
          "vi": "Giữ hồ sơ gốc đăng nhập và có đường mạng hoạt động. Nếu link tải ký sẵn trả 401/403, app có thể dự phòng tải qua Chrome của hồ sơ đó; sửa phiên hoặc kết nối nếu vẫn lỗi. Chờ lưu xong rồi mở lại để phát hoặc kiểm tra kết quả trên máy."
        },
        "shot": "library-lightbox"
      }
    ],
    "success": {
      "en": "The existing output is saved locally and opens from Library.",
      "vi": "Kết quả hiện có được lưu trên máy và mở được từ Thư viện."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Does 403 require a new generation?",
          "vi": "403 có buộc tạo mới không?"
        },
        "a": {
          "en": "No. Restore the source profile’s authorization and retry recovery of the existing output. A new submission may cost credits again.",
          "vi": "Không. Khôi phục quyền của hồ sơ nguồn rồi thử khôi phục kết quả hiện có. Gửi mới có thể tốn credit lần nữa."
        }
      },
      {
        "q": {
          "en": "Why is download recovery absent?",
          "vi": "Vì sao không có khôi phục tải?"
        },
        "a": {
          "en": "The app needs a known Flow reference to locate the old result. Without it, inspect the original project rather than assuming regeneration is free.",
          "vi": "App cần tham chiếu Flow đã biết để tìm kết quả cũ. Nếu thiếu, kiểm tra dự án gốc thay vì cho rằng tạo lại miễn phí."
        }
      },
      {
        "q": {
          "en": "Where did cleared results go?",
          "vi": "Kết quả đã dọn đi đâu?"
        },
        "a": {
          "en": "Queue cleanup removes the job index and Library listing, not the files. Browse the configured results folder in Windows.",
          "vi": "Dọn Hàng chờ bỏ chỉ mục việc và danh sách Thư viện, không xóa tệp. Mở thư mục kết quả đã đặt bằng Windows."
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
      "vi": "Mở kết quả trong Flow"
    },
    "summary": {
      "en": "Open a tracked result in its original profile and project without generating again.",
      "vi": "Mở kết quả được theo dõi trong hồ sơ và dự án gốc mà không tạo lại."
    },
    "before": [
      {
        "en": "Have a completed image or video created through the app.",
        "vi": "Có ảnh hoặc video hoàn tất được tạo qua app."
      },
      {
        "en": "Keep the source profile available for Flow actions and download recovery.",
        "vi": "Giữ hồ sơ nguồn sẵn sàng cho thao tác Flow và khôi phục tải."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the tracked result",
          "vi": "Mở kết quả được theo dõi"
        },
        "body": {
          "en": "In Library, click the result thumbnail. Inspect its source profile and prompt so you do not open an unrelated output. The app needs recorded Flow project and asset information for the Flow-opening action.",
          "vi": "Trong Thư viện, bấm ảnh thu nhỏ của kết quả. Kiểm tra hồ sơ nguồn và câu lệnh để không mở nhầm kết quả khác. App cần thông tin dự án và tài nguyên Flow đã ghi để có thao tác mở Flow."
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Choose the Flow action",
          "vi": "Chọn thao tác Flow"
        },
        "body": {
          "en": "Choose **Open in Flow** when available among the result actions. The app uses the recorded source profile and project, not whichever Chrome window you last opened. This opens existing work; it does not submit another generation.",
          "vi": "Chọn **Mở trong Flow** khi có trong các thao tác kết quả. App dùng hồ sơ nguồn và dự án đã ghi, không dùng cửa sổ Chrome bạn mở gần nhất. Thao tác mở việc hiện có, không gửi lượt tạo khác."
        }
      },
      {
        "title": {
          "en": "Wait for the source profile",
          "vi": "Chờ hồ sơ nguồn"
        },
        "body": {
          "en": "If the profile is running a job, wait until it finishes before trying again. Restore sign-in or network access on that profile if necessary. Do not switch to another account expecting it to own the same project.",
          "vi": "Nếu hồ sơ đang chạy việc, chờ xong rồi thử lại. Khôi phục đăng nhập hoặc mạng trên hồ sơ đó nếu cần. Đừng đổi tài khoản rồi mong tài khoản khác sở hữu cùng dự án."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Inspect the existing project",
          "vi": "Kiểm tra dự án hiện có"
        },
        "body": {
          "en": "In Chrome, check the project and existing output before doing anything further. Manual generation inside Flow is separate work and may cost credits. In the website preview, the action does not open real Chrome; use the desktop app for this workflow.",
          "vi": "Trong Chrome, kiểm tra dự án và kết quả hiện có trước khi làm tiếp. Tạo thủ công trong Flow là việc riêng và có thể tốn credit. Trong bản xem trước trên web, thao tác không mở Chrome thật; dùng app máy tính cho quy trình này."
        }
      }
    ],
    "success": {
      "en": "The original profile opens the recorded Flow project for inspection.",
      "vi": "Hồ sơ gốc mở dự án Flow đã ghi để bạn kiểm tra."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is Open in Flow absent?",
          "vi": "Vì sao không có Mở trong Flow?"
        },
        "a": {
          "en": "The result needs recorded Flow source information. A local file alone is not enough to reconstruct its project.",
          "vi": "Kết quả cần thông tin nguồn Flow đã ghi. Chỉ có tệp trên máy không đủ dựng lại dự án."
        }
      },
      {
        "q": {
          "en": "Why is opening blocked while busy?",
          "vi": "Vì sao bị chặn khi hồ sơ bận?"
        },
        "a": {
          "en": "The app avoids interfering with a running job on the same profile. Wait for it to finish, then open the result again.",
          "vi": "App tránh can thiệp việc đang chạy trên cùng hồ sơ. Chờ việc xong rồi mở lại kết quả."
        }
      },
      {
        "q": {
          "en": "Can this import my other Flow projects?",
          "vi": "Thao tác này có nhập dự án Flow khác không?"
        },
        "a": {
          "en": "No. It opens tracked source work; Library is not a general project browser or importer.",
          "vi": "Không. Thao tác mở việc nguồn đã theo dõi; Thư viện không phải trình duyệt hay công cụ nhập mọi dự án."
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
