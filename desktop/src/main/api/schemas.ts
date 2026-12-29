/**
 * Request schemas of the local API — one definition validates REST bodies and MCP tool arguments and is turned
 * into the JSON Schema of tools/list and openapi.json, so the three cannot drift (zod v4 → JSON Schema).
 */
import { z } from "zod/v4";
import { FLOW_MODELS, PROMPT_MAX } from "../../../../src/studio/domain/flow";
import { CHAR_NAME_MAX, PERSONALITY_MAX, VOICE_DESC_MAX, VOICE_SAMPLE_MAX, VOICES } from "../../../../src/studio/domain/character";
import { API_LIST_MAX, API_WAIT_MAX_SEC, IDEMPOTENCY_RE } from "../../../../src/studio/domain/apiRules";

z.config(z.locales.vi());

const MODEL_IDS = FLOW_MODELS.map((m) => m.id) as [string, ...string[]];
export const Ref = z.string().regex(/^[0-9a-f]{32}$/, "ref là 32 ký tự hex từ flow_upload_reference / POST /v1/references").describe("ref của ảnh/video đã tải lên");
const CharacterId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).describe("id nhân vật (flow_list_characters)");
const Uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
export const RequestId = z.string().regex(IDEMPOTENCY_RE, "1–200 ký tự ASCII nhìn thấy được").describe("Khoá chống tạo trùng: gửi lại cùng giá trị khi thử lại, không tạo việc mới");

export const JobBody = z
  .strictObject({
    mode: z.enum(["image", "video_text", "video_frames", "video_ingredients", "video_edit"]).describe("image · video_text · video_frames (khung đầu/cuối) · video_ingredients (thành phần) · video_edit (sửa video tải lên)"),
    model: z.enum(MODEL_IDS).describe("Model Flow (flow_models)"),
    prompt: z.string().trim().min(1).max(PROMPT_MAX).describe("Câu lệnh"),
    aspect: z.enum(["16:9", "9:16", "4:3", "1:1", "3:4"]).default("16:9").describe("Tỉ lệ; video chỉ 16:9 hoặc 9:16"),
    count: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1).describe("Số đầu ra 1–4 (giá nhân theo số đầu ra)"),
    resolution: z.enum(["360p", "720p"]).optional().describe("Omni 1.1/1.2 Flash"),
    durationSec: z.number().int().min(3).max(15).optional().describe("Omni 1.2: 3–15 giây (>10 cần gói trả phí); Omni 1.1: 4/6/8/10 giây"),
    startImage: Ref.optional().describe("video_frames: ref ảnh khung đầu (bắt buộc)"),
    endImage: Ref.optional().describe("video_frames: ref ảnh khung cuối"),
    references: z.array(Ref).max(6).optional().describe("Ảnh tham chiếu (image) hoặc thành phần (video_ingredients)"),
    characters: z.array(CharacterId).max(6).optional().describe("Nhân vật dùng làm tham chiếu/thành phần"),
    editVideo: Ref.optional().describe("video_edit: ref video đã tải lên (đã xác nhận quyền)"),
  })
  .describe("Một việc tạo trên Flow");
export type JobBody = z.output<typeof JobBody>;

export const PromptBody = z.strictObject({ prompt: z.string().trim().min(1).max(PROMPT_MAX).describe("Câu lệnh cho đoạn kéo dài / cách sửa") });
export const EmptyBody = z.strictObject({});

const Voice = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("auto") }),
  z.strictObject({ kind: z.literal("preset"), preset: z.enum(VOICES.map((v) => v.id) as [string, ...string[]]).describe("Tên giọng (flow_list_voices)") }),
  z.strictObject({
    kind: z.literal("custom"),
    base: z.enum(VOICES.map((v) => v.id) as [string, ...string[]]).describe("Giọng gốc"),
    description: z.string().max(VOICE_DESC_MAX).describe("Mô tả giọng"),
    sample: z.string().max(VOICE_SAMPLE_MAX).describe("Câu mẫu"),
  }),
]);

export const CharacterBody = z.strictObject({
  name: z.string().trim().min(1).max(CHAR_NAME_MAX).describe("Tên nhân vật (duy nhất trong app)"),
  personality: z.string().max(PERSONALITY_MAX).default("").describe("Tính cách / mô tả"),
  portrait: Ref.describe("ref ảnh chân dung"),
  body: Ref.nullable().optional().describe("ref ảnh toàn thân"),
  voice: Voice.default({ kind: "auto" }).describe("Giọng"),
});
export const CharacterPatch = z.strictObject({
  name: z.string().trim().min(1).max(CHAR_NAME_MAX).optional(),
  personality: z.string().max(PERSONALITY_MAX).optional(),
  portrait: Ref.optional(),
  body: Ref.nullable().optional(),
  voice: Voice.optional(),
});

// ——— MCP tool arguments ———
export const JobIdArgs = z.strictObject({ job_id: Uuid.describe("id việc") });
export const WaitArgs = z.strictObject({
  job_id: Uuid.describe("id việc"),
  timeout_sec: z.number().min(0).max(3600).optional().describe(`Chờ tối đa (giây); app giới hạn ${API_WAIT_MAX_SEC}`),
});
export const ListArgs = z.strictObject({ limit: z.number().int().min(1).max(API_LIST_MAX).optional(), cursor: z.string().max(80).optional() });
export const GenerateArgs = JobBody.extend({ request_id: RequestId });
export const FollowUpArgs = z.strictObject({ output_id: Uuid.describe("id kết quả (outputs[].id)"), prompt: z.string().trim().min(1).max(PROMPT_MAX), request_id: RequestId });
export const UpscaleArgs = z.strictObject({ output_id: Uuid.describe("id kết quả video"), request_id: RequestId });
export const UploadArgs = z
  .strictObject({
    file_path: z.string().min(3).max(1024).optional().describe("Đường dẫn tuyệt đối tới ảnh/video trên máy chạy app (không nằm trong thư mục dữ liệu/thư viện của Flow Studio). Không dùng được khi gọi từ xa."),
    data_base64: z.string().max(28 * 1024 * 1024).optional().describe("Hoặc nội dung ảnh dạng base64 (≤ 20 MB sau giải mã)"),
    name: z.string().max(120).optional(),
    rights_confirmed: z.boolean().optional().describe("Video: bắt buộc true — bạn có quyền dùng video này"),
  })
  .refine((a) => !!a.file_path !== !!a.data_base64, "Gửi đúng một trong file_path hoặc data_base64");
export const NoArgs = z.strictObject({});

/** Field → message, for problem `errors` (paths joined with dots). */
export function zodErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.map(String).join(".") || "_";
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export function jsonSchema(schema: z.ZodType): Record<string, unknown> {
  const s = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
  delete s.$schema;
  return s;
}
