import { translateVi } from "./index";
import type { Pattern } from "./types";

/**
 * Text produced by composer, Flow job, character, light-wait and scheduling rules (src/studio/domain). UI copy itself
 * uses t(vi, en) and is not repeated here.
 */
export const EXACT: Record<string, string> = {
  // composer.ts — profile readiness for jobs
  "Chưa đăng nhập Google": "Not signed in to Google",
  "Đang đăng nhập (Chrome thường)": "Signing in (Plain Chrome)",
  "Chrome đang mở": "Chrome is open",
  "Sẵn sàng — app tự mở Chrome": "Ready — the app opens Chrome itself",
  "Chưa rõ phiên — app sẽ kiểm khi chạy": "Session unknown — the app checks when the job runs",
  // composer.ts — follow-up prompts and send blockers
  "Nhập điều xảy ra tiếp theo": "Describe what happens next",
  "Mô tả cách sửa video": "Describe how to change the video",
  "Flow kéo dài bằng Omni 1.2 Flash, thêm 4 giây": "Flow extends with Omni 1.2 Flash, adding 4 seconds",
  "Flow sửa video bằng Omni 1.2 Flash": "Flow edits the video with Omni 1.2 Flash",
  "Flow sửa video bằng Omni 1.2 Flash; đọc lại giá trước khi tạo": "Flow edits the video with Omni 1.2 Flash; the price is read again before generating",
  "Chưa có hồ sơ — thêm hồ sơ và đăng nhập Google trước": "No profiles yet — add a profile and sign in to Google first",
  "Chưa có hồ sơ nào đăng nhập Google": "No profile is signed in to Google yet",
  "Chọn ít nhất 1 hồ sơ": "Choose at least 1 profile",
  "Nhập câu lệnh": "Enter a prompt",
  "Thêm khung đầu": "Add a start frame",
  "Khung hình không dùng nhân vật — bỏ khung hình hoặc bỏ @nhân vật": "Frames can't use characters — remove the frames or the @character",
  "Tick “Tôi có quyền dùng video này” để gửi": "Tick “I have the right to use this video” to send",
  // composer.ts — output actions
  "Kéo dài": "Extend",
  "Sửa video": "Edit video",
  "Dùng làm khung đầu": "Use as start frame",
  "Dùng làm thành phần": "Use as ingredient",
  "Hiện trong thư mục": "Show in folder",
  "Mở trong Flow": "Open in Flow",
  // composer.ts — turn status and chips
  "Đang chờ": "Waiting",
  "Đã hoàn thành": "Completed",
  "Lỗi": "Error",
  "Đã huỷ": "Cancelled",
  "Ảnh": "Image",
  "Video · Từ chữ": "Video · From text",
  "Video · Khung hình": "Video · Frames",
  "Video · Thành phần": "Video · Ingredients",
  "Đồng bộ nhân vật": "Character sync",
  "8 giây": "8 s",
  // composer.ts — suggestion prompts
  "Cận cảnh ly cà phê trứng bốc khói trên bàn gỗ, nắng sớm Hà Nội, máy quay lia chậm":
    "Close-up of a steaming egg coffee on a wooden table, early Hanoi sunlight, slow camera pan",
  "Áp phích phong cách màu nước: thuyền giấy trôi trên phố mưa Hội An, đèn lồng vàng":
    "Watercolor-style poster: paper boats drifting down a rainy Hội An street, yellow lanterns",
  "Bà cụ bán phở bưng tô phở nóng, cười nói “Phở nóng đây, ăn cho ngon nha!”":
    "An elderly phở seller carries a hot bowl and says with a smile, “Hot phở here, enjoy!”",
  // flow.ts — model blurbs
  "Nhanh, đẹp, miễn phí": "Fast, good-looking, free",
  "Chi tiết nhất, miễn phí": "Most detailed, free",
  "Nhẹ nhất, miễn phí": "Lightest, free",
  "Rẻ, chọn 360p/720p và 4–10 giây": "Cheap, choose 360p/720p and 4–10 seconds",
  "8 giây 720p, kéo dài được": "8 s at 720p, can be extended",
  "8 giây 720p, đẹp hơn": "8 s at 720p, better quality",
  "8 giây 720p, đẹp nhất, đắt": "8 s at 720p, best quality, expensive",
  "03/11/2026, gói Pro": "03/11/2026, Pro plan",
  // flow.ts — job kinds
  "Ảnh từ chữ": "Image from text",
  "Video từ chữ": "Video from text",
  "Video từ ảnh": "Video from image",
  "Video từ thành phần": "Video from ingredients",
  "Bản nâng chất lượng": "Upscaled copy",
  "Kéo dài video": "Extend video",
  // flow.ts — validation
  "Veo 3.1 Quality không dùng Thành phần": "Veo 3.1 Quality can't use Ingredients",
  "Chọn loại cần tạo": "Choose what to create",
  "Nhân vật không hợp lệ": "Invalid character",
  "Chọn model hợp với loại cần tạo": "Choose a model that fits what you're creating",
  "Tỉ lệ này không có cho loại đã chọn": "This aspect ratio isn't available for the chosen type",
  "Số đầu ra từ 1 đến 4": "Outputs must be from 1 to 4",
  "Độ phân giải không hợp lệ": "Invalid resolution",
  "Thời lượng không hợp lệ": "Invalid duration",
  "Cần khung đầu": "A start frame is needed",
  "Ảnh khung cuối không hợp lệ": "Invalid end-frame image",
  "Flow chỉ có bản 1080p cho video Veo": "Flow only offers 1080p for Veo videos",
  "Flow chỉ có bản 720p cho video Omni 360p": "Flow only offers 720p for Omni 360p videos",
  "Chọn bản 1080p hoặc 720p": "Choose 1080p or 720p",
  "Mỗi lần tăng một video": "Upscale one video at a time",
  "Thiếu video gốc trong Flow": "The original video is missing in Flow",
  "Chọn video cần sửa": "Choose the video to edit",
  "Ảnh tham chiếu không hợp lệ": "Invalid reference image",
  "Ảnh thành phần không hợp lệ": "Invalid ingredient image",
  "Video tối đa 1 GB": "Videos can be at most 1 GB",
  "Không đọc được độ dài video": "Couldn't read the video's length",
  "Kéo dài, sửa và nâng chất lượng được tạo từ video trong thư viện": "Extend, edit and upscale are started from a video in the Library",
  "Đồng bộ nhân vật được tạo từ màn Nhân vật": "Character sync is started from the Characters screen",
  "Nhập ít nhất 1 câu lệnh": "Enter at least 1 prompt",
  "Chọn nhân vật": "Choose characters",
  // flow.ts — profile pauses and price gates
  "Flow hỏi xác nhận quyền dùng ảnh trên hồ sơ này — anh mở Chrome của hồ sơ, tự bấm “Tôi đồng ý” nếu anh có quyền, rồi bấm Cho chạy tiếp":
    "Flow is asking to confirm image rights on this profile — open the profile's Chrome, click “I agree” yourself if you have the rights, then click Resume",
  "Google đã đăng xuất — đăng nhập lại rồi bấm Cho chạy tiếp": "Google signed this profile out — sign in again, then click Resume",
  "Google báo hoạt động bất thường — mở Flow kiểm tra rồi bấm Cho chạy tiếp": "Google reported unusual activity — check in Flow, then click Resume",
  "Lỗi 3 lần trong 15 phút — em tạm dừng hồ sơ, anh xem Chrome rồi bấm Cho chạy tiếp":
    "3 errors in 15 minutes — the profile is paused; check its Chrome, then click Resume",
  "Không đọc được giá Flow báo trước khi tạo — em chưa bấm để không tốn credit ngoài ý muốn":
    "Couldn't read Flow's price before creating — nothing was clicked, so no credits were spent unexpectedly",
  // flow.ts — stages
  "Mở Flow": "Opening Flow",
  "Mở dự án": "Opening project",
  "Chọn thiết lập": "Choosing settings",
  "Chuẩn bị tài nguyên": "Preparing assets",
  "Gắn ảnh": "Attaching images",
  "Gõ câu lệnh": "Typing the prompt",
  "Kiểm giá": "Checking the price",
  "Gửi lệnh tạo": "Sending to Flow",
  "Flow đang tạo": "Flow is generating",
  "Tải về máy": "Downloading",
  // flow.ts — follow-up availability
  "Video chưa tạo xong": "The video isn't finished yet",
  "Thiếu mã video trong Flow — không mở lại được": "The video's Flow ID is missing — it can't be reopened",
  "Chỉ video mới có bản nâng chất lượng": "Only videos have upscaled copies",
  "Video Omni 720p đã là chất lượng cao nhất Flow có": "An Omni 720p video is already Flow's highest quality",
  "Flow không có bản nâng cho video này": "Flow has no upscale for this video",
  "Không tạo được bản nâng chất lượng": "Couldn't create an upscaled copy",
  "Flow chỉ kéo dài được video Veo đã tạo xong": "Flow can only extend finished Veo videos",
  "Không kéo dài được video này": "This video can't be extended",
  "Chỉ sửa được video Flow đã tạo xong": "Only finished Flow videos can be edited",
  "Không sửa được video này": "This video can't be edited",
  // character.ts — voices
  "Nữ": "Female",
  "Nam": "Male",
  "Trung tính": "Neutral",
  "Flow tự chọn": "Flow chooses",
  "Nhập tên nhân vật": "Enter the character's name",
  "Chọn ảnh chân dung": "Choose a portrait image",
  "Ảnh chân dung không hợp lệ": "Invalid portrait image",
  "Ảnh toàn thân không hợp lệ": "Invalid full-body image",
  "Chọn một giọng có sẵn": "Choose a preset voice",
  "Chọn giọng gốc": "Choose a base voice",
  "Nhập câu thoại mẫu": "Enter a sample line",
  "Chọn giọng": "Choose a voice",
  "Chưa dựng": "Not created",
  "Sẵn sàng": "Ready",
  "Cần cập nhật": "Needs update",
  "Dựng lỗi": "Creation failed",
  // lightwait.ts — wait modes and fallbacks
  "Chrome đầy đủ": "Full Chrome",
  "Chrome nghỉ nhẹ": "Light Chrome",
  "Đã tắt Chrome": "Chrome closed",
  "Flow đã làm xong đoạn mới — em mở lại Flow chỉ để ghép và tải cả cảnh (không tạo lại)":
    "Flow finished the new clip — Flow is reopened only to join and download the whole scene (nothing is recreated)",
  "Flow không nhận phiên đọc nhẹ — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)":
    "Flow refused the light status read — Flow is reopened to keep following this job (nothing is recreated)",
  "Phản hồi của Flow khác dự kiến — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)":
    "Flow answered unexpectedly — Flow is reopened to keep following this job (nothing is recreated)",
  "Mạng chập chờn khi đọc trạng thái — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)":
    "The network was unstable while reading the status — Flow is reopened to keep following this job (nothing is recreated)",
  "Flow tạo lâu — em mở lại Flow để theo dõi tiếp việc này (không tạo lại)": "Flow is taking long — Flow is reopened to keep following this job (nothing is recreated)",
  "Chưa thấy Flow báo trạng thái — em giữ Flow mở cho việc này": "Flow hasn't reported a status yet — Flow stays open for this job",
  "Phép đọc thử chưa đạt — em giữ Flow mở cho việc này": "The test read didn't pass — Flow stays open for this job",
  "Không tải được bằng đường nhẹ — em mở lại Flow để tải việc này (không tạo lại)": "The light download failed — Flow is reopened to download this job (nothing is recreated)",
  "Anh mở Chrome của hồ sơ — em theo dõi việc này trong Flow": "You opened the profile's Chrome — this job is followed in Flow",
  "Đã tắt chế độ chờ nhẹ — em theo dõi tiếp việc này trong Flow (không tạo lại)": "Light wait was turned off — this job keeps being followed in Flow (nothing is recreated)",
  // schedule.ts
  "Hồ sơ gốc đã bị xoá": "The original profile was deleted",
  "Hồ sơ của việc này đã bị xoá": "This job's profile was deleted",
  "Không còn hồ sơ nào trong nhóm đã chọn": "No profiles are left in the chosen group",
  "Chờ hồ sơ rảnh": "Waiting for a free profile",
  // QueueScreen / TurnCard origins and day labels
  "Từ Studio": "From Studio",
  "Nhiều câu lệnh": "Several prompts",
  "Hôm nay": "Today",
  "Hôm qua": "Yesterday",
};

