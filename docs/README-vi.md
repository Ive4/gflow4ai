<div align="center">

<img src="assets/banner.vi.jpg" alt="GFlow4AI — GFlow dành cho AI Agents. Studio sáng tạo trên Windows để agent của bạn điều khiển." width="100%" />

# GFlow4AI

### GFlow dành cho AI Agents.

GFlow4AI là app Windows miễn phí, mã nguồn mở, biến chính các tài khoản Google Flow của bạn thành một studio sáng tạo — ô câu lệnh, hàng chờ bền và thư viện trên máy — và để Claude, ChatGPT, Cursor hay bất kỳ agent MCP hoặc REST nào tạo ảnh và video bằng nó.

[**Website**](https://gflow4ai.andrewbabo.com/vi) ·
[**Tính năng**](https://gflow4ai.andrewbabo.com/vi/features) ·
[**Tải về**](https://gflow4ai.andrewbabo.com/vi/download) ·
[**Hướng dẫn**](https://gflow4ai.andrewbabo.com/vi/docs) ·
[**Cho agent**](https://gflow4ai.andrewbabo.com/vi/agents) ·
[Nhật ký thay đổi](../CHANGELOG.md) ·
[English](../README.md)

![giấy phép MIT](https://img.shields.io/badge/license-MIT-0C8054?style=flat-square)
![phiên bản 0.5.15 · thử nghiệm công khai](https://img.shields.io/badge/version-0.5.15%20%C2%B7%20public%20beta-E0704F?style=flat-square)
![Windows 10 / 11 x64](https://img.shields.io/badge/Windows-10%20%2F%2011%20x64-1A50D7?style=flat-square)
[![CI](https://github.com/andrew-babo/gflow4ai/actions/workflows/ci.yml/badge.svg)](https://github.com/andrew-babo/gflow4ai/actions/workflows/ci.yml)
![MCP 14 công cụ](https://img.shields.io/badge/MCP-14%20tools-0C8054?style=flat-square)
![hơn 700 ca kiểm thử](https://img.shields.io/badge/tests-700%2B-0C8054?style=flat-square)

</div>

> GFlow4AI đang ở giai đoạn thử nghiệm công khai. **Độc lập với Google:** đây không phải sản phẩm chính thức của Google, không được Google tài trợ hay bảo chứng, và không cấp quyền dùng Flow hay credit. Google Flow, Veo và Gemini là sản phẩm của Google. App điều khiển *chính tài khoản Google bạn đã đăng nhập*; tuân thủ điều khoản của Google là trách nhiệm của bạn, và Google có thể hạn chế tài khoản dùng tự động hoá.

**0.5.15 (29/12/2026):** bộ cài và bản ZIP portable kèm SHA-256 ở [trang tải](https://gflow4ai.andrewbabo.com/vi/download).

## Một yêu cầu, từ đầu đến cuối

<img src="assets/demo-create.vi.gif" alt="Bốn ảnh chụp thật của GFlow4AI: viết câu lệnh video, hàng chờ, lượt đã xong kèm thao tác tiếp theo, thư viện trên máy" width="100%" />

Bạn mô tả cảnh — hoặc agent của bạn mô tả. Yêu cầu thành một việc trong hàng chờ, tắt mở app vẫn còn; hồ sơ nào rảnh thì nhận, GFlow4AI tạo trên Google Flow bằng Chrome thật của hồ sơ đó, rồi tải ảnh hoặc video đã xong về thư viện trên ổ đĩa của bạn.

## Bắt đầu nhanh

1. **Cài đặt.** Windows 10 / 11 x64 đã có Google Chrome: chạy bộ cài ở [trang tải](https://gflow4ai.andrewbabo.com/vi/download). Bản này chưa ký số: bấm **More info → Run anyway** và đối chiếu mã SHA-256 trên trang. [Từng bước](https://gflow4ai.andrewbabo.com/vi/docs/install).
2. **Thêm hồ sơ.** Mở **Hồ sơ → Thêm hồ sơ**, đặt tên và proxy nếu cần. Một hồ sơ = một tài khoản Google = một Chrome riêng. [Thêm hồ sơ](https://gflow4ai.andrewbabo.com/vi/docs/add-profile).
3. **Đăng nhập Google.** Bấm **Đăng nhập Google**, đăng nhập trong cửa sổ Chrome thường vừa mở, rồi bấm **Xong**. App kiểm phiên và tắt Chrome. [Đăng nhập](https://gflow4ai.andrewbabo.com/vi/docs/sign-in-google).
4. **Tạo thử.** Ở **Studio**, gõ câu lệnh, chọn Ảnh hoặc Video và model, rồi gửi. [Tạo video](https://gflow4ai.andrewbabo.com/vi/docs/create-video).
5. **Kết nối agent (tuỳ chọn).** Mở **Cài đặt → API & agent**, bật máy chủ và tạo khoá (`fsk_…`, chỉ hiện một lần). Trỏ agent MCP vào địa chỉ dưới đây, hoặc dùng REST. [Cấu hình cho từng agent](https://gflow4ai.andrewbabo.com/vi/agents).

```json
{
  "mcpServers": {
    "gflow4ai": {
      "type": "http",
      "url": "http://127.0.0.1:47831/mcp",
      "headers": { "Authorization": "Bearer fsk_…" }
    }
  }
}
```

```text
# rồi nói bằng lời thường với agent đã kết nối
Kiểm tra trạng thái GFlow4AI, sau đó tạo video 3 giây 360p cảnh thuyền giấy trôi trên phố mưa. Chờ xong rồi cho tôi biết tệp nằm ở đâu.
```

## Mọi thứ khớp với nhau thế nào

<img src="assets/how-it-fits.vi.jpg" alt="Bạn nói với agent bằng lời thường; agent gọi GFlow4AI trên máy bạn qua MCP hoặc REST; GFlow4AI làm việc qua chính các tài khoản Flow của bạn; tệp lưu trên máy bạn" width="100%" />

```text
  Bạn ──▶ agent của bạn (Claude · ChatGPT · Cursor · Codex · n8n · một đoạn script)
                 │   MCP · REST                 nói bằng lời thường
                 ▼
        ┌────────────────────────────┐   hồ sơ, hàng chờ, nhân vật, thư viện,
        │  GFlow4AI trên máy Windows │   khoá và nhật ký nằm trên ổ đĩa của bạn
        └────────────────────────────┘
           │            │            │      một hồ sơ = một tài khoản Google,
        Hồ sơ A      Hồ sơ B      Hồ sơ C   Chrome thật riêng và proxy riêng
           └────────────┴────────────┘
                 ▼
            Google Flow  (nơi tạo ảnh và video, bằng credit của chính tài khoản đó)
```

Không có tài khoản GFlow4AI, không có máy chủ của chúng tôi đứng giữa, không thu thập dữ liệu sử dụng — lần gọi duy nhất về website là để kiểm tra có bản mới hay chưa. App lưu dữ liệu ở `%APPDATA%\Flow Studio` (thư mục và `FlowStudio.exe` giữ tên cũ để không làm hỏng hồ sơ đang có). Google, nhà cung cấp proxy nếu bạn dùng, và công ty đứng sau agent của bạn vẫn xử lý những gì bạn gửi cho họ.

## Bạn làm được gì

| | |
| --- | --- |
| **Ảnh và video** | Ảnh từ chữ, video từ chữ, video từ khung đầu hoặc khung cuối, video từ ảnh thành phần, với các model Flow mà tài khoản của bạn có. Đã thử tháng 12/2026 với Nano Banana 2 Lite / 2.1 / 3, Omni 1.2 Flash (3–15 giây, 360p hoặc 720p) và Veo 3.1 Lite. |
| **Làm tiếp trên kết quả** | Kéo dài video thêm 4 giây, sửa bằng câu lệnh, tạo bản độ phân giải cao hơn, hoặc sửa một video từ máy của bạn. |
| **Hàng chờ, không phải xoay xở** | Tạo hàng loạt câu lệnh, xoay vòng các hồ sơ, tạm dừng, huỷ, thử lại. Việc Flow đã nhận thì không bao giờ gửi lần hai — sau sự cố, app chỉ đọc trạng thái và tải về. |
| **Tài khoản riêng, một không gian** | Mỗi hồ sơ là một Chrome thật với thư mục dữ liệu riêng và proxy tuỳ chọn (HTTP, HTTPS hoặc SOCKS5). Proxy lỗi thì Chrome không mở, nên IP thật không bị lộ. |
| **Xem mọi trình duyệt** | Một bức tường màn hình trực tiếp của mọi hồ sơ đang chạy; mở một màn để bấm, gõ, cuộn ngay trong app. |
| **Nhân vật và giọng** | Giữ ảnh chân dung và lựa chọn giọng trên máy; app dựng lại nhân vật trong Flow của từng hồ sơ khi cần lần đầu. |
| **Chặn tiêu quá credit** | Ước tính trước khi gửi, đọc lại giá của chính Flow ngay trước khi bấm, và trần cho mỗi việc, mỗi ngày. Vượt trần thì việc dừng, 0 credit. |
| **Xoá logo** | Tuỳ chọn xoá logo Gemini nhìn thấy được khỏi tệp đã tải, xử lý ngay trên máy; bản gốc luôn được giữ. |
| **Tiếng Việt và tiếng Anh** | Giao diện đầy đủ và hướng dẫn dùng được khi không có mạng, cả hai ngôn ngữ. Flow được nhận diện bằng biểu tượng và bố cục, không dựa vào chữ, nên tài khoản dùng ngôn ngữ khác vẫn chạy. |

[Tất cả tính năng →](https://gflow4ai.andrewbabo.com/vi/features)

## Flow làm việc. Chrome nghỉ.

<img src="assets/chrome-rests.jpg" alt="Mascot mặt trăng ngủ trên chiếc laptop đã gập, mascot ngôi sao mang cuộn phim và tấm ảnh vào thư mục" width="100%" />

Đăng nhập hai mươi tài khoản không có nghĩa là mở hai mươi trình duyệt.

- **Sau khi đăng nhập**, bấm Xong là app kiểm phiên và để Chrome tắt.
- **Sau khi làm việc**, Chrome của hồ sơ tự tắt 15 giây sau việc cuối và sau 10 phút để không; cả hai chỉnh được trong Cài đặt. Có việc mới thì tự mở lại.
- **Trong lúc Flow dựng video**, bạn chọn *Giữ Flow mở* (mặc định), *Chrome nghỉ nhẹ* hoặc *Tắt Chrome*: khi Flow đã nhận một việc video được hỗ trợ, app tắt Chrome của hồ sơ đó, hỏi trạng thái qua đúng proxy của hồ sơ rồi tải kết quả về. [Những việc được hỗ trợ](https://gflow4ai.andrewbabo.com/vi/docs/chrome-off-waiting).

## Agent của bạn làm được gì

<img src="assets/demo-agent.vi.gif" alt="Ba ảnh chụp thật của Cài đặt → API & agent: bật API và tạo khoá, cấu hình cho từng agent, truy cập từ xa" width="100%" />

API tắt cho tới khi bạn bật, chỉ nghe trên `127.0.0.1`, và mỗi agent có khoá riêng. Một khoá chỉ thấy việc, tệp và ảnh tham chiếu do chính nó tạo, có thể đặt trần credit mỗi ngày, và giới hạn 60 lượt gọi mỗi phút. Trang web gọi từ trình duyệt luôn bị từ chối.

Hai đường vào: [MCP](https://gflow4ai.andrewbabo.com/vi/docs/mcp-setup) tại `/mcp` với 14 công cụ, và [REST](https://gflow4ai.andrewbabo.com/vi/docs/rest-api) dưới `/v1` kèm tệp OpenAPI 3.1 tại `/v1/openapi.json`.

Quyền xếp chồng lên nhau: `read` (xem và tải) → `generate` (tải ảnh tham chiếu, tạo và huỷ) → `characters` (tạo và sửa nhân vật dùng chung).

| Để làm việc này | MCP | REST |
| --- | --- | --- |
| Xem hồ sơ, hàng chờ, credit | `flow_status` | `GET /v1/status` |
| Xem model và giá đã đo | `flow_models` | `GET /v1/models` |
| Tải ảnh hoặc video tham chiếu lên | `flow_upload_reference` | `POST /v1/references` |
| Tạo ảnh hoặc video | `flow_generate` | `POST /v1/jobs` |
| Chờ kết quả | `flow_wait_job` | `GET /v1/jobs/{id}/wait` |
| Kéo dài, sửa, nâng độ phân giải video | `flow_extend_video` · `flow_edit_video` · `flow_upscale` | `POST /v1/outputs/{id}/extend` · `edit` · `upscale` |
| Tải kết quả | — (kết quả việc đã kèm tệp) | `GET /v1/outputs/{id}/content` |
| Dùng nhân vật có giọng | `flow_list_characters` · `flow_create_character` · `flow_list_voices` | `GET /v1/characters` · `GET /v1/voices` |
| Huỷ | `flow_cancel_job` | `POST /v1/jobs/{id}/cancel` |

Mọi lệnh tạo đều kèm `request_id` (MCP) hoặc `Idempotency-Key` (REST): gửi lại cùng khoá sẽ nhận lại đúng việc cũ, không tốn credit lần nữa.

Hướng dẫn cho [Claude Code](https://gflow4ai.andrewbabo.com/vi/agents/claude-code), [Cursor](https://gflow4ai.andrewbabo.com/vi/agents/cursor), [Codex](https://gflow4ai.andrewbabo.com/vi/agents/codex), [GitHub Copilot](https://gflow4ai.andrewbabo.com/vi/agents/vscode-copilot), [n8n](https://gflow4ai.andrewbabo.com/vi/agents/n8n), [Gemini CLI](https://gflow4ai.andrewbabo.com/vi/agents/gemini-cli) và [nhiều agent khác](https://gflow4ai.andrewbabo.com/vi/agents). Cho máy đọc: [llms.txt](https://gflow4ai.andrewbabo.com/llms.txt) và bộ hướng dẫn agent tải được ngay trong tab Cài đặt đó.

## Truy cập từ xa cho agent trên đám mây

Claude.ai, ChatGPT và các agent chạy trên đám mây không với tới `127.0.0.1`. Từ bản 0.5.12, **Cài đặt → API & agent → Truy cập từ xa** đưa đúng API đó ra ngoài qua một đường hầm Cloudflare do app tự bật và tự tắt — không mở cổng nào trên máy bạn.

| Chế độ | Bạn có gì |
| --- | --- |
| **Tắt** (mặc định) | Chỉ chương trình trên máy này kết nối được. |
| **Đường tạm Cloudflare** | Một địa chỉ tạm `https://….trycloudflare.com`, không cần tài khoản Cloudflare; đổi mỗi lần bật. |
| **Tên miền riêng** | Địa chỉ cố định qua token Cloudflare Tunnel của bạn. |

- Khoá chỉ dùng được từ xa khi bạn bật **Dùng từ xa** cho khoá đó.
- Agent trên đám mây kết nối bằng **OAuth**: dán địa chỉ `…/mcp` vào agent, rồi ở trang cho phép dán một khoá có Dùng từ xa. **Ứng dụng đã kết nối** liệt kê từng ứng dụng và ngắt ngay được.
- Lệnh từ xa không đọc được đường dẫn tệp trên máy bạn; kết quả trả về bằng link tải có chữ ký, hạn 1 giờ, và nhật ký đánh dấu lượt từ xa kèm IP đã che.
- Chỉ hoạt động khi máy và app đang bật.

[Truy cập từ xa](https://gflow4ai.andrewbabo.com/vi/docs/remote-access) · [Tên miền riêng](https://gflow4ai.andrewbabo.com/vi/docs/remote-domain) · [Bảo mật](https://gflow4ai.andrewbabo.com/vi/docs/remote-security)

## Ảnh chụp màn hình

Giao diện thật của app với dữ liệu mẫu có ghi nhãn; địa chỉ proxy, IP, email, khoá và đường dẫn đã được làm mờ.

<table>
  <tr>
    <td width="50%"><img src="assets/shots/studio-home.vi.webp" alt="Studio — các lượt đã tạo ở trên, ô câu lệnh ở dưới." width="100%" /></td>
    <td width="50%"><img src="assets/shots/composer-settings.vi.webp" alt="Model và thiết lập — model, chất lượng, thời lượng, tỉ lệ, số bản." width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Studio</b> — các lượt đã tạo ở trên, ô câu lệnh ở dưới.</td>
    <td align="center"><b>Model và thiết lập</b> — model, chất lượng, thời lượng, tỉ lệ, số bản.</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/queue-list.vi.webp" alt="Hàng chờ — từng việc, giai đoạn và hồ sơ." width="100%" /></td>
    <td width="50%"><img src="assets/shots/library-grid.vi.webp" alt="Thư viện — mọi thứ bạn đã tạo, trên ổ đĩa của bạn." width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Hàng chờ</b> — từng việc, giai đoạn và hồ sơ.</td>
    <td align="center"><b>Thư viện</b> — mọi thứ bạn đã tạo, trên ổ đĩa của bạn.</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/profiles-list.vi.webp" alt="Hồ sơ — trạng thái phiên, Chrome và proxy của từng tài khoản." width="100%" /></td>
    <td width="50%"><img src="assets/shots/browsers-wall.vi.webp" alt="Màn hình — mọi hồ sơ đang chạy cùng lúc." width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Hồ sơ</b> — trạng thái phiên, Chrome và proxy của từng tài khoản.</td>
    <td align="center"><b>Màn hình</b> — mọi hồ sơ đang chạy cùng lúc.</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/viewer.vi.webp" alt="Khung xem trực tiếp — xem và điều khiển Chrome của một hồ sơ." width="100%" /></td>
    <td width="50%"><img src="assets/shots/characters-list.vi.webp" alt="Nhân vật — chân dung và giọng lưu trên máy." width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Khung xem trực tiếp</b> — xem và điều khiển Chrome của một hồ sơ.</td>
    <td align="center"><b>Nhân vật</b> — chân dung và giọng lưu trên máy.</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/shots/output-menu.vi.webp" alt="Làm tiếp — kéo dài, sửa hoặc nâng độ phân giải video đã xong." width="100%" /></td>
    <td width="50%"><img src="assets/shots/settings-api-remote.vi.webp" alt="Truy cập từ xa — đường tạm hoặc tên miền riêng." width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Làm tiếp</b> — kéo dài, sửa hoặc nâng độ phân giải video đã xong.</td>
    <td align="center"><b>Truy cập từ xa</b> — đường tạm hoặc tên miền riêng.</td>
  </tr>
</table>

## Những gì đã đo

| | Đo gì | Điều kiện |
| --- | --- | --- |
| **43 / 43** | bước tự kiểm trên Windows đạt | Đúng gói phát hành 0.5.15 trên máy Windows Server 2019, 168 giây, gồm 3 video kiểm xoá logo (29/12/2026). Tự chạy: `FlowStudio.exe --self-test=C:\report`. |
| **913 → 64 MiB** | bộ nhớ của app + Chrome trong lúc video đang dựng | Chế độ chờ *Tắt Chrome*, đo trên một VPS Windows. |
| **16 giây** | tới khi Chrome tắt sau việc cuối | Tài khoản Flow thật, bản 0.5.14, cài đặt mặc định 15 giây (29/12/2026). |
| **~9 giây** | để mở một đường tạm Cloudflare | Internet thật; sau đó OAuth, gọi công cụ MCP và tải bằng link có chữ ký đều chạy qua đường này. |

Giá credit ghi nhận trên một tài khoản thử ngày 29/12/2026 — Flow đặt giá và có thể đổi, vì vậy app luôn đọc lại giá trước mỗi lần gửi: ảnh 0 credit; Omni 1.2 Flash 1 credit mỗi giây ở 360p và 3 ở 720p; Veo 3.1 Lite (8 giây, 720p) 10; kéo dài thêm 4 giây tốn 4 credit với nguồn 360p và 12 với nguồn 720p hoặc Veo.

## Giới hạn, riêng tư và an toàn

- Việc tạo dùng credit và giới hạn của tài khoản Flow của bạn. GFlow4AI không đổi giới hạn nào và không phải cách lách chính sách của Google.
- App chỉ làm việc khi máy bật và app đang mở. Lên lịch là việc của agent.
- App điều khiển phiên Flow *của bạn* qua trang web Flow nên có thể hỏng khi Google đổi trang đó. (Tháng 12/2026 đã xảy ra; bản 0.5.13 đã theo kịp.)
- Nhân vật được dựng lại theo từng tài khoản; không bảo đảm khuôn mặt hay giọng giống hệt nhau giữa các tài khoản.
- Mật khẩu proxy được mã hoá bằng cơ chế của Windows (DPAPI); nếu không dùng được, app từ chối lưu. Không giả vân tay trình duyệt, không vá Chromium — đó là Chrome bạn đã cài.
- Xoá logo chỉ xoá dấu nhìn thấy được. Dấu nhận diện AI ẩn của Google vẫn còn, và bạn vẫn chịu trách nhiệm về cách ghi nhãn và sử dụng nội dung tạo ra.

[Quyền riêng tư](https://gflow4ai.andrewbabo.com/vi/legal/privacy) · [Lưu ý](https://gflow4ai.andrewbabo.com/vi/legal/disclaimer) · [An toàn và dữ liệu](https://gflow4ai.andrewbabo.com/vi/docs/safety-and-data)

## Lộ trình

Là dự định, không phải lời hứa; không có ngày.

- Bộ cài Windows có chữ ký số.
- Giới hạn số Chrome đang mở theo bộ nhớ trống của máy.
- Cho phép agent trên đám mây bằng một lần bấm trong app Windows thay vì dán khoá.

## Tự dựng từ mã nguồn

```bash
# app Windows
cd desktop            # Node.js 22+ và bun
bun install           # ELECTRON_SKIP_BINARY_DOWNLOAD=1 nếu chỉ chạy kiểm thử
bun run typecheck
bun run test
bun run package:win   # thư mục Windows + ZIP (cần công cụ zip)

# website và giao diện Studio dùng chung (dữ liệu mẫu ở /studio)
cd ..
bun install
bun run test
bun run dev
```

| Thư mục | Là gì |
| --- | --- |
| `desktop/` | App Electron: phiên Chrome, bộ chuyển tiếp proxy theo hồ sơ, hàng chờ, bộ điều khiển Flow, kho dữ liệu trên máy, máy chủ REST/MCP, đường hầm. Gói và bộ kiểm thử riêng — xem [`desktop/README.md`](../desktop/README.md). |
| `src/studio/` | Mọi màn hình của app, viết một lần bằng React, dùng cho cả app desktop và bản mẫu web `/studio`; luật thuần ở `src/studio/domain/`, hướng dẫn sử dụng ở `src/studio/guide/`. |
| `src/site/`, `src/routes/` | Website (TanStack Start), tiếng Anh và tiếng Việt. |

Mỗi lần đẩy mã, GitHub Actions chạy kiểm thử, kiểm kiểu và dựng thử; mỗi ngày còn kiểm thư viện phụ thuộc, quét khoá bí mật, kiểm nhanh website đang chạy, và tự mở một issue nếu có gì lỗi.

## Cộng đồng

Báo lỗi và góp ý: [mở issue](https://github.com/andrew-babo/gflow4ai/issues/new/choose) bằng tiếng Việt hoặc tiếng Anh. Muốn đóng góp: [CONTRIBUTING.md](../CONTRIBUTING.md) · [Quy tắc ứng xử](../CODE_OF_CONDUCT.md). Báo lỗi bảo mật, riêng tư: [SECURITY.md](../SECURITY.md).

Cùng tác giả: [Muse4AI](https://github.com/andrew-babo/muse4ai).

## Giấy phép

[MIT](../LICENSE) © 2026 Andrew Babo. Ghi công bên thứ ba: [NOTICE.md](../NOTICE.md). “Google”, “Google Flow”, “Veo”, “Gemini” và “Chrome” là nhãn hiệu của Google LLC; tên và logo các agent thuộc về chủ sở hữu của chúng, không hàm ý bảo chứng. Mascot và ảnh bìa là hình minh hoạ do AI tạo; ảnh chụp màn hình là giao diện thật của app với dữ liệu mẫu — [nguồn](assets/README.md).
