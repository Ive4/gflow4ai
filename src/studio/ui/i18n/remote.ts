import type { Pattern } from "./types";

/** Remote access (docs/build-2.3): domain labels, validation and tunnel messages from the main process. */
export const EXACT: Record<string, string> = {
  // states / modes
  "Đang tắt": "Off",
  "Chờ bật máy chủ API": "Waiting for the API server",
  "Đang tải chương trình kết nối": "Downloading the connector",
  "Đang mở đường kết nối": "Opening the connection",
  "Đang kiểm tra địa chỉ công khai": "Checking the public address",
  "Đang chạy · truy cập được từ xa": "Running · reachable remotely",
  "Đang thử lại": "Retrying",
  "Chưa chạy được": "Could not start",
  "Tắt": "Off",
  "Đường tạm Cloudflare": "Cloudflare quick link",
  "Tên miền riêng": "Your own domain",
  "Chỉ ứng dụng trên máy này gọi được API.": "Only apps on this computer can call the API.",
  "Không cần tài khoản. Địa chỉ ngẫu nhiên *.trycloudflare.com, đổi mỗi lần bật — hợp để thử nhanh.": "No account needed. A random *.trycloudflare.com address that changes every time you turn it on — good for a quick try.",
  "Địa chỉ cố định trên tên miền của anh qua Cloudflare Tunnel (miễn phí, cần tài khoản Cloudflare). Hợp để dùng lâu dài.": "A fixed address on your own domain through Cloudflare Tunnel (free, needs a Cloudflare account). Best for everyday use.",
  // tunnel messages
  "Máy này chưa hỗ trợ đường kết nối Cloudflare": "This computer does not support the Cloudflare connection",
  "Không tải được chương trình kết nối (cloudflared) — kiểm tra mạng rồi bấm Thử lại": "Could not download the connector (cloudflared) — check the network, then click Try again",
  "Tệp chương trình kết nối không khớp mã kiểm tra — đã xoá, không chạy. Bấm Thử lại để tải lại": "The connector file did not match its checksum — deleted, not run. Click Try again to download it again",
  "Không nối được tới Cloudflare — mạng có thể chặn kết nối ra ngoài (cổng 7844)": "Could not reach Cloudflare — the network may block outgoing connections (port 7844)",
  "Cloudflare tạm từ chối tạo đường tạm (giới hạn) — thử lại sau ít phút hoặc dùng tên miền riêng": "Cloudflare is temporarily refusing quick links (rate limit) — try again in a few minutes or use your own domain",
  "Token đường hầm không đúng hoặc đã bị xoá trong Cloudflare — dán lại token": "The tunnel token is wrong or was deleted in Cloudflare — paste the token again",
  "Đường hầm đã chạy nhưng địa chỉ công khai chưa trả lời đúng app — kiểm tra Public Hostname trỏ về http://127.0.0.1:<cổng nhận>": "The tunnel is running but the public address does not answer as this app — check that the Public Hostname points to http://127.0.0.1:<receiving port>",
  "Đường kết nối dừng 5 lần liên tiếp — bấm Thử lại": "The connection stopped 5 times in a row — click Try again",
  "Chưa nhập đủ tên miền và token cho tên miền riêng": "Enter both the domain and the token for your own domain",
  "Mất kết nối tới Cloudflare, đang nối lại": "Lost the connection to Cloudflare, reconnecting",
  "Cổng nhận từ xa đang bận — chọn cổng khác": "The remote receiving port is busy — choose another port",
  "Bật máy chủ API trước, đường kết nối từ xa sẽ tự chạy": "Turn on the API server first; the remote connection then starts by itself",
  "Máy này chưa bật mã hoá của Windows nên không lưu được token": "Windows encryption is not available on this computer, so the token cannot be stored",
  // validation
  "Nhập tên miền công khai (vd flow.example.com)": "Enter the public domain (e.g. flow.example.com)",
  "Chỉ nhập tên miền, không kèm cổng hay đường dẫn": "Enter only the domain, without a port or path",
  "Tên miền quá dài": "The domain is too long",
  "Cần tên miền, không phải địa chỉ IP": "A domain is needed, not an IP address",
  "Tên miền không hợp lệ": "Invalid domain",
  "Địa chỉ trycloudflare.com là đường tạm — chọn chế độ Đường tạm": "trycloudflare.com addresses are quick links — choose Cloudflare quick link instead",
  "Dán token đường hầm từ Cloudflare": "Paste the tunnel token from Cloudflare",
  "Token không đúng dạng của Cloudflare": "This is not a Cloudflare tunnel token",
  "Cổng nhận từ xa phải khác cổng API": "The remote receiving port must differ from the API port",
  "Cổng API phải khác cổng nhận từ xa": "The API port must differ from the remote receiving port",
  "Chế độ không hợp lệ": "Invalid mode",
  "Không tìm thấy ứng dụng đã kết nối": "Connected app not found",
  "Khoá đã thu hồi": "The key is revoked",
  "Ứng dụng agent": "Agent app",
  // OAuth scope wording on the consent page (shown in Settings too)
  "Xem trạng thái, model, việc và tải kết quả của chính kết nối": "View status, models, jobs and download this connection's results",
};

export const PATTERNS: Pattern[] = [
  [/^Cổng nhận từ xa đang bận — chọn cổng khác \((\d+)\)$/, (p) => `The remote receiving port is busy — choose another port (${p})`],
  [/^Đường kết nối dừng 5 lần liên tiếp — bấm Thử lại \((.+)\)$/, (why) => `The connection stopped 5 times in a row — click Try again (${EXACT[why] ?? why})`],
];
