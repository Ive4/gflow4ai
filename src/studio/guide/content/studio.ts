import type { GuideArticle } from "../types";

export const STUDIO: GuideArticle[] = [
  {
    "slug": "create-image",
    "title": {
      "en": "Create an image",
      "vi": "Tạo ảnh"
    },
    "summary": {
      "en": "Turn a prompt into an image, then inspect the saved result.",
      "vi": "Tạo ảnh từ câu lệnh rồi kiểm tra kết quả đã lưu."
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
          "en": "Select image creation",
          "vi": "Chọn tạo ảnh"
        },
        "body": {
          "en": "In Studio, choose **Image** in the type selector. Open the model button and choose Nano Banana 2.1, Nano Banana Pro or Nano Banana 2 Lite.",
          "vi": "Trong Studio, chọn **Ảnh** ở nút chọn loại. Mở nút model và chọn Nano Banana 2.1, Nano Banana Pro hoặc Nano Banana 2 Lite."
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Set the layout",
          "vi": "Đặt bố cục"
        },
        "body": {
          "en": "In **Model and settings**, choose the aspect ratio and output count from x1 to x4. Start with x1 while testing; images are estimated at 0 credits in the current model table.",
          "vi": "Trong **Model và thiết lập**, chọn tỉ lệ và số bản từ x1 đến x4. Bắt đầu với x1 khi thử câu lệnh; bảng model hiện tại ước tính ảnh là 0 credit."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Describe the image",
          "vi": "Mô tả ảnh"
        },
        "body": {
          "en": "Enter the subject, setting, lighting and style, within 4,000 characters. Attach references if appearance matters; a filename typed into the prompt does not attach a file. Image references and selected characters share a limit of three.",
          "vi": "Nhập chủ thể, bối cảnh, ánh sáng và phong cách, tối đa 4.000 ký tự. Đính kèm tham chiếu nếu cần giữ ngoại hình; gõ tên tệp trong câu lệnh không đính kèm tệp. Tổng ảnh tham chiếu và nhân vật được chọn tối đa là ba."
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Choose profiles and send once",
          "vi": "Chọn hồ sơ và gửi một lần"
        },
        "body": {
          "en": "Open **Profiles to use**, review the eligible pool and credit estimate, then use the send button. Enter sends a single prompt; Shift+Enter inserts a newline, and Ctrl/Meta+Enter sends in multiline mode. Follow progress in [Queue](/docs/queue-overview); the one-second duplicate guard does not prevent later duplicate submissions.",
          "vi": "Mở **Hồ sơ chạy**, kiểm tra nhóm hồ sơ và ước tính credit rồi bấm nút gửi. Enter gửi một câu lệnh; Shift+Enter xuống dòng, Ctrl/Meta+Enter gửi ở chế độ nhiều dòng. Theo dõi trong [Hàng chờ](/docs/queue-overview); chặn gửi trùng trong một giây không ngăn được lần gửi trùng sau đó."
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Inspect the saved image",
          "vi": "Kiểm tra ảnh đã lưu"
        },
        "body": {
          "en": "Open the completed thumbnail in Studio or Library. Check detail before using it as a reference; sending keeps references and frames attached, so review them before the next prompt.",
          "vi": "Mở ảnh thu nhỏ đã hoàn tất trong Studio hoặc Thư viện. Kiểm tra chi tiết trước khi dùng làm tham chiếu; app giữ ảnh tham chiếu và khung hình sau khi gửi nên bạn cần kiểm tra trước câu lệnh tiếp theo."
        },
        "shot": "turn-done"
      }
    ],
    "success": {
      "en": "The completed image opens from Studio and appears in Library.",
      "vi": "Ảnh hoàn tất mở được từ Studio và xuất hiện trong Thư viện."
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
          "en": "Will my draft survive a restart?",
          "vi": "Bản nháp có còn sau khi mở lại app không?"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "vi": "Không. App nhớ thiết lập ô soạn, nhưng không lưu câu lệnh, tệp đính kèm và ngữ cảnh nguồn thành bản nháp. Hãy sao chép nội dung quan trọng trước khi đóng."
        }
      },
      {
        "q": {
          "en": "Why can’t I send?",
          "vi": "Vì sao không gửi được?"
        },
        "a": {
          "en": "Read the reason on the disabled send button. Add a prompt, choose a signed-in profile, and reduce references to the allowed limit.",
          "vi": "Đọc lý do trên nút gửi đang bị vô hiệu. Nhập câu lệnh, chọn hồ sơ đã đăng nhập và giảm tham chiếu về giới hạn cho phép."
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
      "vi": "Tạo video"
    },
    "summary": {
      "en": "Choose a video model, describe the action and follow one generation through to download.",
      "vi": "Chọn model video, mô tả hành động và theo dõi một lượt tạo đến khi tải xong."
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "vi": "Thêm hồ sơ Google và hoàn tất đăng nhập Google."
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "vi": "Chuẩn bị câu lệnh và kiểm tra hồ sơ được chọn có thể nhận việc."
      },
      {
        "en": "Check the estimate; video generation may cost credits.",
        "vi": "Kiểm tra ước tính; tạo video có thể tốn credit."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Select video creation",
          "vi": "Chọn tạo video"
        },
        "body": {
          "en": "In Studio, select **Video**. For a text-only first test, open **Model and settings** and choose **From text**.",
          "vi": "Trong Studio, chọn **Video**. Để thử bằng câu lệnh trước, mở **Model và thiết lập** và chọn **Từ chữ**."
        },
        "shot": "composer-video"
      },
      {
        "title": {
          "en": "Choose the model and count",
          "vi": "Chọn model và số bản"
        },
        "body": {
          "en": "Choose Omni 1.2 Flash (3–15 seconds, 360p/720p), legacy Omni 1.1 Flash (4/6/8/10 seconds), or Veo 3.1 Lite, Fast or Quality (720p, 8 seconds). Omni 1.2 durations above 10 seconds require an eligible paid plan. Choose x1–x4 and 16:9 or 9:16; start with one output.",
          "vi": "Chọn Omni 1.2 Flash (3–15 giây, 360p/720p), Omni 1.1 Flash cũ (4/6/8/10 giây), hoặc Veo 3.1 Lite, Fast, Quality (720p, 8 giây). Omni 1.2 trên 10 giây cần gói trả phí đủ quyền. Chọn x1–x4 và 16:9 hoặc 9:16; nên thử một bản trước."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Describe movement and sound",
          "vi": "Mô tả chuyển động và âm thanh"
        },
        "body": {
          "en": "Write the subject, action, camera movement and any intended dialogue in at most 4,000 characters. For image-guided motion, use [Reference media](/docs/reference-media) rather than describing an unattached file.",
          "vi": "Viết chủ thể, hành động, chuyển động máy quay và lời thoại mong muốn trong tối đa 4.000 ký tự. Nếu muốn dẫn chuyển động bằng ảnh, làm theo [Tệp tham chiếu](/docs/reference-media) thay vì mô tả một tệp chưa đính kèm."
        },
        "shot": "composer-video"
      },
      {
        "title": {
          "en": "Choose profiles and send once",
          "vi": "Chọn hồ sơ và gửi một lần"
        },
        "body": {
          "en": "Open **Profiles to use**, review the eligible pool and credit estimate, then use the send button. Enter sends a single prompt; Shift+Enter inserts a newline, and Ctrl/Meta+Enter sends in multiline mode. Follow progress in [Queue](/docs/queue-overview); the one-second duplicate guard does not prevent later duplicate submissions.",
          "vi": "Mở **Hồ sơ chạy**, kiểm tra nhóm hồ sơ và ước tính credit rồi bấm nút gửi. Enter gửi một câu lệnh; Shift+Enter xuống dòng, Ctrl/Meta+Enter gửi ở chế độ nhiều dòng. Theo dõi trong [Hàng chờ](/docs/queue-overview); chặn gửi trùng trong một giây không ngăn được lần gửi trùng sau đó."
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Wait for download and inspect",
          "vi": "Chờ tải xong và kiểm tra"
        },
        "body": {
          "en": "Read the job stage in Queue; generating and downloading are different stages. When finished, open the result and play it; a completed job can contain fewer outputs than requested if Flow dropped an output.",
          "vi": "Đọc giai đoạn trong Hàng chờ; tạo và tải về là hai giai đoạn khác nhau. Khi xong, mở và phát kết quả; việc hoàn tất có thể có ít bản hơn yêu cầu nếu Flow bỏ một bản."
        },
        "shot": "turn-done"
      }
    ],
    "success": {
      "en": "A playable video is saved and listed in Studio and Library.",
      "vi": "Video phát được đã lưu và có trong Studio cùng Thư viện."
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
          "en": "Will my draft survive a restart?",
          "vi": "Bản nháp có còn sau khi mở lại app không?"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "vi": "Không. App nhớ thiết lập ô soạn, nhưng không lưu câu lệnh, tệp đính kèm và ngữ cảnh nguồn thành bản nháp. Hãy sao chép nội dung quan trọng trước khi đóng."
        }
      },
      {
        "q": {
          "en": "Should I send again while Flow is generating?",
          "vi": "Có nên gửi lại khi Flow đang tạo không?"
        },
        "a": {
          "en": "No. A new submission is a separate generation and may cost credits. Use the existing job’s recovery action if it fails.",
          "vi": "Không. Gửi mới là một lượt tạo riêng và có thể tốn credit. Nếu lỗi, dùng thao tác khôi phục trên việc hiện có."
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
      "vi": "Chọn model và thiết lập"
    },
    "summary": {
      "en": "Match model, ratio, duration and output count to your task before submitting.",
      "vi": "Chọn model, tỉ lệ, thời lượng và số bản phù hợp trước khi gửi."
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
          "en": "Open the options",
          "vi": "Mở thiết lập"
        },
        "body": {
          "en": "Click the current model beside the type selector in Studio. **Model and settings** applies choices immediately; **Done** closes the panel, not a draft-saving workflow.",
          "vi": "Bấm model hiện tại cạnh nút chọn loại trong Studio. **Model và thiết lập** áp dụng lựa chọn ngay; **Xong** chỉ đóng bảng, không lưu bản nháp."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Configure an image",
          "vi": "Thiết lập ảnh"
        },
        "body": {
          "en": "With **Image** selected, choose Nano Banana 2.1, Nano Banana Pro or Nano Banana 2 Lite. Image ratios are 16:9, 4:3, 1:1, 3:4 and 9:16; choose x1–x4 outputs.",
          "vi": "Khi chọn **Ảnh**, chọn Nano Banana 2.1, Nano Banana Pro hoặc Nano Banana 2 Lite. Tỉ lệ ảnh gồm 16:9, 4:3, 1:1, 3:4 và 9:16; chọn số bản x1–x4."
        },
        "shot": "composer-image"
      },
      {
        "title": {
          "en": "Configure a video",
          "vi": "Thiết lập video"
        },
        "body": {
          "en": "Switch to **Video** and reopen the model panel. Omni 1.2 offers each whole second from 3–15 and 360p/720p; Omni 1.1 retains 4/6/8/10 seconds. Veo Lite/Fast/Quality use 720p/8 seconds. Video ratios are 16:9 and 9:16, with x1–x4 outputs. Recheck the displayed duration after changing models.",
          "vi": "Chuyển sang **Video** rồi mở lại bảng model. Omni 1.2 chọn từng giây từ 3–15 và 360p/720p; Omni 1.1 giữ 4/6/8/10 giây. Veo Lite/Fast/Quality dùng 720p/8 giây. Tỉ lệ video là 16:9 và 9:16, số bản x1–x4. Kiểm tra thời lượng hiển thị sau khi đổi model."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Recheck media and price",
          "vi": "Kiểm tra lại tệp và giá"
        },
        "body": {
          "en": "After changing model, recheck attached images and characters against the new limits. Veo Quality cannot use **Ingredients**; use another model or **From text**/**Frames**. A source-video follow-up fixes its model and uses one output.",
          "vi": "Sau khi đổi model, kiểm tra ảnh và nhân vật theo giới hạn mới. Veo Quality không dùng **Thành phần**; đổi model hoặc chọn **Từ chữ**/**Khung hình**. Việc tiếp nối video nguồn cố định model và chỉ tạo một bản."
        },
        "shot": "composer-video"
      }
    ],
    "success": {
      "en": "The composer shows the intended model, ratio, count and estimate without a blocking reason.",
      "vi": "Ô soạn hiển thị đúng model, tỉ lệ, số bản, ước tính và không có lý do chặn gửi."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Will my draft survive a restart?",
          "vi": "Bản nháp có còn sau khi mở lại app không?"
        },
        "a": {
          "en": "No. Composer preferences persist, but the prompt, attachments and source context are not a saved draft. Copy important text before closing.",
          "vi": "Không. App nhớ thiết lập ô soạn, nhưng không lưu câu lệnh, tệp đính kèm và ngữ cảnh nguồn thành bản nháp. Hãy sao chép nội dung quan trọng trước khi đóng."
        }
      },
      {
        "q": {
          "en": "Why did duration choices disappear?",
          "vi": "Vì sao không còn chọn thời lượng?"
        },
        "a": {
          "en": "Veo fixes duration at 8 seconds and resolution at 720p. Adjustable duration and quality belong to Omni.",
          "vi": "Veo cố định 8 giây và 720p. Các lựa chọn thời lượng và chất lượng điều chỉnh được thuộc Omni."
        }
      },
      {
        "q": {
          "en": "Why did the estimate change?",
          "vi": "Vì sao ước tính thay đổi?"
        },
        "a": {
          "en": "Model, Omni quality/duration and output count change the estimate. Follow-ups have separate fixed prices; review before sending.",
          "vi": "Model, chất lượng/thời lượng Omni và số bản làm đổi ước tính. Việc tiếp nối có giá cố định riêng; hãy xem lại trước khi gửi."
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
      "vi": "Dùng tệp tham chiếu và nhân vật"
    },
    "summary": {
      "en": "Attach frames or ingredients and select saved characters without mixing incompatible modes.",
      "vi": "Gắn khung hình hoặc thành phần và chọn nhân vật đã lưu mà không trộn cách tạo không tương thích."
    },
    "before": [
      {
        "en": "Add a Google profile and finish signing in to Google.",
        "vi": "Thêm hồ sơ Google và hoàn tất đăng nhập Google."
      },
      {
        "en": "Prepare a prompt and check that the selected profiles can run jobs.",
        "vi": "Chuẩn bị câu lệnh và kiểm tra hồ sơ được chọn có thể nhận việc."
      },
      {
        "en": "Prepare images you have permission to use; save any character first.",
        "vi": "Chuẩn bị ảnh bạn có quyền sử dụng; lưu nhân vật trước nếu cần dùng."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Attach a start frame",
          "vi": "Gắn khung đầu"
        },
        "body": {
          "en": "For video, choose **Frames** in the model panel. Open the attachment button and choose **First frame image**; a start frame is required, while **End-frame image** is optional.",
          "vi": "Với video, chọn **Khung hình** trong bảng model. Mở nút đính kèm và chọn **Ảnh khung đầu**; khung đầu là bắt buộc, còn **Ảnh khung cuối** là tùy chọn."
        },
        "shot": "composer-frames"
      },
      {
        "title": {
          "en": "Choose references or ingredients",
          "vi": "Chọn tham chiếu hoặc thành phần"
        },
        "body": {
          "en": "Use **Reference image** for an image task; image references plus characters must total at most three. For video ingredients, Omni accepts up to six. Veo Lite/Fast count each image as one and each character as two, with a total limit of three.",
          "vi": "Dùng **Ảnh tham chiếu** khi tạo ảnh; tổng ảnh tham chiếu và nhân vật tối đa là ba. Với thành phần video, Omni nhận tối đa sáu. Veo Lite/Fast tính mỗi ảnh là một, mỗi nhân vật là hai, tổng không quá ba."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Select a character with @",
          "vi": "Chọn nhân vật bằng @"
        },
        "body": {
          "en": "Type `@` and select a saved character from the picker; typing an ordinary name is not a selection. Use Up/Down to move, Enter/Tab to select and Esc to close. Veo Quality does not support ingredients.",
          "vi": "Gõ `@` rồi chọn nhân vật đã lưu trong danh sách; chỉ gõ tên thông thường không phải là chọn nhân vật. Dùng mũi tên lên/xuống để di chuyển, Enter/Tab để chọn và Esc để đóng. Veo Quality không hỗ trợ thành phần."
        },
        "shot": "composer-character"
      },
      {
        "title": {
          "en": "Resolve the frame conflict",
          "vi": "Xử lý xung đột khung hình"
        },
        "body": {
          "en": "Adding a character to a frame draft opens **Remove frames to use characters?**. Choose **Keep frames** to cancel the switch, or **Remove frames** to remove the frames and use ingredients. Inspect the remaining chips before sending.",
          "vi": "Thêm nhân vật vào bản nháp dùng khung hình sẽ mở **Bỏ khung hình để dùng nhân vật?**. Chọn **Giữ khung hình** để không chuyển, hoặc **Bỏ khung hình** để bỏ khung và dùng thành phần. Kiểm tra các thẻ còn lại trước khi gửi."
        }
      }
    ],
    "success": {
      "en": "The attachments and character chips match the selected creation mode and pass validation.",
      "vi": "Các thẻ ảnh và nhân vật khớp cách tạo đã chọn và vượt qua kiểm tra."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is a start frame requested?",
          "vi": "Vì sao app yêu cầu khung đầu?"
        },
        "a": {
          "en": "Frames mode requires a start image even when an end image is present. Attach it or change the creation method.",
          "vi": "Khung hình cần ảnh đầu dù đã có ảnh cuối. Hãy gắn ảnh đầu hoặc đổi cách tạo."
        }
      },
      {
        "q": {
          "en": "Does using a video as a start frame attach the whole clip?",
          "vi": "Dùng video làm khung đầu có gắn cả đoạn phim không?"
        },
        "a": {
          "en": "No. Use as start frame extracts the last frame of a video; for an image, it reuses the image. Inspect the frame before sending.",
          "vi": "Không. Dùng làm khung đầu lấy khung cuối của video; với ảnh, thao tác dùng lại ảnh đó. Kiểm tra khung trước khi gửi."
        }
      },
      {
        "q": {
          "en": "Why does one character exceed the limit?",
          "vi": "Vì sao thêm một nhân vật lại vượt giới hạn?"
        },
        "a": {
          "en": "On Veo Lite/Fast a character uses two ingredient slots. One image plus one character fits; two images plus one character does not.",
          "vi": "Trên Veo Lite/Fast, một nhân vật chiếm hai phần. Một ảnh và một nhân vật hợp lệ; hai ảnh và một nhân vật thì không."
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
      "vi": "Kéo dài hoặc sửa video"
    },
    "summary": {
      "en": "Continue an Omni 1.2 or Veo clip, or edit an eligible clip on its source account and project.",
      "vi": "Tiếp tục đoạn Omni 1.2 hoặc Veo, hoặc sửa đoạn phim hợp lệ trên đúng tài khoản và dự án nguồn."
    },
    "before": [
      {
        "en": "Have a completed Flow video with its original profile still available.",
        "vi": "Có video Flow hoàn tất và hồ sơ gốc vẫn còn."
      },
      {
        "en": "For uploads, prepare a video you have rights to use and allow for a possible credit charge.",
        "vi": "Nếu tải lên, chuẩn bị video bạn có quyền dùng và dự trù credit."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open an eligible source",
          "vi": "Mở video nguồn hợp lệ"
        },
        "body": {
          "en": "In Library, filter to **Video** and open a completed original. Extend is available for Omni 1.2 and Veo clips. An extended result cannot be extended again in this version and cannot be edited or upscaled; upscaled copies have no follow-up actions.",
          "vi": "Trong Thư viện, lọc **Video** rồi mở bản gốc đã xong. Có thể kéo dài đoạn Omni 1.2 và Veo. Bản đã kéo dài chưa nối lần hai trong phiên bản này và không sửa hoặc nâng chất lượng được; bản nâng không có thao tác tiếp nối."
        },
        "shot": "library-grid"
      },
      {
        "title": {
          "en": "Start an extension",
          "vi": "Bắt đầu kéo dài"
        },
        "body": {
          "en": "Choose **Extend**. Flow extends every eligible video with Omni 1.2 Flash, adding 4 seconds at the source resolution: an estimated 4 credits for a 360p source and 12 for a 720p or Veo source. Flow's live quote is checked before submission. Keep the original local file. Flow returns the whole extended video, which the app saves as the result; if Flow returns only the added clip, the app joins it to the original without re-encoding.",
          "vi": "Chọn **Kéo dài**. Flow kéo dài mọi video hợp lệ bằng Omni 1.2 Flash, thêm 4 giây theo độ phân giải nguồn: ước tính 4 credit cho nguồn 360p và 12 credit cho nguồn 720p hoặc Veo. App kiểm giá thật trước khi gửi. Giữ tệp gốc trên máy. Flow trả về cả video đã nối và app lưu làm kết quả; nếu Flow chỉ trả đoạn thêm, app ghép với bản gốc không nén lại."
        },
        "shot": "output-menu"
      },
      {
        "title": {
          "en": "Write what happens next",
          "vi": "Viết diễn biến tiếp theo"
        },
        "body": {
          "en": "Describe the next action rather than requesting a separate unrelated clip. The source chip keeps this work on the original Flow profile and project; another account cannot take it over.",
          "vi": "Mô tả hành động tiếp theo thay vì yêu cầu đoạn phim không liên quan. Thẻ nguồn giữ việc trên hồ sơ và dự án Flow gốc; tài khoản khác không thể nhận thay."
        },
        "shot": "extend-composer"
      },
      {
        "title": {
          "en": "Switch to editing deliberately",
          "vi": "Chủ động chuyển sang sửa"
        },
        "body": {
          "en": "Remove the source chip to restore previous settings. Open an eligible base clip and choose **Edit video** for a separate edit. Flow edits with Omni 1.2 Flash and charges the source length: an estimated 1 credit per second at 360p and 3 at 720p, so an 8-second Veo video is 24 credits and exceeds the default 20-credit cap per job until you raise it in Settings. The app checks Flow's quote before pressing.",
          "vi": "Bỏ thẻ nguồn để khôi phục thiết lập trước. Mở đoạn gốc hợp lệ và chọn **Sửa video** để sửa riêng. Flow sửa bằng Omni 1.2 Flash và tính theo độ dài nguồn: ước tính 1 credit mỗi giây ở 360p và 3 ở 720p, nên video Veo 8 giây là 24 credit, vượt trần 20 credit mỗi việc mặc định cho tới khi bạn tăng trong Cài đặt. App kiểm giá Flow trước khi bấm."
        }
      },
      {
        "title": {
          "en": "Check an uploaded edit",
          "vi": "Kiểm tra lượt sửa video tải lên"
        },
        "body": {
          "en": "Alternatively choose **Edit video** from the attachment menu and select MP4/MOV/AVI/WMV, at most 1 GB and 60 seconds. Flow uses at most 30 seconds; confirm **I have the right to use this video**. Upload edits use the selected profile pool and estimate 20 credits; live completion of this path has not been verified.",
          "vi": "Hoặc chọn **Sửa video** trong menu đính kèm rồi chọn MP4/MOV/AVI/WMV, tối đa 1 GB và 60 giây. Flow dùng tối đa 30 giây; xác nhận **Tôi có quyền dùng video này**. Sửa video tải lên dùng nhóm hồ sơ đã chọn và ước tính 20 credit; chưa xác minh hoàn tất trực tiếp cho đường này."
        }
      },
      {
        "title": {
          "en": "Send and compare results",
          "vi": "Gửi và so sánh kết quả"
        },
        "body": {
          "en": "Review the source, instruction and estimate, then send once. Follow Queue until the new result is saved; for an extension Chrome may reopen to join and download the scene without generating again.",
          "vi": "Kiểm tra nguồn, yêu cầu và ước tính rồi gửi một lần. Theo dõi Hàng chờ đến khi lưu kết quả mới; với kéo dài, Chrome có thể mở lại để ghép và tải cảnh mà không tạo lại."
        },
        "shot": "queue-list"
      }
    ],
    "success": {
      "en": "The new result is saved separately and can be compared with its source.",
      "vi": "Kết quả mới được lưu riêng để bạn so sánh với nguồn."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can’t I extend Omni?",
          "vi": "Vì sao không kéo dài Omni được?"
        },
        "a": {
          "en": "Omni 1.1 is not eligible. Choose a completed Omni 1.2 original or Veo video. Extended results, edits and upscaled copies are not eligible for another extension in this version.",
          "vi": "Omni 1.1 không đủ điều kiện. Chọn bản gốc Omni 1.2 hoặc video Veo đã hoàn tất. Bản đã kéo dài, bản sửa và bản nâng chưa đủ điều kiện nối thêm trong phiên bản này."
        }
      },
      {
        "q": {
          "en": "Why is the original profile required?",
          "vi": "Vì sao cần hồ sơ gốc?"
        },
        "a": {
          "en": "The Flow asset belongs to that profile and project. Restore that profile’s session; switching pools will not move the source.",
          "vi": "Tài nguyên Flow thuộc hồ sơ và dự án đó. Khôi phục phiên hồ sơ gốc; đổi nhóm hồ sơ không chuyển được nguồn."
        }
      },
      {
        "q": {
          "en": "What if an uploaded edit has no download link?",
          "vi": "Nếu lượt sửa tải lên không có link tải thì sao?"
        },
        "a": {
          "en": "Inspect Flow and use download recovery on the existing accepted job. Do not regenerate merely to obtain a link; the live test reached this failure after a 20-credit acceptance.",
          "vi": "Kiểm tra Flow và dùng khôi phục tải trên việc đã được nhận. Không tạo lại chỉ để lấy link; phép thử trực tiếp đã gặp lỗi này sau khi Flow nhận với giá 20 credit."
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
      "vi": "Tạo bản có độ phân giải cao hơn"
    },
    "summary": {
      "en": "Request an eligible video variant without replacing the original file.",
      "vi": "Yêu cầu bản video có độ phân giải cao hơn mà không thay tệp gốc."
    },
    "before": [
      {
        "en": "Have a finished original Veo video or an Omni 360p video with Flow IDs.",
        "vi": "Có bản gốc Veo hoặc Omni 360p đã hoàn tất và có mã Flow."
      },
      {
        "en": "Keep the original profile and project available.",
        "vi": "Giữ hồ sơ và dự án gốc hoạt động được."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the original video",
          "vi": "Mở video gốc"
        },
        "body": {
          "en": "Open a completed original video in Studio or Library. Extended scenes, edits and upscaled copies cannot be upscaled. This app currently supports Omni 360p → 720p, not Omni 1080p/4K.",
          "vi": "Mở video gốc hoàn tất trong Studio hoặc Thư viện. Cảnh kéo dài, bản sửa và bản đã nâng không nâng được. App hiện hỗ trợ Omni 360p → 720p, chưa hỗ trợ Omni 1080p/4K."
        },
        "shot": "library-lightbox"
      },
      {
        "title": {
          "en": "Request the offered variant",
          "vi": "Yêu cầu bản được cung cấp"
        },
        "body": {
          "en": "Choose the offered 1080p copy for eligible Veo, or 720p copy for Omni 360p. Omni 1.2 estimates 5 credits per upscale; legacy Omni 1.1 and Veo estimate 0 based on observed paid-plan pricing. This queues work on the source profile/project and checks the live quote and spending caps; these estimates are not a future price promise.",
          "vi": "Chọn bản 1080p được cung cấp cho Veo hợp lệ, hoặc bản 720p cho Omni 360p. Omni 1.2 ước tính 5 credit mỗi lượt nâng; Omni 1.1 cũ và Veo ước tính 0 theo giá gói trả phí đã quan sát. Việc chạy trên hồ sơ/dự án nguồn, kiểm giá thật và trần chi; ước tính không cam kết giá về sau."
        },
        "shot": "output-menu"
      },
      {
        "title": {
          "en": "Follow the existing request",
          "vi": "Theo dõi yêu cầu hiện có"
        },
        "body": {
          "en": "Watch the variant job in Queue. Repeating the request reuses an existing active or completed variant rather than intentionally making another copy; wait for its download.",
          "vi": "Theo dõi việc tạo bản nâng trong Hàng chờ. Yêu cầu lại dùng việc nâng đang chạy hoặc đã xong thay vì chủ động tạo bản khác; hãy chờ tải xong."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Compare the variant",
          "vi": "So sánh bản nâng"
        },
        "body": {
          "en": "Return to the source and use the variant-view link when ready; the viewer also links back to the original. If it failed, use the variant retry action and read its error first. The original file remains available.",
          "vi": "Quay lại nguồn và dùng liên kết xem bản nâng khi sẵn sàng; khung xem cũng có liên kết về bản gốc. Nếu lỗi, dùng thao tác thử lại bản nâng và đọc lỗi trước. Tệp gốc vẫn được giữ."
        },
        "shot": "library-lightbox"
      }
    ],
    "success": {
      "en": "The viewer opens the higher-resolution copy and still offers a route to the original.",
      "vi": "Khung xem mở bản độ phân giải cao hơn và vẫn có đường về bản gốc."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the action absent?",
          "vi": "Vì sao không thấy thao tác?"
        },
        "a": {
          "en": "Check source eligibility and Flow IDs. Scenes, upscaled copies and Omni 720p do not offer another upscale.",
          "vi": "Kiểm tra nguồn và mã Flow. Cảnh kéo dài, bản đã nâng và Omni 720p không có lựa chọn nâng tiếp."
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
      },
      {
        "q": {
          "en": "Does this overwrite my original?",
          "vi": "Có ghi đè bản gốc không?"
        },
        "a": {
          "en": "No. The variant is saved separately with a resolution suffix such as -1080p or -720p.",
          "vi": "Không. Bản nâng lưu riêng với hậu tố độ phân giải như -1080p hoặc -720p."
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
      "vi": "Hiểu credit và ước tính"
    },
    "summary": {
      "en": "Review model prices, account balances and spending limits before creating paid videos.",
      "vi": "Kiểm tra giá model, số dư tài khoản và giới hạn chi trước khi tạo video trả phí."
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
          "en": "Read the per-output estimate",
          "vi": "Đọc giá ước tính mỗi bản"
        },
        "body": {
          "en": "Omni 1.2 360p estimates one credit per second through 10 seconds, then two credits per added second; 15 seconds costs 20 credits. 720p costs three times as much: 10 seconds is 30 credits and 15 seconds is 60. Legacy Omni 1.1 360p estimates 4/5/6/7 for 4/6/8/10 seconds, and 720p 7/10/12/15. Veo Lite/Fast/Quality estimate 10/20/100 per output.",
          "vi": "Omni 1.2 360p ước tính một credit mỗi giây đến 10 giây, sau đó hai credit mỗi giây thêm; 15 giây là 20 credit. 720p gấp ba: 10 giây là 30 credit, 15 giây là 60. Omni 1.1 cũ 360p ước tính 4/5/6/7 cho 4/6/8/10 giây, 720p là 7/10/12/15. Veo Lite/Fast/Quality ước tính 10/20/100 mỗi bản."
        },
        "shot": "composer-settings"
      },
      {
        "title": {
          "en": "Count every output and job",
          "vi": "Tính đủ bản và việc"
        },
        "body": {
          "en": "Multiply by outputs and batch jobs; running every prompt on every profile creates more jobs than sharing across the pool. Images and character sync estimate 0. Omni 1.2 extension uses its added duration/resolution estimate and upscale estimates 5. Veo extension and Flow edits estimate 10; uploaded edits estimate 20. Actual edit prices vary with the source and are checked before submission.",
          "vi": "Nhân theo số bản và số việc; cho mỗi hồ sơ chạy mọi câu lệnh tạo nhiều việc hơn chia trong nhóm. Ảnh và đồng bộ nhân vật ước tính 0. Nối Omni 1.2 tính theo thời lượng thêm/độ phân giải, nâng ước tính 5. Nối Veo và sửa nguồn Flow ước tính 10; sửa tải lên 20. Giá sửa thật thay đổi theo nguồn, được kiểm trước khi gửi."
        },
        "shot": "composer-profiles"
      },
      {
        "title": {
          "en": "Check balances and limits",
          "vi": "Kiểm tra số dư và trần"
        },
        "body": {
          "en": "Queue shows last known balances; `? credit` means unknown. A balance is fresh for six hours; unknown or stale balances can still be scheduled for a reread. Check the per-job and per-profile daily caps in automation settings; a daily cap of 0 means unlimited.",
          "vi": "Hàng chờ hiển thị số dư gần nhất; `? credit` là chưa rõ. Số dư còn mới trong sáu giờ; số dư chưa rõ hoặc cũ vẫn có thể được xếp chạy để đọc lại. Kiểm tra trần mỗi việc và trần ngày mỗi hồ sơ ở thiết lập tự động; trần ngày 0 là không giới hạn."
        },
        "shot": "queue-list"
      },
      {
        "title": {
          "en": "Respect the live price gate",
          "vi": "Tôn trọng bước kiểm giá thật"
        },
        "body": {
          "en": "The app reads Flow’s video price before submitting and stops if it cannot read it or the cap would be exceeded. An estimate is not a reservation or a refund guarantee; cancellation does not guarantee Flow stops charging.",
          "vi": "App đọc giá video Flow trước khi gửi và dừng nếu không đọc được hoặc vượt trần. Ước tính không phải giữ chỗ credit hay bảo đảm hoàn tiền; hủy không bảo đảm Flow ngừng tính phí."
        },
        "shot": "composer-video"
      }
    ],
    "success": {
      "en": "You can explain the total estimate and know which profile limits may block it.",
      "vi": "Bạn tính được tổng ước tính và biết giới hạn hồ sơ nào có thể chặn việc."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the live price different?",
          "vi": "Vì sao giá thật khác?"
        },
        "a": {
          "en": "The model table is an estimate based on observed prices. Flow’s live price and the configured caps are checked before submission.",
          "vi": "Bảng model là ước tính theo giá đã quan sát. App kiểm giá thật của Flow và trần đã đặt trước khi gửi."
        }
      },
      {
        "q": {
          "en": "Is download recovery charged again?",
          "vi": "Khôi phục tải có bị tính phí nữa không?"
        },
        "a": {
          "en": "Resuming an accepted, incompletely saved job does not create a new generation and costs 0 additional credits. Generating again can cost credits again.",
          "vi": "Tiếp tục việc đã được nhận nhưng chưa lưu đủ không tạo lượt mới và không tốn thêm credit. Tạo lại có thể tốn credit lần nữa."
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
