/**
 * Request schemas of the local API — one definition validates REST bodies and MCP tool arguments and is turned
 * into the JSON Schema of tools/list and openapi.json, so the three cannot drift (zod v4 → JSON Schema).
 */
import { z } from "zod/v4";
import { FLOW_MODELS, PROMPT_MAX, SYNC_MAX_CHARACTERS } from "../../../../src/studio/domain/flow";
import { CHAR_NAME_MAX, PERSONALITY_MAX, VOICE_DESC_MAX, VOICE_SAMPLE_MAX, VOICES } from "../../../../src/studio/domain/character";
import { API_LIST_MAX, API_WAIT_MAX_SEC, IDEMPOTENCY_RE } from "../../../../src/studio/domain/apiRules";

z.config(z.locales.zhCN());

const MODEL_IDS = FLOW_MODELS.map((m) => m.id) as [string, ...string[]];
export const Ref = z.string().regex(/^[0-9a-f]{32}$/, "ref 必须是由 flow_upload_reference / POST /v1/references 返回的 32 位十六进制字符").describe("已上传图片/视频的 ref");
const CharacterId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).describe("角色 ID（来自 flow_list_characters）");
const Uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
export const RequestId = z.string().regex(IDEMPOTENCY_RE, "必须为 1–200 个可见 ASCII 字符").describe("幂等防重键：重试时发送相同值，不会重复创建任务");

export const JobBody = z
  .strictObject({
    mode: z.enum(["image", "video_text", "video_frames", "video_ingredients", "video_edit"]).describe("image · video_text · video_frames（首/尾帧）· video_ingredients（参考元素）· video_edit（编辑已上传视频）"),
    model: z.enum(MODEL_IDS).describe("Flow 模型（见 flow_models）"),
    prompt: z.string().trim().min(1).max(PROMPT_MAX).describe("提示词"),
    aspect: z.enum(["16:9", "9:16", "4:3", "1:1", "3:4"]).default("16:9").describe("画幅比例；视频仅支持 16:9 或 9:16"),
    count: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1).describe("输出数量 1–4（总积分按数量倍增）"),
    resolution: z.enum(["360p", "720p"]).optional().describe("Omni 1.1/1.2 Flash 分辨率"),
    durationSec: z.number().int().min(3).max(15).optional().describe("Omni 1.2：3–15 秒（>10 秒需付费套餐）；Omni 1.1：4/6/8/10 秒"),
    startImage: Ref.optional().describe("video_frames：首帧图片 ref（必填）"),
    endImage: Ref.optional().describe("video_frames：尾帧图片 ref"),
    references: z.array(Ref).max(6).optional().describe("参考图片（image）或参考元素（video_ingredients）"),
    characters: z.array(CharacterId).max(6).optional().describe("作为参考/元素使用的角色 ID 列表"),
    editVideo: Ref.optional().describe("video_edit：已上传并确认使用权的视频 ref"),
  })
  .describe("一条 Flow 生成任务");
export type JobBody = z.output<typeof JobBody>;

export const PromptBody = z.strictObject({ prompt: z.string().trim().min(1).max(PROMPT_MAX).describe("用于延长视频或编辑视频的提示词") });
export const EmptyBody = z.strictObject({});
export const OutputPatch = z.strictObject({ favorite: z.boolean().describe("true 收藏，false 取消收藏") });
export const RetryBody = z.strictObject({ force: z.boolean().default(false).describe("仅在确认 Flow 未生成或接受再次扣费时设为 true") });
export const SyncCharactersBody = z.strictObject({
  character_ids: z.array(CharacterId).min(1).max(SYNC_MAX_CHARACTERS).describe(`要同步的角色 ID 列表（1–${SYNC_MAX_CHARACTERS}）`),
  profile_ids: z.array(Uuid).min(1).max(64).optional().describe("目标配置文件 ID 列表；省略则同步到全部配置文件"),
});

