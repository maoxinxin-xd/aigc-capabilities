import { CAPABILITY_SCHEMA_URL, defineCapability } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "../_shared/ark.js";

/**
 * 能力：Tripo3D v3.5 3D 模型生成（Tripo OpenAPI v3 官方直连，异步轮询）。
 *
 * 官方文档：https://developers.tripo3d.com
 *
 * 两个场景共用同一个能力定义：
 *   - text：  文生 3D（POST /generation/text-to-model）
 *   - image： 图生 3D（POST /generation/image-to-model）
 * 统一轮询 GET /tasks/{task_id}。
 */
export const TRIPO_BASE_URL = "https://openapi.tripo3d.com/v3";
export const TRIPO_V3_5_MODEL = "v3.5-20261108";
const DOC_URL = "https://developers.tripo3d.com";
const TEST = "test/tripo.test.ts";

export const tripoV35 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "model3d.tripo-v3-5",
  version: "1",
  status: "stable",
  tags: ["model3d", "3d", "tripo3d"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连 Tripo OpenAPI v3（openapi.tripo3d.com/v3）实测通过：text 场景（v3.5-20261108、texture=true、pbr=true、texture_quality=fast，约 183s 完成，credits_consumed=20），轮询返回 progress 0–100 及 output.model_url / rendered_image_url / generated_image_url；零费用探测确认 texture_quality 允许 fast/standard/detailed/extreme、image 场景不可访问 URL 返回 HTTP 400 code=1004。未实测：image 场景付费生成、face_limit、geometry_quality、standard/detailed/extreme 贴图档位。",
    evidence: [
      "capabilities/model3d.tripo-v3-5/fixtures/poll-succeeded.json",
      TEST,
    ],
  },
  description:
    "Tripo3D v3.5（OpenAPI v3 官方直连）：支持文生 3D（text）与图生 3D（image），生成带 PBR 材质的 GLB 模型及渲染预览图。" +
    "异步任务（带 0–100 进度）；模型下载链接通常 5 分钟内有效（服务端保留 7 天），请及时转存。",

  config: {
    BASE_URL: {
      type: "string",
      default: TRIPO_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "Tripo OpenAPI v3 的 base URL（含 /v3，不带结尾斜杠；中国站默认 https://openapi.tripo3d.com/v3，国际站可覆盖为 https://openapi.tripo3d.ai/v3）。",
    },
  },

  secrets: {
    TRIPO_API_KEY: { description: "Tripo3D API Key（Bearer token，tsk_ 开头）。" },
  },

  input: {
    type: "object",
    properties: {
      texture: { type: "boolean", default: true, description: "是否生成贴图，缺省 true。" },
      pbr: { type: "boolean", default: true, description: "是否生成 PBR 材质（金属度/粗糙度/法线），缺省 true。" },
      texture_quality: {
        type: "string",
        enum: ["fast", "standard", "detailed", "extreme"],
        description: "贴图质量档位：fast / standard / detailed / extreme。",
      },
      geometry_quality: {
        type: "string",
        enum: ["standard", "detailed"],
        description: "几何网格精细度：standard 或 detailed。",
      },
      face_limit: {
        type: "integer",
        minimum: 1000,
        maximum: 1_000_000,
        description: "可选最大三角面数限制。",
      },
      texture_alignment: {
        type: "string",
        enum: ["original_image", "geometry"],
        description: "贴图对齐方式：original_image（优先贴合原图）或 geometry（优先贴合几何结构）。",
      },
      negative_prompt: { type: "string", maxLength: 1024, description: "负向提示词（可选）。" },
      model_seed: { type: "integer", description: "几何生成随机种子（可选）。" },
      texture_seed: { type: "integer", description: "贴图生成随机种子（可选）。" },
    },
  },

  scenarios: {
    text: {
      summary: "文生 3D（POST /generation/text-to-model）。",
      when: "没有参考图、凭文字描述生成 3D 模型时用；有参考图时用 image 场景。",
      fixed: { _endpoint: "text-to-model" },
      input: {
        required: ["prompt"],
        properties: {
          prompt: { type: "string", minLength: 1, maxLength: 1024, description: "3D 模型文字描述（必填，≤1024 字符）。" },
        },
      },
      example: {
        prompt: "A minimalist wooden cube stool",
        texture: true,
        pbr: true,
        texture_quality: "standard",
      },
    },
    image: {
      summary: "图生 3D（POST /generation/image-to-model）。",
      when: "基于单张参考图片（PNG/JPG/WebP）重建 3D 模型时用。",
      fixed: { _endpoint: "image-to-model" },
      input: {
        required: ["file"],
        properties: {
          file: {
            type: "object",
            additionalProperties: false,
            description: "参考图片对象：传公网 URL（{ url }）或先上传取得的 file_token（{ file_token, type }）。",
            properties: {
              url: { type: "string", minLength: 1, description: "公网可访问的图片 URL。" },
              file_token: { type: "string", minLength: 1, description: "通过 Tripo 上传接口获取的 file_token。" },
              type: { type: "string", enum: ["png", "jpg", "jpeg", "webp"], description: "图片格式后缀（传 file_token 时建议指定）。" },
            },
          },
        },
      },
      example: {
        file: { url: "https://example.com/chair.png" },
        texture: true,
        pbr: true,
        texture_quality: "standard",
      },
    },
  },

  output: {
    type: "object",
    required: ["model_url"],
    properties: {
      model_url: { type: "string", description: "生成的 3D 模型（GLB）下载地址；链接约 5 分钟过期，请及时转存。" },
      rendered_image_url: { type: "string", description: "3D 模型渲染预览图地址。" },
      generated_image_url: { type: "string", description: "文生 3D 中间概念图地址（仅 text 场景有）。" },
      credits_consumed: { type: "number", description: "本次消耗的积分数量。" },
      cost_amount: { type: "string", description: "折算金额字符串。" },
      currency: { type: "string", description: "计费币种（如 CNY / USD）。" },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: "{{config.BASE_URL}}/generation/{{input._endpoint}}",
      headers: { Authorization: "Bearer {{secret.TRIPO_API_KEY}}" },
      body: {
        model: TRIPO_V3_5_MODEL,
        prompt: "{{input.prompt?}}",
        negative_prompt: "{{input.negative_prompt?}}",
        file: "{{input.file?}}",
        texture: "{{input.texture?}}",
        pbr: "{{input.pbr?}}",
        texture_quality: "{{input.texture_quality?}}",
        geometry_quality: "{{input.geometry_quality?}}",
        face_limit: "{{input.face_limit?}}",
        texture_alignment: "{{input.texture_alignment?}}",
        model_seed: "{{input.model_seed?}}",
        texture_seed: "{{input.texture_seed?}}",
      },
    },
    poll: {
      method: "GET",
      url: "{{config.BASE_URL}}/tasks/{{remoteId}}",
      headers: { Authorization: "Bearer {{secret.TRIPO_API_KEY}}" },
      intervalMs: 5_000,
      backoff: 1.5,
      maxIntervalMs: 20_000,
    },
  },

  completion: {
    mode: "poll",
    remoteId: "$.data.task_id",
    status: {
      path: "$.data.status",
      map: {
        queued: "running",
        running: "running",
        success: "succeeded",
        failed: "failed",
        cancelled: "failed",
        banned: "failed",
        expired: "failed",
      },
    },
    progress: "$.data.progress",
    result: {
      model_url: "$.data.output.model_url",
      rendered_image_url: "$.data.output.rendered_image_url",
      generated_image_url: "$.data.output.generated_image_url",
      credits_consumed: "$.data.credits_consumed",
      cost_amount: "$.data.cost_amount",
      currency: "$.data.currency",
    },
    error: "$.message",
  },

  policy: {
    idempotent: false,
    submitTimeoutMs: 60_000,
    pollTimeoutMs: 30_000,
    deadlineMs: 20 * 60_000,
  },

  rules: [
    {
      text: "Tripo OpenAPI v2 已退役，本定义直连 v3 接口（/v3/generation/text-to-model、/v3/generation/image-to-model 与 /v3/tasks/{id}）；texture_quality 仅允许 fast / standard / detailed / extreme（已由 SDK 校验并通过上游探测证实）。",
      fields: ["texture_quality"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_URL, TEST],
    },
    {
      text: "生成的 model_url 签名链接通常仅 5 分钟有效，拿到结果后需立即下载或转存到自有对象存储。",
      enforcedBy: "upstream",
      evidence: [DOC_URL],
    },
  ],

  errors: [
    { id: "invalid-image", match: { contains: "input image URL is not accessible" }, hint: "参考图片无法访问：确认 file.url 公网可达，或改用 Tripo 上传接口取得 file_token。", nextAction: "fix_input" },
    { id: "invalid-parameter", match: { status: 400, contains: "1004" }, hint: "请求参数不合法（code 1004）：检查 prompt、file、texture_quality 或 face_limit。", nextAction: "fix_input" },
    { id: "insufficient-credits", match: { regex: "2010|insufficient.*credit|balance" }, hint: "Tripo3D 账户积分不足，请先充值。", nextAction: "ask_user", retryable: false },
    { id: "content-policy", match: { regex: "banned|moderation|content.*policy" }, hint: "输入内容未通过安全审核，请修改提示词或参考图。", nextAction: "fix_input" },
    { id: "rate-limited", match: { status: 429 }, hint: "触发 Tripo3D 限流或并发上限。SDK 已退避重试，仍失败请稍后再试。", nextAction: "wait" },
    { id: "auth", match: { status: [401, 403] }, hint: "TRIPO_API_KEY 无效或与站点（.com / .ai）不匹配。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：任务可能已冻结积分并排队执行，请核对后再用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "credit",
    notes: ["按模型版本与贴图档位消耗积分，失败任务冻结积分自动退回"],
  },
  "x-model": TRIPO_V3_5_MODEL,
});

export default tripoV35;
