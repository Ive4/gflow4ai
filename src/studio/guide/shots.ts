import type { L } from "./types";

/**
 * Screenshots the guide may show under a step. Articles reference these ids only; the capture tool
 * (docs/website/tools/capture-guide-shots.py) takes every id in English and Vietnamese from the shared Studio UI
 * with sample data, blurs proxies/IPs/emails/keys/paths, and the website maps them to images (src/site/guideShots.ts).
 */
export interface ShotSpec {
  id: string;
  /** What must be on screen when the picture is taken. */
  state: L;
  /** Caption and alt text. */
  alt: L;
}

const s = (id: string, state: [string, string], alt: [string, string]): ShotSpec => ({ id, state: { en: state[0], vi: state[1] }, alt: { en: alt[0], vi: alt[1] } });

export const SHOT_CATALOG: readonly ShotSpec[] = [
  // Start
  s("download-page", ["The website download page with the installer card. (Captured from the site, not the Studio UI.)", "Trang tải trên website với thẻ bộ cài. (Chụp từ website, không phải giao diện Studio.)"], ["The download page: installer and portable ZIP with version, size and SHA-256", "Trang tải: bộ cài và ZIP portable kèm phiên bản, dung lượng và SHA-256"]),
  s("studio-home", ["Studio with sample turns and the prompt box.", "Studio có các lượt mẫu và ô câu lệnh."], ["Studio, the main screen: past turns above, the prompt box below", "Studio, màn chính: các lượt đã tạo ở trên, ô câu lệnh ở dưới"]),
  // Profiles
  s("profiles-empty", ["Profiles screen with no profiles.", "Màn Hồ sơ chưa có hồ sơ."], ["The empty Profiles screen with its two buttons", "Màn Hồ sơ trống với hai nút thêm"]),
  s("profiles-list", ["Profiles screen with several profile cards.", "Màn Hồ sơ có nhiều thẻ hồ sơ."], ["Profile cards with session, Chrome and proxy status", "Thẻ hồ sơ với trạng thái phiên, Chrome và proxy"]),
  s("profile-add", ["Add a Google profile dialog with a name and a proxy typed.", "Hộp Thêm hồ sơ Google đã gõ tên và proxy."], ["Adding a profile: name, avatar and proxy", "Thêm hồ sơ: tên, hình đại diện và proxy"]),
  s("profile-proxy-check", ["Add profile dialog after Check proxy shows the country and latency.", "Hộp thêm hồ sơ sau khi Kiểm proxy, hiện nước và độ trễ."], ["The proxy check result inside the profile form", "Kết quả kiểm proxy ngay trong biểu mẫu hồ sơ"]),
  s("profile-network", ["Profile form scrolled to Time & language in Chrome.", "Biểu mẫu hồ sơ cuộn tới Giờ & ngôn ngữ trong Chrome."], ["Time zone and language choices of a profile", "Lựa chọn múi giờ và ngôn ngữ của hồ sơ"]),
  s("profile-menu", ["A profile card with its More actions menu open.", "Thẻ hồ sơ đang mở menu Thêm thao tác."], ["The More actions menu of a profile card", "Menu Thêm thao tác của thẻ hồ sơ"]),
  s("profile-identity", ["Check identity result for a running profile.", "Kết quả Kiểm danh tính của hồ sơ đang chạy."], ["What websites see from a profile's Chrome", "Những gì trang web thấy từ Chrome của hồ sơ"]),
  s("bulk-menu", ["Profiles screen with the Bulk menu open.", "Màn Hồ sơ đang mở menu Hàng loạt."], ["The Bulk menu on the Profiles screen", "Menu Hàng loạt trên màn Hồ sơ"]),
  s("bulk-add", ["Add many profiles dialog with a pasted proxy list and the preview.", "Hộp Thêm nhiều hồ sơ đã dán danh sách proxy và bản xem trước."], ["Creating many profiles from a proxy list", "Tạo nhiều hồ sơ từ danh sách proxy"]),
  s("viewer", ["Live viewer of a running profile with its tabs and details.", "Khung xem trực tiếp của hồ sơ đang chạy, có tab và thông tin."], ["Watching and controlling one profile's Chrome", "Xem và điều khiển Chrome của một hồ sơ"]),
  s("viewer-plain", ["Viewer of a profile signing in with Plain Chrome.", "Khung xem của hồ sơ đang đăng nhập bằng Chrome thường."], ["A profile signing in with Plain Chrome", "Hồ sơ đang đăng nhập bằng Chrome thường"]),
  // Studio
  s("composer-image", ["Studio prompt box in Image mode with a prompt typed.", "Ô câu lệnh Studio ở chế độ Ảnh, đã gõ câu lệnh."], ["Writing an image prompt", "Viết câu lệnh tạo ảnh"]),
  s("composer-video", ["Studio prompt box in Video mode with a prompt typed.", "Ô câu lệnh Studio ở chế độ Video, đã gõ câu lệnh."], ["Writing a video prompt, with its credit estimate", "Viết câu lệnh tạo video, kèm credit ước tính"]),
  s("composer-settings", ["Model & settings panel open for a video.", "Bảng Model và thiết lập đang mở cho video."], ["Choosing the model, way, quality, length, ratio and outputs", "Chọn model, cách tạo, chất lượng, thời lượng, tỉ lệ và số bản"]),
  s("composer-frames", ["Video · Frames with a start frame attached.", "Video · Khung hình đã gắn khung đầu."], ["Making a video from a start frame", "Tạo video từ khung đầu"]),
  s("composer-character", ["The @ character picker open in the prompt box.", "Danh sách @ nhân vật đang mở trong ô câu lệnh."], ["Adding a character with @", "Gắn nhân vật bằng @"]),
  s("composer-profiles", ["The profile picker of the prompt box open.", "Danh sách chọn hồ sơ của ô câu lệnh đang mở."], ["Choosing which profiles may take the job", "Chọn hồ sơ được nhận việc"]),
  s("turn-done", ["A finished turn with its outputs and actions.", "Một lượt đã xong với kết quả và nút thao tác."], ["A finished turn: outputs, chips and actions", "Lượt đã xong: kết quả, chip và thao tác"]),
  s("output-menu", ["A finished video's action menu open (Extend, Edit, Upscale…).", "Menu thao tác của video đã xong (Kéo dài, Sửa, Nâng…)."], ["Follow-up actions on a finished video", "Thao tác tiếp theo trên video đã xong"]),
  s("extend-composer", ["Prompt box carrying a video to extend.", "Ô câu lệnh đang mang video cần kéo dài."], ["Extending a finished video", "Kéo dài một video đã xong"]),
  // Characters
  s("characters-list", ["Characters & voices with sample characters.", "Nhân vật & giọng có nhân vật mẫu."], ["Characters kept on this PC", "Nhân vật lưu trên máy"]),
  s("character-new", ["New character drawer with name, description and portrait.", "Ngăn Nhân vật mới có tên, mô tả và chân dung."], ["Creating a character", "Tạo nhân vật"]),
  s("character-voices", ["Character drawer on Preset voices with the voice list.", "Ngăn nhân vật ở Giọng có sẵn với danh sách giọng."], ["Picking a preset voice", "Chọn giọng có sẵn"]),
  s("character-status", ["Character drawer scrolled to Status by profile.", "Ngăn nhân vật cuộn tới Tình trạng trên từng hồ sơ."], ["Where each character is ready", "Nhân vật đã sẵn sàng ở hồ sơ nào"]),
  s("character-sync", ["Sync to profiles dialog for a character.", "Hộp Đồng bộ lên hồ sơ của một nhân vật."], ["Syncing a character to profiles ahead of time", "Đồng bộ nhân vật lên hồ sơ trước"]),
  // Queue
  s("queue-list", ["Queue with running, waiting, failed and finished jobs.", "Hàng chờ có việc đang chạy, chờ, lỗi và xong."], ["The Queue: every job, its stage and its profile", "Hàng chờ: từng việc, giai đoạn và hồ sơ"]),
  s("queue-problems", ["Queue filtered to Failed / cancelled.", "Hàng chờ lọc Lỗi / huỷ."], ["Failed and cancelled jobs with their reasons", "Việc lỗi và đã huỷ kèm lý do"]),
  s("queue-confirm", ["Generate this job again? confirmation for an uncertain job.", "Hộp xác nhận Tạo lại việc này? của việc không chắc đã gửi."], ["Confirming a paid re-generation", "Xác nhận tạo lại có thể tốn credit"]),
  // Library
  s("library-grid", ["Library grid of images and videos.", "Lưới Thư viện gồm ảnh và video."], ["The Library", "Thư viện"]),
  s("library-lightbox", ["One Library item open with its details and actions.", "Một mục Thư viện đang mở với thông tin và thao tác."], ["One result open in the Library", "Một kết quả đang mở trong Thư viện"]),
  // Browsers
  s("browsers-wall", ["Browsers wall with live profile screens.", "Màn hình với hình trực tiếp của các hồ sơ."], ["Every running profile live at once", "Mọi hồ sơ đang chạy cùng lúc"]),
  // Settings
  s("settings-general", ["Settings › General with the language switch.", "Cài đặt › Chung có chọn ngôn ngữ."], ["Settings › General", "Cài đặt › Chung"]),
  s("settings-chrome", ["Settings › Chrome.", "Cài đặt › Chrome."], ["Settings › Chrome: sign-in mode and window", "Cài đặt › Chrome: cách đăng nhập và cửa sổ"]),
  s("settings-auto", ["Settings › Automation.", "Cài đặt › Tạo tự động."], ["Settings › Automation: caps, concurrency and waiting", "Cài đặt › Tạo tự động: trần, số việc cùng lúc và cách chờ"]),
  s("settings-api", ["Settings › API & agent with the server on and keys.", "Cài đặt › API & agent, máy chủ đang bật và có khoá."], ["Settings › API & agent", "Cài đặt › API & agent"]),
  s("settings-api-key", ["New API key dialog.", "Hộp tạo khoá API mới."], ["Creating an API key with its limits", "Tạo khoá API kèm giới hạn"]),
  s("settings-api-agents", ["API & agent scrolled to the MCP and agent setup section.", "API & agent cuộn tới phần MCP và cấu hình agent."], ["Ready-to-copy MCP setup for AI agents", "Cấu hình MCP sẵn để sao chép cho AI agent"]),
  s("settings-api-remote", ["API & agent › Remote access with the Cloudflare quick link running (sample).", "API & agent › Truy cập từ xa với Đường tạm Cloudflare đang chạy (mẫu)."], ["Remote access running: public and MCP addresses, ready-to-copy connections", "Truy cập từ xa đang chạy: địa chỉ công khai, địa chỉ MCP và kết nối sẵn để chép"]),
  s("settings-api-remote-named", ["Remote access with Your own domain selected and its form.", "Truy cập từ xa đã chọn Tên miền riêng, hiện biểu mẫu."], ["Your own domain: hostname, tunnel token and the Cloudflare steps", "Tên miền riêng: tên miền, token đường hầm và các bước trong Cloudflare"]),
  s("settings-api-apps", ["API & agent scrolled to API keys and Connected apps (sample), remote access on.", "API & agent cuộn tới Khoá API và Ứng dụng đã kết nối (mẫu), truy cập từ xa đang bật."], ["Keys with Remote use and apps connected by OAuth", "Khoá bật Dùng từ xa và ứng dụng kết nối bằng OAuth"]),
  s("settings-about", ["Settings › About.", "Cài đặt › Giới thiệu."], ["Settings › About", "Cài đặt › Giới thiệu"]),
];

export const SHOT_IDS: readonly string[] = SHOT_CATALOG.map((x) => x.id);
export const shotSpec = (id: string) => SHOT_CATALOG.find((x) => x.id === id);
