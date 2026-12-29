import type { GlossaryTerm } from "../types";

export const GLOSSARY: GlossaryTerm[] = [
  {
    "id": "flow",
    "term": {
      "en": "Google Flow",
      "vi": "Google Flow"
    },
    "definition": {
      "en": "Google’s service used to generate images and videos through your own account.",
      "vi": "Dịch vụ Google dùng để tạo ảnh và video bằng tài khoản của bạn."
    }
  },
  {
    "id": "profile",
    "term": {
      "en": "Profile",
      "vi": "Hồ sơ"
    },
    "definition": {
      "en": "A local app entry with its own Chrome data directory and optional proxy; it is not automatically a signed-in Google account.",
      "vi": "Mục cục bộ trong app có thư mục dữ liệu Chrome và proxy tùy chọn riêng; không tự đồng nghĩa đã đăng nhập Google."
    }
  },
  {
    "id": "proxy",
    "term": {
      "en": "Proxy",
      "vi": "Proxy"
    },
    "definition": {
      "en": "The configured network route for a profile. A proxy failure does not silently switch the profile to your real IP. This is not an API proxy or a cloud bridge.",
      "vi": "Đường mạng cấu hình cho hồ sơ. Proxy lỗi không khiến hồ sơ âm thầm chuyển sang IP thật. Đây không phải proxy API hay cầu nối cloud."
    }
  },
  {
    "id": "credit",
    "term": {
      "en": "Credit",
      "vi": "Credit"
    },
    "definition": {
      "en": "The unit Flow uses for generation costs. App credit caps are safeguards, not additional Google balance.",
      "vi": "Đơn vị Flow dùng cho chi phí tạo. Trần credit của app là hàng rào bảo vệ, không phải số dư Google cấp thêm."
    }
  },
  {
    "id": "work-project",
    "term": {
      "en": "Work project",
      "vi": "Dự án làm việc"
    },
    "definition": {
      "en": "A Flow project the app uses for generated outputs, rotated by local day or the configured item threshold.",
      "vi": "Dự án Flow app dùng cho kết quả tạo, được đổi theo ngày trên máy hoặc ngưỡng số mục đã đặt."
    }
  },
  {
    "id": "store-project",
    "term": {
      "en": "Store project",
      "vi": "Dự án kho"
    },
    "definition": {
      "en": "A Flow project used to hold profile-specific character and voice bindings, distinct from work projects.",
      "vi": "Dự án Flow giữ bản dựng nhân vật và giọng của từng hồ sơ, tách khỏi dự án làm việc."
    }
  },
  {
    "id": "character",
    "term": {
      "en": "Character",
      "vi": "Nhân vật"
    },
    "definition": {
      "en": "A locally managed character definition with reference images; use in Flow requires a binding in the target profile. Definitions include voice and are shared app-wide, not isolated per API key.",
      "vi": "Định nghĩa nhân vật quản lý cục bộ với ảnh tham chiếu; dùng trong Flow cần bản dựng ở hồ sơ đích. Định nghĩa gồm giọng và dùng chung toàn app, không tách theo khoá API."
    }
  },
  {
    "id": "queue",
    "term": {
      "en": "Queue",
      "vi": "Hàng chờ"
    },
    "definition": {
      "en": "The place to follow submitted jobs, their progress, and any reason they are waiting or need attention. The UI includes all owners; API lists include only the current key’s jobs.",
      "vi": "Nơi theo dõi việc đã gửi, tiến độ và lý do đang chờ hoặc cần xử lý. Giao diện gồm mọi chủ sở hữu; danh sách API chỉ gồm việc của khoá hiện tại."
    }
  },
  {
    "id": "job",
    "term": {
      "en": "Job",
      "vi": "Việc"
    },
    "definition": {
      "en": "A tracked creation or related operation with its own specification, state, and outputs. One job can request multiple outputs. Its job_id differs from an output_id and the retry idempotency identifier.",
      "vi": "Một thao tác tạo hoặc thao tác liên quan được theo dõi với yêu cầu, trạng thái và đầu ra riêng. Một việc có thể yêu cầu nhiều đầu ra. job_id khác output_id và mã chống trùng dùng khi thử lại."
    }
  },
  {
    "id": "rotation",
    "term": {
      "en": "Rotation",
      "vi": "Xoay vòng"
    },
    "definition": {
      "en": "Selection among available profiles for queued work, subject to readiness and limits; it does not bypass Google restrictions.",
      "vi": "Chọn giữa các hồ sơ khả dụng cho việc trong hàng chờ, theo độ sẵn sàng và giới hạn; không vượt hạn chế Google."
    }
  },
  {
    "id": "library",
    "term": {
      "en": "Library",
      "vi": "Thư viện"
    },
    "definition": {
      "en": "The app view for generated results and their locally saved files. The actual output directory is shown in Settings.",
      "vi": "Màn hình kết quả tạo và tệp lưu cục bộ. Thư mục đầu ra thực tế được hiển thị trong Cài đặt."
    }
  },
  {
    "id": "mcp",
    "term": {
      "en": "MCP",
      "vi": "MCP"
    },
    "definition": {
      "en": "Model Context Protocol: an optional local agent interface at POST /mcp using authenticated HTTP JSON, not a stdio command. Cloud agents reach it through remote access instead of the loopback address.",
      "vi": "Model Context Protocol: giao diện agent cục bộ tuỳ chọn tại POST /mcp, dùng HTTP JSON có xác thực, không phải lệnh stdio. Agent trên đám mây tới được qua truy cập từ xa thay vì địa chỉ loopback."
    }
  },
  {
    "id": "rest",
    "term": {
      "en": "REST",
      "vi": "REST"
    },
    "definition": {
      "en": "An optional local HTTP interface at /v1 for app operations. Protected routes use an API-key bearer header; health and OpenAPI schema are public but still loopback-only.",
      "vi": "Giao diện HTTP cục bộ tuỳ chọn tại /v1 để gọi thao tác app. Route có bảo vệ dùng header bearer chứa khoá API; health và schema OpenAPI công khai nhưng vẫn chỉ trên loopback."
    }
  },
  {
    "id": "api-key",
    "term": {
      "en": "API key",
      "vi": "Khoá API"
    },
    "definition": {
      "en": "A scoped local client credential sent as Authorization: Bearer <key>, not a Google password. Its full secret is shown once; jobs and outputs remain owned by the key that created them. The app stores an eight-character prefix and SHA-256 hash; scopes, an optional daily cap and revocation control access.",
      "vi": "Thông tin xác thực có giới hạn quyền cho client cục bộ, gửi qua Authorization: Bearer <key>, không phải mật khẩu Google. Khoá đầy đủ chỉ hiện một lần; việc và kết quả vẫn thuộc khoá đã tạo chúng. App lưu tiền tố tám ký tự và mã băm SHA-256; quyền, trần ngày tuỳ chọn và thu hồi kiểm soát truy cập."
    }
  },
  {
    "id": "chrome-off-waiting",
    "term": {
      "en": "Chrome-off waiting",
      "vi": "Chờ tắt Chrome"
    },
    "definition": {
      "en": "The **Turn off Chrome** waiting mode: after eligible work is accepted and checks pass, the app can close managed Chrome, track the same job, and reopen the original profile for recovery. It is not an offline or cloud-generation mode.",
      "vi": "Chế độ chờ **Tắt Chrome**: sau khi việc đủ điều kiện được nhận và kiểm tra đạt, app có thể đóng Chrome do app quản lý, theo dõi cùng việc và mở lại hồ sơ gốc để phục hồi. Đây không phải chế độ tạo ngoại tuyến hay tạo trên cloud."
    }
  },
  {
    "id": "loopback",
    "term": {
      "en": "Loopback",
      "vi": "Loopback"
    },
    "definition": {
      "en": "127.0.0.1 reaches the current runtime only; a cloud, WSL or container runtime may not reach the Windows app. Remote access is the way in for cloud agents.",
      "vi": "127.0.0.1 chỉ tới môi trường đang chạy; cloud, WSL hay container có thể không tới được app Windows. Agent trên đám mây vào qua truy cập từ xa."
    }
  },
  {
    "id": "base-url",
    "term": {
      "en": "Base URL and endpoint",
      "vi": "URL gốc và endpoint"
    },
    "definition": {
      "en": "The default base URL is http://127.0.0.1:47831; append /mcp or /v1/status to choose an endpoint. Use the current configured port.",
      "vi": "URL gốc mặc định là http://127.0.0.1:47831; thêm /mcp hoặc /v1/status để chọn endpoint. Dùng cổng đang cấu hình."
    }
  },
  {
    "id": "streamable-http",
    "term": {
      "en": "Streamable HTTP",
      "vi": "Streamable HTTP"
    },
    "definition": {
      "en": "The MCP HTTP transport here uses authenticated POST /mcp and stateless JSON responses, not a separate GET/SSE stream or stdio executable.",
      "vi": "Transport HTTP của MCP ở đây dùng POST /mcp có xác thực và phản hồi JSON không trạng thái, không có luồng GET/SSE riêng hay chương trình stdio."
    }
  },
  {
    "id": "bearer",
    "term": {
      "en": "Bearer authorization",
      "vi": "Xác thực Bearer"
    },
    "definition": {
      "en": "Send Authorization: Bearer <key>. Query tokens and X-API-Key do not authenticate.",
      "vi": "Gửi Authorization: Bearer <key>. Token trên URL và X-API-Key không xác thực được."
    }
  },
  {
    "id": "scope",
    "term": {
      "en": "Scope",
      "vi": "Quyền"
    },
    "definition": {
      "en": "Key permissions: read for inspection/downloads, generate for uploads/generation/cancellation, characters for creating and updating shared characters.",
      "vi": "Quyền khoá: read để xem/tải kết quả, generate để tải tham chiếu/tạo/huỷ, characters để tạo và sửa nhân vật dùng chung."
    }
  },
  {
    "id": "daily-cap",
    "term": {
      "en": "Daily cap",
      "vi": "Trần ngày"
    },
    "definition": {
      "en": "A per-key admission safeguard based on computer-local days and committed credits; 0 means unlimited. It is not Google balance.",
      "vi": "Hàng rào nhận việc theo khoá, tính theo ngày trên máy và credit đã cam kết; 0 là không giới hạn. Đây không phải số dư Google."
    }
  },
  {
    "id": "committed-credits",
    "term": {
      "en": "Committed credits",
      "vi": "Credit đã cam kết"
    },
    "definition": {
      "en": "Today’s submitted jobs count charged, falling back to price then estimate; unsubmitted queued estimates and running price-or-estimate holds also count, including older queued jobs.",
      "vi": "Việc đã gửi hôm nay tính charged, nếu thiếu dùng price rồi estimate; cộng giữ chỗ của việc chưa gửi đang chờ theo estimate và đang chạy theo price hoặc estimate, kể cả việc chờ cũ."
    }
  },
  {
    "id": "credit-amounts",
    "term": {
      "en": "Estimate, price and charged",
      "vi": "Estimate, price và charged"
    },
    "definition": {
      "en": "estimate is a prediction, price is the observed price, and charged is the recorded charge. None is extra Flow balance.",
      "vi": "estimate là dự tính, price là giá quan sát được, charged là khoản ghi nhận đã tính phí. Không giá trị nào là số dư Flow cấp thêm."
    }
  },
  {
    "id": "idempotency",
    "term": {
      "en": "Idempotency",
      "vi": "Chống tạo trùng"
    },
    "definition": {
      "en": "Idempotency-Key in REST or request_id in MCP accepts 1–200 visible ASCII characters without spaces. Reuse it with identical content to retry; ownership is per key and shared across operation kinds.",
      "vi": "Idempotency-Key của REST hoặc request_id của MCP nhận 1–200 ký tự ASCII nhìn thấy được, không có dấu cách. Thử lại dùng cùng mã và nội dung y hệt; mã thuộc từng khoá và dùng chung giữa các loại thao tác."
    }
  },
  {
    "id": "owner",
    "term": {
      "en": "Owner",
      "vi": "Chủ sở hữu"
    },
    "definition": {
      "en": "Jobs belong to the UI or key:<id>. A replacement key does not inherit an old key’s jobs, references or outputs; characters are shared.",
      "vi": "Việc thuộc giao diện hoặc key:<id>. Khoá thay thế không kế thừa việc, tham chiếu hay kết quả của khoá cũ; nhân vật dùng chung."
    }
  },
  {
    "id": "reference",
    "term": {
      "en": "Reference / ref",
      "vi": "Tham chiếu / ref"
    },
    "definition": {
      "en": "An uploaded reference is addressed by a 32-character lowercase hexadecimal token, not a Windows file path.",
      "vi": "Tham chiếu đã tải lên được gọi bằng token 32 ký tự hex viết thường, không phải đường dẫn Windows."
    }
  },
  {
    "id": "output",
    "term": {
      "en": "Output / output_id",
      "vi": "Đầu ra / output_id"
    },
    "definition": {
      "en": "A generated result has its own output_id, distinct from job_id. Download it through its contentUrl; a missing local file returns 410 file_missing.",
      "vi": "Kết quả tạo có output_id riêng, khác job_id. Tải qua contentUrl; tệp cục bộ bị mất trả 410 file_missing."
    }
  },
  {
    "id": "long-poll",
    "term": {
      "en": "Long-poll",
      "vi": "Chờ dài"
    },
    "definition": {
      "en": "Wait on an existing job with REST timeout or MCP timeout_sec: default 30 seconds, maximum 50. A timeout does not mean the job failed.",
      "vi": "Chờ việc đã có bằng timeout của REST hoặc timeout_sec của MCP: mặc định 30 giây, tối đa 50. Hết thời gian chờ không có nghĩa việc thất bại."
    }
  },
  {
    "id": "wait-result",
    "term": {
      "en": "Wait result",
      "vi": "Kết quả chờ"
    },
    "definition": {
      "en": "REST x-wait-result and MCP waitResult report final, changed or timeout; inspect job status before waiting again.",
      "vi": "x-wait-result của REST và waitResult của MCP báo final, changed hoặc timeout; xem trạng thái việc trước khi chờ tiếp."
    }
  },
  {
    "id": "request-limits",
    "term": {
      "en": "Request limits",
      "vi": "Giới hạn yêu cầu"
    },
    "definition": {
      "en": "60 HTTP requests per sliding minute per key and 8 in flight are separate from daily_cap. MCP batches allow at most 10 messages; larger batches return HTTP 400 / JSON-RPC -32600.",
      "vi": "60 yêu cầu HTTP mỗi phút trượt theo khoá và 8 yêu cầu đang xử lý khác với daily_cap. Batch MCP tối đa 10 thông điệp; lớn hơn trả HTTP 400 / JSON-RPC -32600."
    }
  },
  {
    "id": "revoked-key",
    "term": {
      "en": "Revoked key",
      "vi": "Khoá đã thu hồi"
    },
    "definition": {
      "en": "Revocation rejects the next request, but does not cancel already authorized work or queued jobs.",
      "vi": "Thu hồi chặn yêu cầu tiếp theo, không huỷ thao tác đã xác thực hay việc đang chờ."
    }
  },
  {
    "id": "uncertain",
    "term": {
      "en": "Uncertain result",
      "vi": "Kết quả chưa chắc chắn"
    },
    "definition": {
      "en": "uncertain:true means check the existing job in the app before considering another generation, which may cost credits again.",
      "vi": "uncertain:true nghĩa là cần kiểm tra việc đã có trong app trước khi cân nhắc tạo lại, vì có thể tốn credit lần nữa."
    }
  },
  {
    "id": "mcp-resource",
    "term": {
      "en": "MCP guide resource",
      "vi": "Tài nguyên hướng dẫn MCP"
    },
    "definition": {
      "en": "flowstudio://guide is the server’s Markdown agent guide, without a key; it is not a public website URL.",
      "vi": "flowstudio://guide là hướng dẫn agent Markdown của máy chủ, không chứa khoá; đây không phải URL website công khai."
    }
  },
  {
    "id": "remote-access",
    "term": {
      "en": "Remote access",
      "vi": "Truy cập từ xa"
    },
    "definition": {
      "en": "An optional public HTTPS address for the app through a Cloudflare tunnel the app runs itself, so cloud agents can call MCP and REST. Off by default; only keys with Remote use work there.",
      "vi": "Địa chỉ HTTPS công khai tuỳ chọn cho app, qua đường hầm Cloudflare do app tự chạy, để agent trên đám mây gọi MCP và REST. Mặc định tắt; chỉ khoá bật Dùng từ xa dùng được ở đó."
    }
  },
  {
    "id": "quick-link",
    "term": {
      "en": "Quick link",
      "vi": "Đường tạm"
    },
    "definition": {
      "en": "A Cloudflare quick tunnel at a random *.trycloudflare.com address that needs no account and changes every time it restarts.",
      "vi": "Quick tunnel của Cloudflare với địa chỉ ngẫu nhiên *.trycloudflare.com, không cần tài khoản và đổi mỗi lần bật lại."
    }
  },
  {
    "id": "connected-app",
    "term": {
      "en": "Connected app",
      "vi": "Ứng dụng đã kết nối"
    },
    "definition": {
      "en": "An agent that signed in with OAuth on the connect page using a key with Remote use. It acts as that key and can be disconnected separately.",
      "vi": "Agent đã đăng nhập OAuth ở trang kết nối bằng khoá bật Dùng từ xa. Nó hoạt động như khoá đó và có thể ngắt riêng."
    }
  },
  {
    "id": "agent-runtime",
    "term": {
      "en": "Local and cloud agents",
      "vi": "Agent cục bộ và cloud"
    },
    "definition": {
      "en": "A local agent must share the Windows app’s loopback context and support HTTP headers. A cloud agent cannot call that loopback; it uses remote access through Cloudflare with a key that has Remote use.",
      "vi": "Agent cục bộ phải dùng chung ngữ cảnh loopback của app Windows và hỗ trợ header HTTP. Agent cloud không gọi được loopback đó; nó dùng truy cập từ xa qua Cloudflare với khoá bật Dùng từ xa."
    }
  },
  {
    "id": "simulated-preview",
    "term": {
      "en": "Simulated preview",
      "vi": "Bản xem trước mô phỏng"
    },
    "definition": {
      "en": "The web preview simulates API settings without opening a real socket; use the Windows app for connections.",
      "vi": "Bản xem trước web mô phỏng thiết lập API, không mở socket thật; dùng app Windows để kết nối."
    }
  },
  {
    "id": "api-problem",
    "term": {
      "en": "API problem and MCP isError",
      "vi": "Lỗi API và isError của MCP"
    },
    "definition": {
      "en": "REST uses RFC 9457 problem responses. MCP tool failure may return HTTP 200 with isError:true and problem details in structuredContent; Recent calls still marks it as an error.",
      "vi": "REST dùng phản hồi lỗi RFC 9457. Công cụ MCP có thể trả HTTP 200 với isError:true và chi tiết lỗi trong structuredContent; Nhật ký gọi gần đây vẫn đánh dấu là lỗi."
    }
  }
];
