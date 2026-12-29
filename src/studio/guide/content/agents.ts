import type { GuideArticle } from "../types";

export const AGENTS: GuideArticle[] = [
  {
    "slug": "connect-overview",
    "chapter": "agents",
    "order": 1,
    "title": {
      "en": "Connect an AI agent",
      "vi": "Kết nối AI agent"
    },
    "summary": {
      "en": "Choose a local client, enable the server, and verify read-only access before generation.",
      "vi": "Chọn client cục bộ, bật máy chủ và kiểm tra quyền đọc trước khi tạo nội dung."
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "vi": "Chạy GFlow4AI (app hiển thị Flow Studio) trên Windows; bản xem trước web không mở cổng thật."
      },
      {
        "en": "Check whether the client runs on this PC; cloud agents use [remote access](/docs/remote-access).",
        "vi": "Kiểm tra client có chạy trên máy này không; agent trên đám mây dùng [truy cập từ xa](/docs/remote-access)."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check where the agent runs",
          "vi": "Kiểm tra nơi agent chạy"
        },
        "body": {
          "en": "The server binds only IPv4 `127.0.0.1`, not LAN or Internet. Clients on this PC call it directly. Claude.ai, ChatGPT, hosted n8n, Make and agents on another machine cannot reach your loopback: turn on [remote access](/docs/remote-access), which connects through Cloudflare without opening a port. WSL, containers and SSH workspaces may also have a different loopback.",
          "vi": "Máy chủ chỉ nghe IPv4 `127.0.0.1`, không nghe LAN hay Internet. Client trên máy này gọi trực tiếp. Claude.ai, ChatGPT, n8n cloud, Make và agent ở máy khác không tới được loopback của bạn: bật [truy cập từ xa](/docs/remote-access), kết nối qua Cloudflare mà không mở cổng. WSL, container và workspace SSH cũng có thể dùng loopback khác."
        }
      },
      {
        "title": {
          "en": "Enable the server",
          "vi": "Bật máy chủ"
        },
        "body": {
          "en": "Open **Settings** → **API & agent**, then turn on **Enable API server**. Check **Running · this computer only** and copy the displayed address; the default is `http://127.0.0.1:47831`. Keep the desktop app running.",
          "vi": "Mở **Cài đặt** → **API & agent**, rồi bật **Bật máy chủ API**. Kiểm tra **Đang chạy · chỉ máy này** và chép địa chỉ hiển thị; mặc định là `http://127.0.0.1:47831`. Giữ app desktop chạy."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Create a separate key",
          "vi": "Tạo khoá riêng"
        },
        "body": {
          "en": "Create one named key per client with only the needed scopes and a daily cap. Save its full secret before closing the reveal dialog; see [API keys](/docs/api-keys). Do not use Google passwords or cookies.",
          "vi": "Tạo khoá có tên riêng cho từng client, chỉ cấp quyền cần thiết và đặt trần ngày. Lưu toàn bộ khoá trước khi đóng hộp hiển thị; xem [khoá API](/docs/api-keys). Không dùng mật khẩu Google hay cookie."
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Choose MCP or REST",
          "vi": "Chọn MCP hoặc REST"
        },
        "body": {
          "en": "Use [MCP setup](/docs/mcp-setup) for a local client that supports authenticated HTTP, or [REST](/docs/rest-api) for scripts. Both use this exact header, with the full local key replacing the placeholder. Query tokens and `X-API-Key` do not authenticate.",
          "vi": "Dùng [thiết lập MCP](/docs/mcp-setup) cho client cục bộ hỗ trợ HTTP có xác thực, hoặc [REST](/docs/rest-api) cho script. Cả hai dùng đúng header dưới đây, thay chỗ giữ bằng khoá cục bộ đầy đủ. Token trên URL và `X-API-Key` không xác thực được."
        },
        "shot": "settings-api-agents",
        "code": {
          "lang": "http",
          "text": "Authorization: Bearer fsk_…"
        }
      },
      {
        "title": {
          "en": "Test reading before generation",
          "vi": "Thử đọc trước khi tạo"
        },
        "body": {
          "en": "Call `flow_status` or `GET /v1/status`, then inspect models. Generation may cost credits: keep the same idempotency identifier on retries and follow the existing job. Review [agent limits](/docs/agent-limits) before allowing unattended work.",
          "vi": "Gọi `flow_status` hoặc `GET /v1/status`, rồi xem model. Tạo nội dung có thể tốn credit: giữ nguyên mã chống trùng khi thử lại và theo dõi việc đã có. Đọc [giới hạn agent](/docs/agent-limits) trước khi cho chạy tự động."
        }
      }
    ],
    "success": {
      "en": "Your local client can read authenticated status without exposing the server to the network.",
      "vi": "Client cục bộ đọc được trạng thái có xác thực mà không mở máy chủ ra mạng."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why can a cloud connector not connect?",
          "vi": "Vì sao connector cloud không kết nối?"
        },
        "a": {
          "en": "Its 127.0.0.1 is not your PC. Use the MCP address from [remote access](/docs/remote-access) instead, with a key that has Remote use.",
          "vi": "127.0.0.1 của nó không phải PC của bạn. Dùng Địa chỉ MCP trong [truy cập từ xa](/docs/remote-access), với khoá đã bật Dùng từ xa."
        }
      },
      {
        "q": {
          "en": "Why does the web preview not respond?",
          "vi": "Vì sao bản xem trước web không trả lời?"
        },
        "a": {
          "en": "It simulates settings without opening a socket. Start the Windows app and enable its server.",
          "vi": "Bản xem trước mô phỏng thiết lập, không mở socket. Hãy chạy app Windows rồi bật máy chủ."
        }
      },
      {
        "q": {
          "en": "Why is the connection refused?",
          "vi": "Vì sao kết nối bị từ chối?"
        },
        "a": {
          "en": "Check the running status and current port, then use 127.0.0.1 explicitly. Update every client after changing the port.",
          "vi": "Kiểm tra trạng thái chạy và cổng hiện tại, rồi dùng rõ 127.0.0.1. Cập nhật mọi client sau khi đổi cổng."
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "rest-api",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "api-keys",
    "chapter": "agents",
    "order": 2,
    "title": {
      "en": "Create and protect API keys",
      "vi": "Tạo và bảo vệ khoá API"
    },
    "summary": {
      "en": "Give each local client minimal permissions and a daily credit budget, then save its secret once.",
      "vi": "Cấp quyền tối thiểu và ngân sách credit ngày cho từng client, rồi lưu khoá ngay khi tạo."
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "vi": "Chạy GFlow4AI (app hiển thị Flow Studio) trên Windows; bản xem trước web không mở cổng thật."
      },
      {
        "en": "Enable the local server and decide which operations the client needs.",
        "vi": "Bật máy chủ cục bộ và xác định thao tác client cần dùng."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Open the key list",
          "vi": "Mở danh sách khoá"
        },
        "body": {
          "en": "Open **Settings** → **API & agent** and find **API keys**. Choose **Create key** for a separate client identity; at most 50 active keys are allowed.",
          "vi": "Mở **Cài đặt** → **API & agent**, tìm **Khoá API**. Chọn **Tạo khoá** để cấp danh tính riêng cho client; tối đa 50 khoá đang hoạt động."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Name the client and choose scopes",
          "vi": "Đặt tên client và chọn quyền"
        },
        "body": {
          "en": "Use a required name of at most 60 characters; whitespace is normalized and active names must be unique ignoring case. Defaults are `read` + `generate`: **read** covers status, models, jobs and downloads; **generate** covers uploads, generation, follow-ups and cancellation. **characters** permits character creation and REST updates; monitoring a generation also needs `read`.",
          "vi": "Tên bắt buộc, tối đa 60 ký tự; app chuẩn hoá khoảng trắng và không cho trùng tên khoá đang hoạt động, kể cả khác hoa thường. Mặc định là `read` + `generate`: **đọc** cho trạng thái, model, việc và tải kết quả; **tạo** cho tải tham chiếu, tạo, thao tác tiếp và huỷ. **nhân vật** cho tạo nhân vật và sửa qua REST; theo dõi việc tạo cần thêm `read`."
        }
      },
      {
        "title": {
          "en": "Set a meaningful cap",
          "vi": "Đặt trần phù hợp"
        },
        "body": {
          "en": "Set **Daily credits cap** to an integer from 0 to 100,000; the initial value is 200. Zero or a blank field means unlimited, not a zero-credit allowance. The cap uses computer-local days and includes committed queued work; see [agent limits](/docs/agent-limits).",
          "vi": "Đặt **Trần credit mỗi ngày** là số nguyên từ 0 đến 100.000; giá trị ban đầu là 200. Số 0 hoặc ô trống là không giới hạn, không phải chỉ cho dùng 0 credit. Trần tính theo ngày trên máy và gồm việc chờ đã giữ ngân sách; xem [giới hạn agent](/docs/agent-limits)."
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Save the secret and configuration",
          "vi": "Lưu khoá và cấu hình"
        },
        "body": {
          "en": "After creating the key, copy the full secret and, if needed, **MCP configuration with this key** before choosing **Key saved**. Keys are `fsk_` plus 32 letters/digits; storage keeps a SHA-256 hash and eight-character prefix, not the full secret. The app does not clear your clipboard or client configuration for you.",
          "vi": "Sau khi tạo, chép khoá đầy đủ và **Cấu hình MCP có sẵn khoá này** nếu cần, trước khi chọn **Tôi đã lưu khoá**. Khoá gồm `fsk_` và 32 chữ/số; app lưu mã băm SHA-256 và tiền tố tám ký tự, không lưu khoá đầy đủ. App không tự xoá clipboard hay cấu hình client của bạn."
        },
        "code": {
          "lang": "http",
          "text": "Authorization: Bearer fsk_…"
        }
      },
      {
        "title": {
          "en": "Check ownership and usage",
          "vi": "Kiểm tra quyền sở hữu và sử dụng"
        },
        "body": {
          "en": "Return to the masked key list to inspect usage and last use; last-use updates are throttled to 30 seconds. A key can read only its own jobs, references and output files, while characters are shared across the app. A replacement key is a different owner and cannot retrieve the old key’s jobs.",
          "vi": "Trở lại danh sách khoá đã che để xem sử dụng và lần dùng gần nhất; thời điểm dùng cập nhật cách nhau ít nhất 30 giây. Khoá chỉ đọc được việc, tham chiếu và tệp kết quả của mình, còn nhân vật dùng chung toàn app. Khoá thay thế là chủ sở hữu khác, không đọc được việc của khoá cũ."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Replace or revoke safely",
          "vi": "Thay hoặc thu hồi an toàn"
        },
        "body": {
          "en": "There is no edit-name, edit-scope, edit-cap or expiry control for an existing key: create a replacement, update the client, then choose **Revoke** for the old key and confirm. **Keep key** leaves it active. Revocation rejects the next request, not already authorized work; cancel queued jobs separately in the app.",
          "vi": "Không có thao tác sửa tên, quyền, trần hay hạn dùng của khoá hiện có: tạo khoá thay thế, cập nhật client, rồi chọn **Thu hồi** cho khoá cũ và xác nhận. **Giữ lại** giữ khoá hoạt động. Thu hồi chặn yêu cầu tiếp theo, không chặn thao tác đã được xác thực; hãy huỷ việc chờ riêng trong app."
        }
      }
    ],
    "success": {
      "en": "The client uses its saved key, and you can identify its masked record and budget in the list.",
      "vi": "Client dùng khoá đã lưu, còn bạn nhận ra bản ghi đã che và ngân sách của nó trong danh sách."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "I lost the full key. Can I reveal it again?",
          "vi": "Mất khoá đầy đủ có xem lại được không?"
        },
        "a": {
          "en": "No. Create a replacement and revoke the lost key; old jobs remain owned by the old key.",
          "vi": "Không. Tạo khoá thay thế và thu hồi khoá mất; việc cũ vẫn thuộc khoá cũ."
        }
      },
      {
        "q": {
          "en": "Why is key creation rejected?",
          "vi": "Vì sao tạo khoá bị từ chối?"
        },
        "a": {
          "en": "Use a unique nonempty name of at most 60 characters, at least one scope, and an integer cap within 0–100000. Revoke unused keys if 50 are active.",
          "vi": "Dùng tên riêng không trống tối đa 60 ký tự, ít nhất một quyền và trần nguyên trong 0–100000. Thu hồi khoá không dùng nếu đã có 50 khoá hoạt động."
        }
      },
      {
        "q": {
          "en": "Why does status work but generation fail?",
          "vi": "Vì sao đọc trạng thái được nhưng tạo thất bại?"
        },
        "a": {
          "en": "Check generate scope, the daily cap, and profile readiness. A read-only key cannot submit or cancel jobs.",
          "vi": "Kiểm tra quyền generate, trần ngày và hồ sơ sẵn sàng. Khoá chỉ đọc không gửi hay huỷ việc được."
        }
      }
    ],
    "related": [
      "connect-overview",
      "mcp-setup",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "mcp-setup",
    "chapter": "agents",
    "order": 3,
    "title": {
      "en": "Set up local MCP",
      "vi": "Thiết lập MCP cục bộ"
    },
    "summary": {
      "en": "Connect through authenticated HTTP, discover the tools, and follow one job without duplicate generation.",
      "vi": "Kết nối HTTP có xác thực, khám phá công cụ và theo dõi một việc mà không tạo trùng."
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "vi": "Chạy GFlow4AI (app hiển thị Flow Studio) trên Windows; bản xem trước web không mở cổng thật."
      },
      {
        "en": "Check whether the client runs on this PC; cloud agents use [remote access](/docs/remote-access).",
        "vi": "Kiểm tra client có chạy trên máy này không; agent trên đám mây dùng [truy cập từ xa](/docs/remote-access)."
      },
      {
        "en": "Save a key with read; add generate only when ready to submit work.",
        "vi": "Lưu khoá có read; chỉ thêm generate khi sẵn sàng gửi việc."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Check client transport support",
          "vi": "Kiểm tra transport của client"
        },
        "body": {
          "en": "Your client must run in the Windows app’s local network context and support HTTP MCP with custom Authorization headers. The server accepts POST `/mcp` with JSON, not a stdio executable or a separate GET/SSE stream. Supported protocol versions are `2025-06-18`, `2025-03-26` and `2024-11-05`.",
          "vi": "Client phải chạy trong ngữ cảnh mạng cục bộ của app Windows và hỗ trợ MCP HTTP kèm header Authorization tuỳ chỉnh. Máy chủ nhận POST `/mcp` dạng JSON, không có chương trình stdio hay luồng GET/SSE riêng. Các phiên bản giao thức hỗ trợ là `2025-06-18`, `2025-03-26` và `2024-11-05`."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Copy the app configuration",
          "vi": "Chép cấu hình của app"
        },
        "body": {
          "en": "Open **Settings** → **API & agent**, enable the server and create a key. Copy the keyed configuration while its reveal dialog is open; the later MCP section contains only a placeholder. This is the app-generated HTTP format, not a certified native format for every client: replace `fsk_…` and use the current port.",
          "vi": "Mở **Cài đặt** → **API & agent**, bật máy chủ và tạo khoá. Chép cấu hình có khoá khi hộp hiển thị còn mở; phần MCP phía dưới chỉ có chỗ giữ. Đây là định dạng HTTP do app tạo, không phải định dạng gốc được chứng nhận cho mọi client: thay `fsk_…` và dùng cổng hiện tại."
        },
        "code": {
          "lang": "json",
          "text": "{\n  \"mcpServers\": {\n    \"flow-studio\": {\n      \"type\": \"http\",\n      \"url\": \"http://127.0.0.1:47831/mcp\",\n      \"headers\": {\n        \"Authorization\": \"Bearer fsk_…\"\n      }\n    }\n  }\n}"
        }
      },
      {
        "title": {
          "en": "Adapt the client format carefully",
          "vi": "Điều chỉnh đúng định dạng client"
        },
        "body": {
          "en": "Check your client’s docs for the current schema and location; merge the server entry without overwriting other servers. Claude Desktop, Cursor, Claude Code, LM Studio, Cline, Warp, Google Antigravity and Grok CLI need verified HTTP/header support; their native files or commands are not proved here. VS Code/GitHub Copilot may need a different wrapper, Codex a TOML format, Windsurf or Gemini CLI different URL fields, OpenCode a remote schema, Hermes Agent YAML, and OpenClaw or local n8n UI fields: check your client’s docs for each. None of these client-specific formats or versions is certified by this repository; cloud Claude, Lovable, Manus and ChatGPT have no working direct loopback configuration.",
          "vi": "Kiểm tra tài liệu client để biết schema và nơi cấu hình hiện tại; gộp mục máy chủ, không ghi đè các máy chủ khác. Claude Desktop, Cursor, Claude Code, LM Studio, Cline, Warp, Google Antigravity và Grok CLI cần xác minh hỗ trợ HTTP/header; repo không chứng minh tệp hay lệnh gốc của chúng. VS Code/GitHub Copilot có thể cần lớp bao khác, Codex dùng TOML, Windsurf hoặc Gemini CLI dùng trường URL khác, OpenCode có schema remote, Hermes Agent dùng YAML, còn OpenClaw hoặc n8n cục bộ dùng trường giao diện: kiểm tra tài liệu từng client. Repo không chứng nhận các định dạng hay phiên bản client này; Claude cloud, Lovable, Manus và ChatGPT không có cấu hình loopback trực tiếp hoạt động."
        },
        "shot": "settings-api-agents"
      },
      {
        "title": {
          "en": "Initialize and discover tools",
          "vi": "Khởi tạo và khám phá công cụ"
        },
        "body": {
          "en": "Use the client’s connect/discover action, or send these JSON-RPC bodies in separate authenticated POST requests to `/mcp` with `Content-Type: application/json`. Expect negotiated protocol details, then 14 tool schemas; initialization alone does not prove generation permissions. This batch is also a valid discovery request.",
          "vi": "Dùng thao tác kết nối/khám phá của client, hoặc gửi các nội dung JSON-RPC này qua POST có xác thực tới `/mcp` với `Content-Type: application/json`. Bạn sẽ nhận thông tin giao thức rồi schema của 14 công cụ; khởi tạo thành công chưa chứng minh có quyền tạo. Batch dưới đây cũng là yêu cầu khám phá hợp lệ."
        },
        "code": {
          "lang": "json",
          "text": "[\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 1,\n    \"method\": \"initialize\",\n    \"params\": {\n      \"protocolVersion\": \"2025-06-18\",\n      \"capabilities\": {},\n      \"clientInfo\": {\n        \"name\": \"local-check\",\n        \"version\": \"1\"\n      }\n    }\n  },\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 2,\n    \"method\": \"tools/list\",\n    \"params\": {}\n  }\n]"
        }
      },
      {
        "title": {
          "en": "Read status and the guide",
          "vi": "Đọc trạng thái và hướng dẫn"
        },
        "body": {
          "en": "Call `flow_status` and `flow_models` with `{}` before paid work; models include observations, costs and follow-up information. Read the guide resource using the request below. Results contain text plus `structuredContent`; check JSON-RPC `error` and tool `isError:true` even when HTTP status is 200.",
          "vi": "Gọi `flow_status` và `flow_models` với `{}` trước khi dùng thao tác tốn credit; danh sách model có thông tin quan sát, chi phí và thao tác tiếp. Đọc tài nguyên hướng dẫn bằng yêu cầu dưới đây. Kết quả có text và `structuredContent`; kiểm tra `error` JSON-RPC và `isError:true` của công cụ ngay cả khi HTTP là 200."
        },
        "code": {
          "lang": "json",
          "text": "[\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 3,\n    \"method\": \"tools/call\",\n    \"params\": {\n      \"name\": \"flow_status\",\n      \"arguments\": {}\n    }\n  },\n  {\n    \"jsonrpc\": \"2.0\",\n    \"id\": 4,\n    \"method\": \"resources/read\",\n    \"params\": {\n      \"uri\": \"flowstudio://guide\"\n    }\n  }\n]"
        }
      },
      {
        "title": {
          "en": "Submit once and follow the returned job",
          "vi": "Gửi một lần và theo dõi việc trả về"
        },
        "body": {
          "en": "After confirming the model in `flow_models`, use `flow_generate` with the example below; it may cost credits. Save the returned `id`, then call `flow_get_job` or `flow_wait_job` with `job_id` (and optional `timeout_sec`, 0–50). Reuse the same `request_id` and identical arguments after a lost response; `replayed` indicates reuse and `waitResult` reports final/changed/timeout. If `uncertain:true`, inspect the existing job in the app instead of creating a replacement.",
          "vi": "Sau khi xác nhận model trong `flow_models`, dùng `flow_generate` theo mẫu dưới đây; có thể tốn credit. Lưu `id` trả về, rồi gọi `flow_get_job` hoặc `flow_wait_job` với `job_id` (và `timeout_sec` tuỳ chọn, 0–50). Giữ nguyên `request_id` và tham số khi mất phản hồi; `replayed` cho biết dùng lại việc, `waitResult` báo final/changed/timeout. Nếu `uncertain:true`, kiểm tra việc hiện có trong app thay vì tạo việc thay thế."
        },
        "code": {
          "lang": "json",
          "text": "{\n  \"jsonrpc\": \"2.0\",\n  \"id\": 5,\n  \"method\": \"tools/call\",\n  \"params\": {\n    \"name\": \"flow_generate\",\n    \"arguments\": {\n      \"request_id\": \"guide-image-001\",\n      \"mode\": \"image\",\n      \"model\": \"nano-banana-2.1\",\n      \"prompt\": \"A paper boat on a calm lake\",\n      \"count\": 1\n    }\n  }\n}"
        }
      },
      {
        "title": {
          "en": "Use the remaining tools within their scope",
          "vi": "Dùng các công cụ còn lại đúng quyền"
        },
        "body": {
          "en": "The 14 tools are `flow_status`, `flow_models`, `flow_upload_reference`, `flow_generate`, `flow_get_job`, `flow_wait_job`, `flow_list_jobs`, `flow_cancel_job`, `flow_extend_video`, `flow_edit_video`, `flow_upscale`, `flow_list_characters`, `flow_create_character`, `flow_list_voices`. Follow-ups require `output_id` and `request_id`; extend/edit also require `prompt`; character creation is not idempotent. Upload accepts `file_path` or image-only `data_base64`; paths must be absolute and readable by the Windows app, outside app-private/library folders, with no UNC/device/ADS paths; videos need `rights_confirmed:true`. There is no character-update or output-download MCP tool: use the returned REST `contentUrl` with the same key for downloads.",
          "vi": "Có 14 công cụ: `flow_status`, `flow_models`, `flow_upload_reference`, `flow_generate`, `flow_get_job`, `flow_wait_job`, `flow_list_jobs`, `flow_cancel_job`, `flow_extend_video`, `flow_edit_video`, `flow_upscale`, `flow_list_characters`, `flow_create_character`, `flow_list_voices`. Thao tác tiếp cần `output_id` và `request_id`; kéo dài/sửa cần thêm `prompt`; tạo nhân vật không có chống trùng. Tải tham chiếu nhận `file_path` hoặc `data_base64` chỉ cho ảnh; đường dẫn phải tuyệt đối, app Windows đọc được, ngoài thư mục riêng/Thư viện và không dùng UNC/device/ADS; video cần `rights_confirmed:true`. Không có công cụ MCP sửa nhân vật hay tải kết quả: dùng REST `contentUrl` trả về với cùng khoá để tải."
        }
      }
    ],
    "success": {
      "en": "The client discovers 14 tools and reads status and the guide without submitting a generation.",
      "vi": "Client khám phá được 14 công cụ, đọc trạng thái và hướng dẫn mà chưa gửi tạo nội dung."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "The client only supports stdio. What command should I enter?",
          "vi": "Client chỉ hỗ trợ stdio thì nhập lệnh nào?"
        },
        "a": {
          "en": "No stdio command or bundled bridge is provided. Use a client with authenticated HTTP support; do not invent a binary path.",
          "vi": "App không cung cấp lệnh stdio hay cầu nối đi kèm. Dùng client hỗ trợ HTTP có xác thực; không tự đặt đường dẫn chương trình."
        }
      },
      {
        "q": {
          "en": "Why does GET /mcp return 405?",
          "vi": "Vì sao GET /mcp trả 405?"
        },
        "a": {
          "en": "Only JSON POST is accepted. A client requiring an independent SSE stream cannot use that transport here.",
          "vi": "Chỉ nhận POST JSON. Client bắt buộc có luồng SSE riêng không dùng được transport đó ở đây."
        }
      },
      {
        "q": {
          "en": "HTTP succeeded but the tool failed. Why?",
          "vi": "HTTP thành công nhưng công cụ lỗi là sao?"
        },
        "a": {
          "en": "Inspect isError and structuredContent for the actual error, scopes or validation details. Failed tool calls are marked as errors in the API log too.",
          "vi": "Đọc isError và structuredContent để biết lỗi thật, quyền hay chi tiết tham số. Lời gọi công cụ thất bại cũng được đánh dấu lỗi trong nhật ký API."
        }
      }
    ],
    "related": [
      "api-keys",
      "rest-api",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "rest-api",
    "chapter": "agents",
    "order": 4,
    "title": {
      "en": "Use the local REST API",
      "vi": "Dùng REST API cục bộ"
    },
    "summary": {
      "en": "Check status, submit one idempotent job, wait for it, and download its actual output.",
      "vi": "Kiểm tra trạng thái, gửi một việc chống trùng, chờ và tải đúng kết quả của việc đó."
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "vi": "Chạy GFlow4AI (app hiển thị Flow Studio) trên Windows; bản xem trước web không mở cổng thật."
      },
      {
        "en": "Use Windows PowerShell with curl.exe and a saved read + generate key; replace placeholders before running.",
        "vi": "Dùng Windows PowerShell có curl.exe và khoá read + generate đã lưu; thay chỗ giữ trước khi chạy."
      },
      {
        "en": "Sign in a ready Google Flow profile and review the model and possible credit cost.",
        "vi": "Đăng nhập hồ sơ Google Flow sẵn sàng, xem model và chi phí credit có thể phát sinh."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Copy the current server address",
          "vi": "Chép địa chỉ máy chủ hiện tại"
        },
        "body": {
          "en": "In **Settings** → **API & agent**, enable the server and copy its current address. The following commands use PowerShell and the default port 47831; change it if your app uses another port. Keep this shell open so its variables remain available.",
          "vi": "Trong **Cài đặt** → **API & agent**, bật máy chủ rồi chép địa chỉ hiện tại. Các lệnh dưới dùng PowerShell và cổng mặc định 47831; đổi nếu app của bạn dùng cổng khác. Giữ cửa sổ shell này mở để còn các biến."
        },
        "shot": "settings-api",
        "code": {
          "lang": "powershell",
          "text": "$base = 'http://127.0.0.1:47831'\n$key = 'fsk_…'"
        }
      },
      {
        "title": {
          "en": "Test public and authenticated reads",
          "vi": "Thử đọc công khai và có xác thực"
        },
        "body": {
          "en": "Health returns `{ok:true,version}` and the OpenAPI document describes schemas; neither tests the key. Authenticated status returns profile readiness, queue state and aggregate credits, not a promise that this key can spend that balance. The live schema is useful but not a complete operational reference; use the rules below too.",
          "vi": "Health trả `{ok:true,version}` còn tài liệu OpenAPI mô tả schema; cả hai không kiểm tra khoá. Trạng thái có xác thực trả độ sẵn sàng hồ sơ, hàng chờ và credit tổng hợp, không hứa khoá này được tiêu hết số dư đó. Schema trực tiếp hữu ích nhưng không phải tham chiếu vận hành đầy đủ; đọc cả quy tắc bên dưới."
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -sS \"$base/v1/health\"\ncurl.exe -sS \"$base/v1/openapi.json\"\ncurl.exe -sS \"$base/v1/status\" -H \"Authorization: Bearer $key\"\ncurl.exe -sS \"$base/v1/models\" -H \"Authorization: Bearer $key\""
        }
      },
      {
        "title": {
          "en": "Prepare model and optional references",
          "vi": "Chuẩn bị model và tham chiếu tuỳ chọn"
        },
        "body": {
          "en": "Read `/v1/models` for models, observed information and follow-up support before selecting a model. `POST /v1/references` takes raw PNG/JPEG/WebP up to 20 MiB or MP4/MOV/AVI/WMV up to 1 GiB, not multipart; videos require `X-Rights-Confirmed: true`, and optional `X-File-Name` is percent-decoded. Save its returned reference ID (32 lowercase hex characters); JSON job fields use IDs, not Windows paths. The optional image upload below requires an existing file.",
          "vi": "Đọc `/v1/models` để biết model, thông tin quan sát và hỗ trợ thao tác tiếp trước khi chọn. `POST /v1/references` nhận dữ liệu thô PNG/JPEG/WebP tối đa 20 MiB hoặc MP4/MOV/AVI/WMV tối đa 1 GiB, không phải multipart; video cần `X-Rights-Confirmed: true`, còn `X-File-Name` tuỳ chọn được giải mã phần trăm. Lưu ID tham chiếu trả về (32 ký tự hex thường); trường JSON của việc dùng ID, không dùng đường dẫn Windows. Lệnh tải ảnh tuỳ chọn dưới đây cần tệp có sẵn."
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -sS \"$base/v1/references\" -H \"Authorization: Bearer $key\" -H \"Content-Type: image/png\" -H \"X-File-Name: reference.png\" --data-binary \"@C:/path/reference.png\""
        }
      },
      {
        "title": {
          "en": "Create one idempotent job",
          "vi": "Tạo một việc chống trùng"
        },
        "body": {
          "en": "Confirm `nano-banana-2.1` is available, then run this example; generation may cost credits. Required JSON fields are `mode`, `model`, `prompt`; defaults are aspect 16:9 and count 1; optional fields are `resolution`, `durationSec`, `startImage`, `endImage`, `references`, `characters`, `editVideo`. Modes are `image`, `video_text`, `video_frames`, `video_ingredients`, `video_edit`; model-specific validation still applies and unknown properties are rejected. A new job returns 201 and `location`; identical retries with the same `Idempotency-Key` return 200 and `idempotent-replayed:true`; reuse with changed content conflicts.",
          "vi": "Xác nhận `nano-banana-2.1` khả dụng rồi chạy mẫu; tạo nội dung có thể tốn credit. JSON bắt buộc có `mode`, `model`, `prompt`; mặc định aspect 16:9 và count 1; trường tuỳ chọn gồm `resolution`, `durationSec`, `startImage`, `endImage`, `references`, `characters`, `editVideo`. Các mode là `image`, `video_text`, `video_frames`, `video_ingredients`, `video_edit`; vẫn kiểm tra theo model và từ chối thuộc tính lạ. Việc mới trả 201 và `location`; gửi lại nội dung y hệt với cùng `Idempotency-Key` trả 200 và `idempotent-replayed:true`; đổi nội dung mà giữ mã sẽ xung đột."
        },
        "code": {
          "lang": "powershell",
          "text": "@'\n{\"mode\":\"image\",\"model\":\"nano-banana-2.1\",\"prompt\":\"A paper boat on a calm lake\",\"count\":1}\n'@ | Set-Content -Encoding ascii -Path ./flow-job.json\n$job = curl.exe -sS \"$base/v1/jobs\" -H \"Authorization: Bearer $key\" -H 'Content-Type: application/json' -H 'Idempotency-Key: guide-image-001' --data-binary '@flow-job.json' | ConvertFrom-Json\n$job | ConvertTo-Json -Depth 10\n$jobId = $job.id"
        }
      },
      {
        "title": {
          "en": "Wait on the returned job",
          "vi": "Chờ việc đã trả về"
        },
        "body": {
          "en": "Use the actual returned ID, never guess one. The job includes status/stage, request fields, estimate/price/charged, waitingReason/note/error, uncertain, ISO timestamps, expectedOutputs and outputs; final statuses are `done`, `failed`, `cancelled`. Wait defaults to 30 seconds and clamps to 0–50; `x-wait-result` is final/changed/timeout, so timeout is not failure. If `uncertain:true`, inspect the existing job in the app rather than submitting another; cancellation cannot undo actual Flow charges.",
          "vi": "Dùng ID thật trả về, không tự đoán. Việc có status/stage, trường yêu cầu, estimate/price/charged, waitingReason/note/error, uncertain, thời gian ISO, expectedOutputs và outputs; trạng thái cuối là `done`, `failed`, `cancelled`. Chờ mặc định 30 giây, giới hạn 0–50; `x-wait-result` là final/changed/timeout nên timeout không phải thất bại. Nếu `uncertain:true`, xem việc hiện có trong app thay vì gửi việc khác; huỷ không hoàn lại credit Flow đã tính."
        },
        "code": {
          "lang": "powershell",
          "text": "curl.exe -i \"$base/v1/jobs/$jobId/wait?timeout=30\" -H \"Authorization: Bearer $key\"\n$job = curl.exe -sS \"$base/v1/jobs/$jobId\" -H \"Authorization: Bearer $key\" | ConvertFrom-Json\n$job | ConvertTo-Json -Depth 10"
        }
      },
      {
        "title": {
          "en": "Download the actual output",
          "vi": "Tải đúng kết quả"
        },
        "body": {
          "en": "After local saving completes, inspect `outputs` and use its actual `contentUrl`; the example saves the first output as a generic binary file. Outputs include id/index/kind/variant, dimensions, durationMs, bytes and action eligibility; choose a suitable extension afterward. GET/HEAD `/v1/outputs/{id}/content` supports one byte range (206); 410 `file_missing` means the local file is gone, so inspect the app and results folder before considering recovery. Follow-ups are allowed only when output actions say so and can cost credits again.",
          "vi": "Khi lưu cục bộ xong, xem `outputs` và dùng `contentUrl` thật; mẫu lưu kết quả đầu thành tệp nhị phân chung. Kết quả có id/index/kind/variant, kích thước, durationMs, bytes và quyền thao tác; sau đó chọn đuôi tệp phù hợp. GET/HEAD `/v1/outputs/{id}/content` hỗ trợ một khoảng byte (206); 410 `file_missing` nghĩa là mất tệp cục bộ, hãy kiểm tra app và thư mục kết quả trước khi phục hồi. Chỉ dùng thao tác tiếp khi actions cho phép và chúng có thể tốn credit lần nữa."
        },
        "code": {
          "lang": "powershell",
          "text": "$output = $job.outputs | Select-Object -First 1\nif (-not $output) { throw \"No saved output yet; inspect the existing job.\" }\ncurl.exe --fail-with-body -L \"$base$($output.contentUrl)\" -H \"Authorization: Bearer $key\" --output ./flow-output.bin"
        }
      },
      {
        "title": {
          "en": "Use the remaining routes safely",
          "vi": "Dùng các route còn lại an toàn"
        },
        "body": {
          "en": "All routes except health/schema require the bearer key; reads need `read`. GET `/v1/jobs?limit=20` returns `{jobs,nextCursor}` (limit 1–100; cursor is opaque); job detail/wait/content are key-owned. GET `/v1/voices` returns `{voices:[{id,gender,description,moTa}]}` and GET `/v1/characters` returns `{characters:[{id,name,personality,voice,readyOnProfiles,createdAt,updatedAt}]}`; POST `/v1/characters` accepts `{name,personality?,portrait,body?,voice?}`, PATCH `/v1/characters/{id}` accepts optional corresponding fields, both needing `characters`; voice supports auto/preset/custom. POST `/v1/jobs/{id}/cancel` needs `generate` and accepts empty body or `{}`; POST `/v1/outputs/{id}/extend` and `/edit` require `{prompt}`, while `/upscale` accepts empty or `{}`—all follow-ups need `generate` and `Idempotency-Key`, returning 201 or replay 200.",
          "vi": "Mọi route trừ health/schema đều cần bearer; đọc cần `read`. GET `/v1/jobs?limit=20` trả `{jobs,nextCursor}` (limit 1–100; cursor không tự diễn giải); chi tiết/chờ/tệp thuộc riêng khoá. GET `/v1/voices` trả `{voices:[{id,gender,description,moTa}]}`, GET `/v1/characters` trả `{characters:[{id,name,personality,voice,readyOnProfiles,createdAt,updatedAt}]}`; POST `/v1/characters` nhận `{name,personality?,portrait,body?,voice?}`, PATCH `/v1/characters/{id}` nhận các trường tương ứng tuỳ chọn, đều cần `characters`; voice hỗ trợ auto/preset/custom. POST `/v1/jobs/{id}/cancel` cần `generate`, nhận body trống hoặc `{}`; POST `/v1/outputs/{id}/extend` và `/edit` cần `{prompt}`, còn `/upscale` nhận trống hoặc `{}`—mọi thao tác tiếp cần `generate` và `Idempotency-Key`, trả 201 hoặc dùng lại 200."
        }
      }
    ],
    "success": {
      "en": "You have followed one returned job ID and downloaded a saved output using the same key.",
      "vi": "Bạn đã theo dõi một ID việc trả về và tải tệp kết quả bằng cùng khoá."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why does health work but status fail?",
          "vi": "Vì sao health được nhưng status lỗi?"
        },
        "a": {
          "en": "Health is public. Check the full bearer key and read scope; health does not validate either.",
          "vi": "Health công khai. Kiểm tra khoá bearer đầy đủ và quyền read; health không kiểm tra hai điều này."
        }
      },
      {
        "q": {
          "en": "What should I do after a lost POST response?",
          "vi": "Mất phản hồi POST thì làm gì?"
        },
        "a": {
          "en": "Retry identical content with the same Idempotency-Key (1–200 visible ASCII characters, without spaces), not a new one. Once you have the ID, poll that job.",
          "vi": "Gửi lại nội dung y hệt với cùng Idempotency-Key (1–200 ký tự ASCII nhìn thấy được, không có dấu cách), không đổi mã. Khi có ID, theo dõi việc đó."
        }
      },
      {
        "q": {
          "en": "Why does another key return not found?",
          "vi": "Vì sao khoá khác báo không tìm thấy?"
        },
        "a": {
          "en": "Jobs and outputs belong to the creating key. Use that key, or inspect the existing job in the app if it has been revoked.",
          "vi": "Việc và kết quả thuộc khoá tạo ra chúng. Dùng khoá đó, hoặc xem việc hiện có trong app nếu đã thu hồi khoá."
        }
      },
      {
        "q": {
          "en": "Why did JSON parsing fail in PowerShell?",
          "vi": "Vì sao PowerShell không đọc được JSON?"
        },
        "a": {
          "en": "Check the server address and raw response first. Use curl.exe, not the curl alias, and the file-based JSON example to avoid native quoting differences.",
          "vi": "Kiểm tra địa chỉ và phản hồi thô trước. Dùng curl.exe, không dùng alias curl, cùng mẫu JSON qua tệp để tránh khác biệt dấu nháy khi gọi chương trình ngoài."
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "agent-limits"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  },
  {
    "slug": "agent-limits",
    "chapter": "agents",
    "order": 5,
    "title": {
      "en": "Understand agent limits and logs",
      "vi": "Hiểu giới hạn và nhật ký agent"
    },
    "summary": {
      "en": "Control credit commitments, pace requests, and use the API log without confusing HTTP success with tool success.",
      "vi": "Kiểm soát ngân sách đã giữ, điều tiết yêu cầu và đọc nhật ký API mà không nhầm HTTP thành công với công cụ thành công."
    },
    "before": [
      {
        "en": "Run GFlow4AI (the app shows Flow Studio) on Windows; the web preview opens no real port.",
        "vi": "Chạy GFlow4AI (app hiển thị Flow Studio) trên Windows; bản xem trước web không mở cổng thật."
      },
      {
        "en": "Know the key that owns your jobs and keep its saved secret private.",
        "vi": "Biết khoá sở hữu việc của bạn và giữ kín khoá đã lưu."
      }
    ],
    "steps": [
      {
        "title": {
          "en": "Keep the loopback boundary",
          "vi": "Giữ ranh giới loopback"
        },
        "body": {
          "en": "Only `127.0.0.1` is bound; valid Host values are `127.0.0.1` or `localhost` with the current port. Any Origin header, even empty, is rejected with 403 `origin_forbidden`; a wrong Host gives 421 `host_mismatch`. The local door has no CORS headers or OAuth; use a local non-browser client, not a web page. Remote callers use the separate [remote access](/docs/remote-access) door with its own rules. Ports must be integers from 1024 to 65535; default 47831.",
          "vi": "Chỉ nghe `127.0.0.1`; Host hợp lệ là `127.0.0.1` hoặc `localhost` kèm cổng hiện tại. Mọi header Origin, kể cả rỗng, bị từ chối với 403 `origin_forbidden`; Host sai trả 421 `host_mismatch`. Cổng trên máy không có header CORS hay OAuth; hãy dùng client cục bộ không phải trang web. Người gọi từ xa đi qua cổng [truy cập từ xa](/docs/remote-access) riêng với luật riêng. Cổng là số nguyên 1024–65535; mặc định 47831."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Budget committed work",
          "vi": "Tính cả việc đã giữ ngân sách"
        },
        "body": {
          "en": "Create a minimal-scope key with **Daily credits cap**; default 200, integer 0–100000, with blank/0 meaning unlimited. Admission counts today’s submitted charged credits (fallback price, then estimate) plus estimates for all unsubmitted queued jobs and live price or estimate for running ones. Old unsubmitted jobs still reserve budget across midnight; the displayed usage is committed usage, not just settled charges. The cap is a safeguard, not extra Google balance or a universal final-price guarantee.",
          "vi": "Tạo khoá đủ quyền tối thiểu và đặt **Trần credit mỗi ngày**; mặc định 200, số nguyên 0–100000, trống/0 là không giới hạn. Khi nhận việc, app tính charged của việc đã gửi hôm nay (thiếu thì dùng price, rồi estimate), cộng ước tính của mọi việc chờ chưa gửi và giá trực tiếp hoặc ước tính của việc đang chạy. Việc cũ chưa gửi vẫn giữ ngân sách qua nửa đêm; số sử dụng hiển thị là ngân sách đã cam kết, không chỉ khoản đã chốt. Trần là hàng rào bảo vệ, không tăng số dư Google hay bảo đảm mọi giá cuối cùng."
        },
        "shot": "settings-api-key"
      },
      {
        "title": {
          "en": "Pace requests and waits",
          "vi": "Điều tiết yêu cầu và thời gian chờ"
        },
        "body": {
          "en": "REST and MCP share 60 HTTP requests per sliding minute per key and at most 8 in flight; the server allows 64 sockets total. Invalid-key anonymous requests share a 60/minute bucket; public health/schema bypass the authenticated limiter. Waits default to 30 seconds, at most 50, so prefer waiting over rapid polling; back off on 429. JSON-RPC batches count as one HTTP request toward the per-minute limit; each batch allows at most 10 messages. Larger batches return HTTP 400 with JSON-RPC error `-32600`.",
          "vi": "REST và MCP dùng chung 60 yêu cầu HTTP trong cửa sổ trượt một phút cho mỗi khoá và tối đa 8 yêu cầu đang xử lý; toàn máy chủ có tối đa 64 socket. Yêu cầu vô danh dùng khoá sai chung một nhóm 60/phút; health/schema công khai không qua giới hạn có xác thực. Chờ mặc định 30 giây, tối đa 50, nên dùng chờ thay vì hỏi dồn; giãn nhịp khi gặp 429. Batch JSON-RPC tính là một yêu cầu HTTP trong giới hạn phút; mỗi batch cho phép tối đa 10 thông điệp. Batch lớn hơn trả HTTP 400 với lỗi JSON-RPC `-32600`."
        }
      },
      {
        "title": {
          "en": "Respect body and file limits",
          "vi": "Tuân thủ giới hạn body và tệp"
        },
        "body": {
          "en": "Ordinary REST JSON bodies are limited to 256 KiB; MCP bodies to 28 MiB including base64 overhead. Images are limited to 20 MiB and videos to 1 GiB; MCP base64 accepts images only, while videos use checked local paths and rights confirmation. Body inactivity times out after 30 seconds; the overall request-arrival deadline is 10 minutes. Keep files outside app-private/library folders for MCP path uploads and never share Google passwords, cookies or private profile paths.",
          "vi": "Body JSON REST thông thường tối đa 256 KiB; body MCP tối đa 28 MiB gồm cả phần tăng do base64. Ảnh tối đa 20 MiB, video 1 GiB; MCP base64 chỉ nhận ảnh, còn video dùng đường dẫn cục bộ được kiểm tra và xác nhận quyền. Body ngừng truyền quá 30 giây sẽ hết hạn; thời hạn tổng để nhận yêu cầu là 10 phút. Đặt tệp ngoài thư mục riêng/Thư viện khi tải qua đường dẫn MCP và không chia sẻ mật khẩu Google, cookie hay đường dẫn hồ sơ riêng."
        }
      },
      {
        "title": {
          "en": "Avoid accidental paid retries",
          "vi": "Tránh thử lại gây tốn credit"
        },
        "body": {
          "en": "Idempotency is per key across generation and follow-up operations: give each distinct intent a new identifier and retry the same intent with unchanged content and identifier. Cancellation does not undo Flow charges, and `uncertain:true` means inspect the existing job, not submit a new one. When Flow accepted a job and all results were saved, retry uses **Generate again…** and asks **Generate this job again?** before a new generation that may cost credits again; accepted jobs not fully saved only resume/download at 0 credit.",
          "vi": "Mã chống trùng thuộc từng khoá, dùng chung cho tạo và thao tác tiếp: cấp mã mới cho mỗi ý định riêng, giữ nguyên nội dung và mã khi thử lại cùng ý định. Huỷ không hoàn credit Flow và `uncertain:true` nghĩa là kiểm tra việc cũ, không gửi việc mới. Khi Flow đã nhận việc và lưu đủ kết quả, thử lại dùng **Tạo lại…**, hỏi **Tạo lại việc này?** trước khi tạo lượt mới có thể tốn credit lần nữa; việc đã nhận nhưng chưa lưu đủ chỉ tiếp tục/tải lại với 0 credit."
        },
        "shot": "queue-confirm"
      },
      {
        "title": {
          "en": "Read the recent API log",
          "vi": "Đọc nhật ký API gần đây"
        },
        "body": {
          "en": "Return to **Settings** → **API & agent**, find **Recent calls** and use **Reload log** if needed; it also refreshes every 5 seconds while visible. Rows show time, key, REST/MCP, method/path template, status and elapsed milliseconds—not bodies, prompts, secrets or raw file paths. MCP records only known method/tool names; unknown names appear as `(other)`; tool calls returning `isError` receive the stored ` · lỗi` mark (shown as ` · error` in English) and appear as errors even when HTTP returns 200, so inspect `isError` and the returned problem. Retention is 7 days or 5,000 rows, pruned when a row is inserted; the log list includes only the last 7 days; the controller fetches up to 200 latest rows and the UI displays up to 100.",
          "vi": "Trở lại **Cài đặt** → **API & agent**, tìm **Nhật ký gọi gần đây**, dùng **Tải lại nhật ký** nếu cần; khi đang hiển thị, nhật ký cũng cập nhật mỗi 5 giây. Dòng ghi thời gian, khoá, REST/MCP, mẫu phương thức/đường dẫn, trạng thái và mili giây xử lý—không ghi body, câu lệnh, bí mật hay đường dẫn tệp thô. MCP chỉ ghi tên phương thức/công cụ đã biết; tên lạ hiện `(khác)`; lời gọi trả `isError` được gắn dấu ` · lỗi` và hiển thị là lỗi dù HTTP trả 200, nên đọc `isError` và lỗi trả về. Lưu tối đa 7 ngày hoặc 5.000 dòng, dọn khi thêm dòng; danh sách chỉ gồm dòng trong 7 ngày gần nhất; controller lấy tối đa 200 dòng mới nhất và giao diện hiện tối đa 100."
        },
        "shot": "settings-api"
      },
      {
        "title": {
          "en": "Revoke compromised credentials",
          "vi": "Thu hồi khoá bị lộ"
        },
        "body": {
          "en": "Choose **Revoke** for a compromised key and confirm, then remove it from client config and clipboard history where applicable. The next request is rejected, but an already authorized request may finish and queued jobs remain. Inspect or cancel those jobs separately in the app; a new key does not inherit old job ownership.",
          "vi": "Chọn **Thu hồi** cho khoá bị lộ rồi xác nhận, sau đó xoá khỏi cấu hình client và lịch sử clipboard nếu có. Yêu cầu tiếp theo bị từ chối, nhưng yêu cầu đã xác thực có thể hoàn tất và việc chờ vẫn còn. Kiểm tra hoặc huỷ các việc đó riêng trong app; khoá mới không kế thừa quyền sở hữu việc cũ."
        }
      }
    ],
    "success": {
      "en": "You can explain reserved credit, pace your client, and identify failed calls without exposing request content.",
      "vi": "Bạn hiểu credit đã giữ, điều tiết được client và nhận ra lời gọi lỗi mà không lộ nội dung yêu cầu."
    },
    "troubleshoot": [
      {
        "q": {
          "en": "Why is the cap reached before settled spending reaches it?",
          "vi": "Vì sao chạm trần khi tiền đã tính còn thấp?"
        },
        "a": {
          "en": "Queued and running unsubmitted work reserves estimates or live prices, even if queued on an earlier day. Inspect existing jobs before submitting more.",
          "vi": "Việc chờ và đang chạy chưa gửi giữ ước tính hoặc giá trực tiếp, kể cả chờ từ hôm trước. Xem việc hiện có trước khi gửi thêm."
        }
      },
      {
        "q": {
          "en": "Does revocation cancel queued jobs?",
          "vi": "Thu hồi có huỷ việc chờ không?"
        },
        "a": {
          "en": "No. It blocks subsequent requests; cancel existing work separately in the app. Charges already incurred are not undone.",
          "vi": "Không. Nó chặn yêu cầu tiếp theo; hãy huỷ việc hiện có riêng trong app. Credit đã tính không được hoàn lại."
        }
      },
      {
        "q": {
          "en": "Why is an old log row still visible?",
          "vi": "Vì sao vẫn thấy dòng nhật ký cũ?"
        },
        "a": {
          "en": "Retention cleanup runs on insertion, not a background timer. Refreshing alone does not insert a row or guarantee immediate expiry.",
          "vi": "Dọn dữ liệu chạy khi thêm dòng, không theo bộ hẹn giờ nền. Tải lại không tự thêm dòng hay bảo đảm xoá ngay khi hết hạn."
        }
      },
      {
        "q": {
          "en": "Does HTTP 200 always mean an MCP tool worked?",
          "vi": "HTTP 200 có luôn nghĩa là công cụ MCP thành công?"
        },
        "a": {
          "en": "No. Check JSON-RPC error and tool isError/structuredContent. The API log marks failed tool calls as errors.",
          "vi": "Không. Kiểm tra error JSON-RPC và isError/structuredContent của công cụ. Nhật ký API đánh dấu lời gọi công cụ thất bại là lỗi."
        }
      }
    ],
    "related": [
      "api-keys",
      "mcp-setup",
      "rest-api"
    ],
    "appScreen": "settings:api",
    "updated": "2026-11-05"
  }
];