const LIGHT_KIND: Record<string, string> = {
  "video từ câu lệnh": "video from a prompt",
  "khung đầu/cuối": "start/end frames",
  "thành phần": "ingredients",
  "sửa video Flow đã làm": "editing a video Flow made",
  "kéo dài video": "extending a video",
};
const outputs = (n: string) => `${n} output${n === "1" ? "" : "s"}`;

export const PATTERNS: Pattern[] = [
  [/^Hồ sơ (.+) chưa đăng nhập Google$/, (n) => `Profile ${n} isn't signed in to Google`],
  [/^Tối đa (\d+) câu lệnh mỗi lần$/, (n) => `At most ${n} prompts at a time`],
  [/^Ảnh nhận tối đa (\d+) tham chiếu \(ảnh \+ nhân vật\)$/, (n) => `Images take at most ${n} references (images + characters)`],
  [/^Một lần thêm tối đa (\d+) việc \(đang là (\d+)\)$/, (n, c) => `At most ${n} jobs at once (currently ${c})`],
  [/^Mỗi việc ~(\d+) credit, cao hơn trần (\d+) — app sẽ dừng trước khi bấm tạo$/, (p, c) => `Each job is ~${p} credits, above the ${c} cap — the app will stop before creating`],
  [/^Bản (\S+) · 0 credit$/, (r) => `${r} copy · 0 credits`],
  [/^Bản (\S+)$/, (r) => `${r} copy`],
  [/^(\d+)\/(\d+) xong · (\d+) đang chạy$/, (d, n, r) => `${d}/${n} done · ${r} running`],
  [/^(\d+)\/(\d+) xong · (\d+) đang chờ$/, (d, n, q) => `${d}/${n} done · ${q} waiting`],
  [/^(\d+) việc lỗi$/, (n) => `${n} job${n === "1" ? "" : "s"} failed`],
  [/^(\d+)\/(\d+) xong((?: · \d+ lỗi)?)((?: · \d+ huỷ)?)$/, (d, n, f, c) => `${d}/${n} done${f.replace(/ · (\d+) lỗi/, " · $1 failed")}${c.replace(/ · (\d+) huỷ/, " · $1 cancelled")}`],
  [/^(\d+) giây$/, (n) => `${n} s`],
  [/^Tối đa (\d+) thành phần$/, (n) => `At most ${n} ingredients`],
  [/^Veo nhận tối đa (\d+) phần \(nhân vật tính (\d+)\)$/, (n, c) => `Veo takes at most ${n} parts (a character counts as ${c})`],
  [/^Chọn 1–(\d+) nhân vật để đồng bộ$/, (n) => `Choose 1–${n} characters to sync`],
  [/^Câu lệnh tối đa (\d+) ký tự$/, (n) => `Prompts can be at most ${n} characters`],
  [/^Tối đa (\d+) tham chiếu$/, (n) => `At most ${n} references`],
  [/^Flow chỉ nhận video (\S+) \(tệp này là \.(.*)\)$/, (exts, ext) => `Flow only accepts ${exts} videos (this file is .${ext})`],
  [/^Video tối đa (\d+) giây$/, (n) => `Videos can be at most ${n} seconds`],
  [/^Flow chỉ dùng (\d+) giây đầu$/, (n) => `Flow only uses the first ${n} seconds`],
  [/^(.+) cần (\d+) credit, vượt trần (\d+)$/, (l, p, c) => `${l} needs ${p} credits, above the ${c} cap`],
  [/^Flow báo (\d+) credit, vượt trần (\d+) credit mỗi việc \(đổi trong Cài đặt\)$/, (p, c) => `Flow quoted ${p} credits, above the ${c}-credit cap per job (change it in Settings)`],
  [/^Flow báo (\d+) \(ước tính (\d+)\)$/, (c, e) => `Flow charged ${c} (estimate ${e})`],
  [/^Flow trừ (\d+), đã ghi (\d+)$/, (d, c) => `Flow deducted ${d}, recorded ${c}`],
  [/^Flow chỉ tạo được (\d+)\/(\d+) bản — bản còn lại Flow không tạo được \(thường được Flow hoàn credit\)$/, (m, n) => `Flow made only ${m} of ${n} outputs — Flow couldn't make the rest (it usually refunds those credits)`],
  [/^Hồ sơ đã dùng (\d+)\/(\d+) credit hôm nay — việc này cần (\d+)$/, (s, c, p) => `The profile used ${s}/${c} credits today — this job needs ${p}`],
  [/^Đây đã là bản (\S+)$/, (r) => `This is already the ${r} copy`],
  [/^Tên tối đa (\d+) ký tự$/, (n) => `Names can be at most ${n} characters`],
  [/^Đã có nhân vật “(.+)”$/, (n) => `A character named “${n}” already exists`],
  [/^Tính cách tối đa (\d+) ký tự$/, (n) => `Personality can be at most ${n} characters`],
  [/^Mô tả giọng tối đa (\d+) ký tự$/, (n) => `Voice descriptions can be at most ${n} characters`],
  [/^Câu thoại mẫu tối đa (\d+) ký tự$/, (n) => `Sample lines can be at most ${n} characters`],
  [/^Giọng (.+)$/, (n) => `${n} voice`],
  [/^(.+) · tuỳ chỉnh$/, (b) => `${b} · custom`],
  [/^Hiện áp dụng cho (.+)\. Việc khác vẫn giữ Flow mở cho chắc\.$/, (segs) =>
    `Currently applies to ${segs
      .split("; ")
      .map((s) => {
        const kind = Object.keys(LIGHT_KIND).find((k) => s.startsWith(k + " "));
        const rest = kind ? s.slice(kind.length + 1) : s;
        return `${kind ? LIGHT_KIND[kind] : ""} ${rest.replace(/\(1 bản\)/g, "(1 output)").replace(/\(1–(\d+) bản\)/g, "(1–$1 outputs)")}`.trim();
      })
      .join("; ")}. Other jobs keep Flow open to be safe.`],
  [/^Thử lại lúc (.+)$/, (c) => `Retrying at ${c}`],
  [/^Khoá API “(.+)” đã dùng (\d+)\/(\d+) credit hôm nay — việc này cần (\d+)$/, (n, s, c, p) => `API key “${n}” used ${s}/${c} credits today — this job needs ${p}`],
  [/^Đã đủ (\d+) hồ sơ chạy cùng lúc$/, (n) => `Already ${n} jobs running at once`],
  [/^Chờ hồ sơ (.+) \(video gốc ở đó\)$/, (n) => `Waiting for profile ${n} (the original video is there)`],
  [/^Chờ hồ sơ (.+)$/, (n) => `Waiting for profile ${n}`],
  [/^Hồ sơ (.+) đã dùng (\d+)\/(\d+) credit hôm nay — việc này cần (\d+)$/, (n, s, c, p) => `Profile ${n} used ${s}/${c} credits today — this job needs ${p}`],
  [/^Hồ sơ (.+) còn (\d+) credit, việc này cần (\d+)$/, (n, c, p) => `Profile ${n} has ${c} credits left, this job needs ${p}`],
  [/^Không hồ sơ nào đủ credit \(cần (\d+)\)$/, (p) => `No profile has enough credits (needs ${p})`],
  [/^Mọi hồ sơ đã chạm trần (\d+) credit\/ngày — việc này cần (\d+)$/, (c, p) => `Every profile reached the ${c} credits/day cap — this job needs ${p}`],
  [/^Không hồ sơ nào đủ credit hoặc còn trần ngày \(cần (\d+)\)$/, (p) => `No profile has enough credits or daily cap left (needs ${p})`],
  [/^Chưa có hồ sơ nào sẵn sàng \((.+?): (.+)\)$/, (n, why) => `No profile is ready yet (${n}: ${translateVi(why)})`],
  [/^Hồ sơ (.+?): (.+)$/, (n, why) => `Profile ${n}: ${translateVi(why)}`],
  [/^Từ (API|MCP)(?: · (.+))?$/, (via, who) => `From ${via}${who ? ` · ${who}` : ""}`],
  [/^(.+) · (\d{2}:\d{2})$/, (day, time) => `${day === "Hôm nay" ? "Today" : day === "Hôm qua" ? "Yesterday" : day} · ${time}`],
  [/^(\d+) bản$/, (n) => outputs(n)],
];

