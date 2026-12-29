import type { Pattern } from "./types";

/** Settings and API domain messages. */
export const EXACT: Record<string, string> = {
  "đọc": "read",
  "tạo": "generate",
  "nhân vật": "characters",
  "Xem trạng thái, model, việc và tải kết quả của chính khoá": "View status, models, jobs, and download results owned by this key",
  "Tải ảnh/video tham chiếu, tạo việc (tốn credit), huỷ việc": "Upload image/video references, generate jobs (uses credits), cancel jobs",
  "Tạo và sửa nhân vật dùng chung trong app": "Create and edit shared characters in the app",
  "Đường dẫn không hợp lệ": "Invalid path",
  "Không nhận đường dẫn mạng hay thiết bị (\\\\…) — chép tệp về ổ đĩa của máy": "Network and device paths (\\\\…) are not supported — copy the file to a local drive",
  "file_path phải là đường dẫn tuyệt đối trên ổ đĩa của máy (vd C:\\Users\\…\\anh.png)": "file_path must be an absolute path on a local drive (e.g. C:\\Users\\…\\image.png)",
  "Không nhận luồng dữ liệu phụ (dấu : sau ổ đĩa)": "Alternate data streams are not supported (: after the drive letter)",
  "file_path phải là đường dẫn tuyệt đối": "file_path must be an absolute path",
  "Cổng phải là số nguyên": "Port must be an integer",
  "Không nhận yêu cầu từ trang web": "Requests from websites are not allowed",
  "API chỉ dành cho ứng dụng trên máy này; yêu cầu có header Origin bị từ chối.": "The API is only for apps on this computer; requests with an Origin header are rejected.",
  "Sai địa chỉ máy chủ": "Incorrect server address",
  "Đặt tên để biết khoá dùng cho đâu": "Name this key so you know what it is for",
  "Đã có khoá cùng tên": "A key with this name already exists",
  "Chọn ít nhất một quyền": "Select at least one permission",
  "Quyền không hợp lệ": "Invalid permission",
  "(khác)": "(other)",
  "credit": "credits",
  "hồ sơ": "profiles",
  "việc": "jobs",
  "mục": "items",
  "không giới hạn": "unlimited",
  "chưa có": "not yet",
  "vừa xong": "just now"
};
export const PATTERNS: Pattern[] = [
  [/^Cổng từ (\d+) đến (\d+)$/, (min, max) => `Port must be between ${min} and ${max}`],
  [/^Tên tối đa (\d+) ký tự$/, (max) => `Name must be at most ${max} characters`],
  [/^Trần từ 0 đến (.+) credit\/ngày$/, (max) => `Cap must be between 0 and ${max} credits/day`],
  [/^Gọi qua http:\/\/127\.0\.0\.1:(\d+) hoặc http:\/\/localhost:(\d+)\.$/, (a,b) => `Use http://127.0.0.1:${a} or http://localhost:${b}.`],
  [/^(\d+) giây trước$/, (n) => `${n} seconds ago`],
  [/^(\d+) phút trước$/, (n) => `${n} minutes ago`],
  [/^(\d+) giờ trước$/, (n) => `${n} hours ago`],
  [/^(\d+) ngày trước$/, (n) => `${n} days ago`],
];