const Voice = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("auto") }),
  z.strictObject({ kind: z.literal("preset"), preset: z.enum(VOICES.map((v) => v.id) as [string, ...string[]]).describe("音色名称（见 flow_list_voices）") }),
  z.strictObject({
    kind: z.literal("custom"),
    base: z.enum(VOICES.map((v) => v.id) as [string, ...string[]]).describe("基础音色"),
    description: z.string().max(VOICE_DESC_MAX).describe("音色描述"),
    sample: z.string().max(VOICE_SAMPLE_MAX).describe("示例台词"),
  }),
]);

export const CharacterBody = z.strictObject({
  name: z.string().trim().min(1).max(CHAR_NAME_MAX).describe("角色名称（应用内唯一）"),
  personality: z.string().max(PERSONALITY_MAX).default("").describe("性格 / 描述"),
  portrait: Ref.describe("人像照片 ref"),
  body: Ref.nullable().optional().describe("全身照片 ref"),
  voice: Voice.default({ kind: "auto" }).describe("音色"),
});
export const CharacterPatch = z.strictObject({
  name: z.string().trim().min(1).max(CHAR_NAME_MAX).optional().describe("角色名称（应用内唯一）"),
  personality: z.string().max(PERSONALITY_MAX).optional().describe("性格 / 描述"),
  portrait: Ref.optional().describe("人像照片 ref"),
  body: Ref.nullable().optional().describe("全身照片 ref（null 表示移除）"),
  voice: Voice.optional().describe("音色"),
});

// ——— MCP tool arguments ———
export const JobIdArgs = z.strictObject({ job_id: Uuid.describe("任务 ID") });
export const WaitArgs = z.strictObject({
  job_id: Uuid.describe("任务 ID"),
  timeout_sec: z.number().min(0).max(3600).optional().describe(`最长等待时间（秒）；应用上限为 ${API_WAIT_MAX_SEC}`),
});
export const ListArgs = z.strictObject({ limit: z.number().int().min(1).max(API_LIST_MAX).optional(), cursor: z.string().max(80).optional() });
export const ListOutputsArgs = z.strictObject({
  limit: z.number().int().min(1).max(API_LIST_MAX).optional().describe(`返回条数 1–${API_LIST_MAX}`),
  cursor: z.string().max(80).optional().describe("上一页返回的 nextCursor"),
  kind: z.enum(["image", "video"]).optional().describe("按类型筛选：image 或 video"),
  favorite: z.boolean().optional().describe("按收藏状态筛选"),
  job_id: Uuid.optional().describe("按所属任务 ID 筛选"),
});
export const OutputIdArgs = z.strictObject({ output_id: Uuid.describe("输出 ID") });
export const FavoriteOutputArgs = z.strictObject({
  output_id: Uuid.describe("输出 ID"),
  favorite: z.boolean().describe("true 收藏，false 取消收藏"),
});
export const RetryJobArgs = z.strictObject({
  job_id: Uuid.describe("任务 ID"),
  force: z.boolean().default(false).describe("仅在确认 Flow 未生成或接受再次扣费时设为 true"),
});
export const GenerateArgs = JobBody.extend({ request_id: RequestId });
export const FollowUpArgs = z.strictObject({
  output_id: Uuid.describe("输出 ID（outputs[].id）"),
  prompt: z.string().trim().min(1).max(PROMPT_MAX).describe("提示词"),
  request_id: RequestId,
});
export const UpscaleArgs = z.strictObject({ output_id: Uuid.describe("视频输出 ID"), request_id: RequestId });
export const UploadArgs = z
  .strictObject({
    file_path: z.string().min(3).max(1024).optional().describe("运行应用的本机图片/视频绝对路径（不可位于 Flow Studio 的数据或素材库目录内）。远程调用不可用。"),
    data_base64: z.string().max(28 * 1024 * 1024).optional().describe("或图片的 base64 内容（解码后 ≤ 20 MB）"),
    name: z.string().max(120).optional(),
    rights_confirmed: z.boolean().optional().describe("视频必填 true — 确认你拥有该视频的使用权"),
  })
  .refine((a) => !!a.file_path !== !!a.data_base64, "请只提供 file_path 或 data_base64 中的一项");
export const UpdateCharacterArgs = CharacterPatch.extend({ character_id: CharacterId });
export const CharacterIdArgs = z.strictObject({ character_id: CharacterId });
export const SyncCharactersArgs = SyncCharactersBody;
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
