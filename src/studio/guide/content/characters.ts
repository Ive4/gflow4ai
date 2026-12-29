import type { GuideArticle } from "../types";

export const CHARACTERS: GuideArticle[] = [
  {
    "slug": "create-character",
    "title": {
      "en": "Create and use a character",
      "vi": "Tạo và dùng nhân vật"
    },
    "summary": {
      "en": "Save a local character with a required portrait, then select it with @ in Studio.",
      "vi": "Lưu nhân vật trên máy với chân dung bắt buộc rồi chọn bằng @ trong Studio."
    },
    "before": [
      {
        "en": "Prepare a portrait image you have permission to use, no larger than 20 MiB.",
        "vi": "Chuẩn bị ảnh chân dung bạn có quyền dùng, không quá 20 MiB."
      },
      {
        "en": "Choose a distinct name and decide whether you need a saved voice.",
        "vi": "Chọn tên riêng và quyết định có cần giọng lưu sẵn không."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the character form",
          "vi": "Mở biểu mẫu nhân vật"
        },
        "body": {
          "en": "Open **Characters & voices** and choose **New character**, or the first-character button on an empty screen. Characters are stored on this PC; saving one does not immediately create a Flow copy.",
          "vi": "Mở **Nhân vật & giọng** và chọn **Nhân vật mới**, hoặc nút tạo nhân vật đầu tiên khi màn trống. Nhân vật lưu trên máy này; lưu không tạo ngay bản sao trong Flow."
        },
        "shot": "characters-list"
      },
      {
        "title": {
          "en": "Enter identity and images",
          "vi": "Nhập thông tin và ảnh"
        },
        "body": {
          "en": "Enter **Name** (up to 40 characters) and **Personality / description** (up to 500). Add the required **Portrait**; **Full body (optional)** can be left empty. Duplicate names are rejected after name normalization.",
          "vi": "Nhập **Tên** (tối đa 40 ký tự) và **Tính cách / mô tả** (tối đa 500). Thêm **Chân dung** bắt buộc; có thể bỏ trống **Toàn thân (tuỳ chọn)**. App từ chối tên trùng sau khi chuẩn hóa."
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Choose a voice mode",
          "vi": "Chọn kiểu giọng"
        },
        "body": {
          "en": "Leave Flow to choose, select a preset, or configure a custom voice. Custom voice needs a base voice and sample line; see [Voices](/docs/voices) before saving if you want repeatable settings.",
          "vi": "Để Flow tự chọn, chọn giọng có sẵn hoặc thiết lập giọng tùy chỉnh. Giọng tùy chỉnh cần giọng gốc và câu thoại mẫu; xem [Giọng nói](/docs/voices) trước khi lưu nếu bạn muốn dùng lại thiết lập."
        },
        "shot": "character-voices"
      },
      {
        "title": {
          "en": "Create and protect your changes",
          "vi": "Tạo và giữ thay đổi"
        },
        "body": {
          "en": "Choose **Create character** for a new record; **Save** is for an existing character. Correct any inline validation errors and wait for the created/saved notification. Closing with unsaved edits asks **Discard changes?**; keep editing unless you intend to lose them.",
          "vi": "Chọn **Tạo nhân vật** khi tạo mới; **Lưu** dành cho nhân vật đã có. Sửa lỗi ngay trong biểu mẫu và chờ thông báo đã tạo/đã lưu. Đóng khi chưa lưu sẽ hỏi **Bỏ thay đổi?**; tiếp tục sửa nếu bạn không muốn mất thay đổi."
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Select the saved character in Studio",
          "vi": "Chọn nhân vật đã lưu trong Studio"
        },
        "body": {
          "en": "Type `@` in the prompt and select the character from the list. The chip is the reference; an ordinary typed name is not. The app builds or updates its Flow copy on the receiving profile during asset preparation, or you can sync ahead of time.",
          "vi": "Gõ `@` trong câu lệnh rồi chọn nhân vật từ danh sách. Thẻ nhân vật mới là tham chiếu; chỉ gõ tên thông thường thì không. App dựng hoặc cập nhật bản Flow trên hồ sơ nhận việc khi chuẩn bị tài nguyên, hoặc bạn có thể đồng bộ trước."
        },
        "shot": "composer-character"
      }
    ],
    "success": {
      "en": "The character appears in the local list and as a selected chip in your Studio draft.",
      "vi": "Nhân vật xuất hiện trong danh sách trên máy và thành thẻ đã chọn trong bản nháp Studio."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I save without a portrait?",
          "vi": "Vì sao không lưu được khi thiếu chân dung?"
        },
        "a": {
          "en": "A portrait is required; full-body art is optional. Choose a valid image within the 20 MiB limit, then create again.",
          "vi": "Chân dung là bắt buộc; ảnh toàn thân là tùy chọn. Chọn ảnh hợp lệ trong giới hạn 20 MiB rồi tạo lại."
        }
      },
      {
        "q": {
          "en": "Why is my name rejected?",
          "vi": "Vì sao tên bị từ chối?"
        },
        "a": {
          "en": "Use a nonempty name of at most 40 characters that does not duplicate another local character. Change the name rather than creating an ambiguous duplicate.",
          "vi": "Dùng tên không rỗng, tối đa 40 ký tự và không trùng nhân vật khác trên máy. Đổi tên thay vì tạo bản trùng khó phân biệt."
        }
      },
      {
        "q": {
          "en": "Does local deletion remove Flow copies?",
          "vi": "Xóa trên máy có xóa bản Flow không?"
        },
        "a": {
          "en": "No. The local delete confirmation removes the local character, not the character or voice copies already in Flow.",
          "vi": "Không. Xác nhận xóa trên máy chỉ xóa nhân vật cục bộ, không xóa bản nhân vật hay giọng đã có trong Flow."
        }
      }
    ],
    "related": [
      "voices",
      "sync-characters",
      "reference-media"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 1
  },
  {
    "slug": "voices",
    "title": {
      "en": "Choose a character voice",
      "vi": "Chọn giọng nhân vật"
    },
    "summary": {
      "en": "Compare preset voices or save a custom voice configuration for a character.",
      "vi": "So sánh giọng có sẵn hoặc lưu cấu hình giọng tùy chỉnh cho nhân vật."
    },
    "before": [
      {
        "en": "Open a new or existing character drawer.",
        "vi": "Mở ngăn nhân vật mới hoặc đã có."
      },
      {
        "en": "Use speakers or headphones to hear voice previews.",
        "vi": "Dùng loa hoặc tai nghe để nghe mẫu giọng."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the voice controls",
          "vi": "Mở phần giọng nói"
        },
        "body": {
          "en": "Scroll to **Voice** in the character drawer. Choose **Let Flow choose**, **Preset** or **Custom** under **Voice type**; these are alternative modes, not additive layers.",
          "vi": "Cuộn đến **Giọng nói** trong ngăn nhân vật. Chọn **Flow tự chọn**, **Có sẵn** hoặc **Tuỳ chỉnh** ở **Kiểu giọng**; đây là các kiểu thay thế nhau, không cộng dồn."
        },
        "shot": "character-new"
      },
      {
        "title": {
          "en": "Find and preview a preset",
          "vi": "Tìm và nghe giọng có sẵn"
        },
        "body": {
          "en": "Use the voice search and gender filter to narrow the list. Select a voice and use its preview control; stop playback before comparing another voice. Preview audio is a sample, not a promise about every generated line.",
          "vi": "Dùng ô tìm giọng và bộ lọc giới tính để thu gọn danh sách. Chọn giọng rồi dùng nút nghe thử; dừng phát trước khi so sánh giọng khác. Mẫu nghe không bảo đảm mọi câu tạo ra sẽ giống hệt."
        },
        "shot": "character-voices"
      },
      {
        "title": {
          "en": "Configure a custom voice",
          "vi": "Thiết lập giọng tùy chỉnh"
        },
        "body": {
          "en": "In custom mode select a base voice, add optional **Voice description** (up to 200 characters) and required **Sample line** (up to 120). The base-voice preview plays the original sample, not a newly synthesized custom preview.",
          "vi": "Ở kiểu tùy chỉnh, chọn giọng gốc, nhập **Mô tả giọng** tùy chọn (tối đa 200 ký tự) và **Câu thoại mẫu** bắt buộc (tối đa 120). Nút nghe giọng gốc phát mẫu gốc, không tổng hợp bản nghe tùy chỉnh mới."
        }
      },
      {
        "title": {
          "en": "Save and update receiving profiles",
          "vi": "Lưu và cập nhật hồ sơ nhận"
        },
        "body": {
          "en": "Create the new character or save the existing one. Changing the voice makes existing profile copies need an update; sync them or let the next generation prepare them automatically.",
          "vi": "Tạo nhân vật mới hoặc lưu nhân vật hiện có. Đổi giọng khiến bản trên hồ sơ cần cập nhật; đồng bộ lại hoặc để lượt tạo tiếp theo tự chuẩn bị."
        },
        "shot": "character-status"
      }
    ],
    "success": {
      "en": "The character card shows the selected voice and its profile copies can be updated.",
      "vi": "Thẻ nhân vật hiển thị giọng đã chọn và các bản trên hồ sơ có thể được cập nhật."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does custom mode fail validation?",
          "vi": "Vì sao giọng tùy chỉnh báo lỗi?"
        },
        "a": {
          "en": "Select a base voice and enter a sample line within 120 characters. Keep the optional description within 200 characters.",
          "vi": "Chọn giọng gốc và nhập câu thoại mẫu trong 120 ký tự. Giữ mô tả tùy chọn trong 200 ký tự."
        }
      },
      {
        "q": {
          "en": "Why can’t I hear a preview?",
          "vi": "Vì sao không nghe được mẫu?"
        },
        "a": {
          "en": "Check system audio and the preview error, then try another sample. A preview failure is not a reason to create a paid video just to test playback.",
          "vi": "Kiểm tra âm thanh hệ thống và lỗi nghe mẫu rồi thử mẫu khác. Lỗi nghe mẫu không phải lý do để tạo video trả phí chỉ nhằm thử phát âm thanh."
        }
      },
      {
        "q": {
          "en": "Is this voice cloning?",
          "vi": "Đây có phải nhân bản giọng không?"
        },
        "a": {
          "en": "The form uses a Flow base voice, description and sample text. It does not provide an audio-recording upload for cloning a person’s voice.",
          "vi": "Biểu mẫu dùng giọng gốc Flow, mô tả và văn bản mẫu. Không có bước tải bản thu để nhân bản giọng người."
        }
      }
    ],
    "related": [
      "create-character",
      "sync-characters",
      "reference-media"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 2
  },
  {
    "slug": "sync-characters",
    "title": {
      "en": "Sync characters to profiles",
      "vi": "Đồng bộ nhân vật lên hồ sơ"
    },
    "summary": {
      "en": "Prepare separate Flow copies of a saved character on eligible profiles without a paid generation.",
      "vi": "Chuẩn bị bản Flow riêng của nhân vật đã lưu trên hồ sơ hợp lệ mà không tạo lượt trả phí."
    },
    "before": [
      {
        "en": "Save the character on this PC first.",
        "vi": "Lưu nhân vật trên máy này trước."
      },
      {
        "en": "Sign in and resolve holds on the profiles that should receive it.",
        "vi": "Đăng nhập và xử lý trạng thái tạm giữ của hồ sơ cần nhận nhân vật."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Inspect profile status",
          "vi": "Xem tình trạng từng hồ sơ"
        },
        "body": {
          "en": "Open the saved character and inspect **Status by profile**. States distinguish **Not created**, **Ready**, **Needs update** and **Creation failed**; a matching name in Flow alone does not establish an app-owned copy.",
          "vi": "Mở nhân vật đã lưu và xem **Tình trạng trên từng hồ sơ**. Các trạng thái phân biệt **Chưa dựng**, **Sẵn sàng**, **Cần cập nhật** và **Dựng lỗi**; chỉ trùng tên trong Flow không có nghĩa đó là bản do app quản lý."
        },
        "shot": "character-status"
      },
      {
        "title": {
          "en": "Open profile synchronization",
          "vi": "Mở đồng bộ hồ sơ"
        },
        "body": {
          "en": "Choose **Sync to profiles** in the existing character drawer, or the sync action in its card menu. The local character is the source; each receiving profile gets its own Flow character and voice copy.",
          "vi": "Chọn **Đồng bộ lên hồ sơ** trong ngăn nhân vật đã lưu, hoặc thao tác đồng bộ trong menu thẻ. Nhân vật trên máy là nguồn; mỗi hồ sơ nhận một bản nhân vật và giọng riêng trong Flow."
        },
        "shot": "characters-list"
      },
      {
        "title": {
          "en": "Select eligible profiles",
          "vi": "Chọn hồ sơ hợp lệ"
        },
        "body": {
          "en": "Only ready profiles can be selected in the dialog. Eligible profiles whose copy is not ready are selected by default; review the checkboxes and submit the button with the selected profile count.",
          "vi": "Chỉ chọn được hồ sơ sẵn sàng trong hộp thoại. Hồ sơ hợp lệ có bản nhân vật chưa sẵn sàng được chọn mặc định; kiểm tra các ô rồi bấm nút đồng bộ có số hồ sơ đã chọn."
        },
        "shot": "character-sync"
      },
      {
        "title": {
          "en": "Follow the free sync jobs",
          "vi": "Theo dõi việc đồng bộ miễn phí"
        },
        "body": {
          "en": "Each selected profile receives one 0-credit sync job in Queue. If Flow presents a positive price the app stops; synchronization produces no image/video entry in Library. After local edits, sync again or let asset preparation update on next use.",
          "vi": "Mỗi hồ sơ được chọn nhận một việc đồng bộ 0 credit trong Hàng chờ. Nếu Flow hiện giá dương, app dừng; đồng bộ không tạo mục ảnh/video trong Thư viện. Sau khi sửa trên máy, đồng bộ lại hoặc để bước chuẩn bị tài nguyên cập nhật khi dùng tiếp."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "The selected profiles show the character as ready and sync jobs finish without media outputs.",
      "vi": "Hồ sơ đã chọn hiển thị nhân vật sẵn sàng và việc đồng bộ xong không kèm tệp ảnh/video."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I select a profile?",
          "vi": "Vì sao không chọn được hồ sơ?"
        },
        "a": {
          "en": "Resolve sign-in, readiness or pause/hold problems first. Sync is free; adding credit does not fix a session or profile hold.",
          "vi": "Xử lý đăng nhập, trạng thái sẵn sàng hoặc tạm dừng/tạm giữ trước. Đồng bộ miễn phí; nạp credit không sửa được lỗi phiên hay tạm giữ hồ sơ."
        }
      },
      {
        "q": {
          "en": "Why did a ready copy become stale?",
          "vi": "Vì sao bản sẵn sàng lại cần cập nhật?"
        },
        "a": {
          "en": "Changing local character fields or voice changes its source. Update each receiving profile; the app does not delete the old Flow copy.",
          "vi": "Đổi thông tin nhân vật hoặc giọng trên máy làm thay đổi nguồn. Cập nhật từng hồ sơ nhận; app không xóa bản Flow cũ."
        }
      },
      {
        "q": {
          "en": "Do I have to sync manually every time?",
          "vi": "Có phải luôn đồng bộ thủ công không?"
        },
        "a": {
          "en": "No. Selecting the character with @ lets the generation’s asset preparation build or update it on the receiving profile. Manual sync prepares it ahead of time.",
          "vi": "Không. Chọn nhân vật bằng @ cho phép bước chuẩn bị tài nguyên dựng hoặc cập nhật trên hồ sơ nhận. Đồng bộ thủ công giúp chuẩn bị trước."
        }
      }
    ],
    "related": [
      "create-character",
      "voices",
      "queue-overview"
    ],
    "appScreen": "characters",
    "updated": "2026-11-05",
    "chapter": "characters",
    "order": 3
  }
];
