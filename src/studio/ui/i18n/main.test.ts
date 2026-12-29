import { describe, it, expect } from "vitest";
import { translateVi } from "./index";

describe("desktop main-process messages", () => {
  const cases: [string, string][] = [
    ["Không được phép", "Not allowed"],
    ["Kênh không tồn tại", "Channel not found"],
    ["Yêu cầu không hợp lệ", "Invalid request"],
    ["Chrome chưa sẵn sàng", "Chrome is not ready"],
    ["Chrome chưa chạy", "Chrome is not running"],
    ["Tab mới", "New tab"],
    ["Đã huỷ", "Cancelled"],
    ["Hết thời gian chờ", "Timed out"],
    ["Tệp tải về không phải video", "Downloaded file is not a video"],
    ["Kết nối bị ngắt giữa chừng", "Connection interrupted"],
    ["Proxy trả mã lỗi 407", "Proxy returned error code 407"],
    ["Máy chủ trả mã 503", "Server returned code 503"],
    ["Flow báo lỗi (RAI)", "Flow error (RAI)"],
    ["Tải thiếu (12/99 byte)", "Incomplete download (12/99 bytes)"],
    ["Dựng nhân vật Alice", "Building character Alice"],
    ["Ảnh a.png lớn hơn 20 MB", "Image a.png exceeds 20 MB"],
    ["a.gif không phải ảnh JPG/PNG/WebP", "a.gif is not a JPG/PNG/WebP image"],
    ["Không đọc được ảnh a.png", "Could not read image a.png"],
    ["Không đọc được a.mov", "Could not read a.mov"],
    ["Chrome đã thoát bất ngờ (mã 9)", "Chrome exited unexpectedly (code 9)"],
    ["Chrome không trả lời Page.enable kịp", "Chrome did not respond to Page.enable in time"],
    ["Flow đang tăng lên 1080p", "Flow is upscaling to 1080p"],
    ["Chọn bản 720p trong Flow", "Selecting the 720p version in Flow"],
    ["Thử lại sau 5 giây.", "Try again in 5 seconds."],
    ["Cổng 8080 đang bận — chọn cổng khác hoặc tắt ứng dụng đang dùng cổng này", "Port 8080 is busy — choose another port or close the app using it"],
    ["Máy chủ mẫu giọng trả mã 404", "Voice sample server returned code 404"],
    ["Dữ liệu được tạo bởi bản Flow Studio mới hơn (schema 10)", "Data was created by a newer Flow Studio version (schema 10)"],
    ["Nghỉ sau lỗi tới 12:34", "Cooling down after an error until 12:34"],
    ["Flow không có mục 1080p cho video này", "Flow has no 1080p option for this video"],
    ["Không thấy logo rõ trong video — giữ nguyên bản gốc", "No clear logo found in the video — original kept"],
    ["Bản đã xoá logo dài 3.50 giây, khác bản gốc 4.03 giây — giữ nguyên bản gốc", "The cleaned video is 3.50 s long, unlike the original's 4.03 s — original kept"],
    ["An unknown external error", "An unknown external error"],
  ];
  it.each(cases)("translates %s", (vi, en) => expect(translateVi(vi)).toBe(en));
});

describe("credit amounts", () => {
  it("regroup Vietnamese thousands and pluralise in English", () => {
    expect(translateVi("3.188 credit")).toBe("3,188 credits");
    expect(translateVi("≈ 12 credit")).toBe("≈ 12 credits");
    expect(translateVi("1 credit")).toBe("1 credit");
    expect(translateVi("0 credit")).toBe("0 credits");
  });
});

