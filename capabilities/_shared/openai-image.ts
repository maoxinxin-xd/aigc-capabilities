/**
 * OpenAI GPT Image 2.6 系列（直连官方接口）的能力定义工厂。
 *
 * 官方文档：
 *   Images API   https://platform.openai.com/docs/api-reference/images
 *   Image Guide  https://platform.openai.com/docs/guides/image-generation
 *   Error Codes  https://platform.openai.com/docs/guides/error-codes
 *
 * 两个场景共用同一个能力定义：
 *   - generate：文生图，POST /images/generations
 *   - edit：    图生图 / 局部编辑，POST /images/edits（JSON body，使用 images[].image_url，可选 mask.image_url）
 */
import { CAPABILITY_SCHEMA_URL, defineCapability, type CapabilityDef, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "./ark.js";

export const OPENAI_BASE_URL = "https://api.openai.com/v1";

export const OPENAI_DOCS = {
  images: "https://platform.openai.com/docs/api-reference/images",
  guide: "https://platform.openai.com/docs/guides/image-generation",
  errors: "https://platform.openai.com/docs/guides/error-codes",
};

export interface OpenAIImageVariant {
  id: string;
  model: string;
  title: string;
  summary: string;
  testFile: string;
  verified?: { date: string; notes: string; evidence: string[] };
}

export const GPT_IMAGE_2_6_SUNBURST: OpenAIImageVariant = {
  id: "image.gpt-image-2-6-sunburst",
  model: "gpt-image-2.6-sunburst",
  title: "GPT Image 2.6 Sunburst",
  summary: "高精度旗舰版本，适合复杂细节与精细编辑",
  testFile: "test/openai-image.test.ts",
  verified: {
    date: "2026-12-03",
    notes:
      "直连 OpenAI 官方接口实测通过：generate（1024x1024、quality=low、png，约 14.3s）；零费用探测确认 /images/edits JSON 路径、quality/background/moderation/n 枚举、size 边界（16px 对齐、单边 ≤3840、长短边比 ≤3:1、最小像素预算）以及 input_fidelity/response_format 均被上游拒绝。未实测：edit 付费出图（同系 2.6-flare 已实测）、mask 局部重绘、transparent 背景、jpeg/webp 压缩、多图输入与 n>1。",
    evidence: [
      "capabilities/image.gpt-image-2-6-sunburst/fixtures/generate.json",
      "capabilities/image.gpt-image-2-6-sunburst/fixtures/error-download.json",
      "test/openai-image.test.ts",
    ],
  },
};

export const GPT_IMAGE_2_6_FLARE: OpenAIImageVariant = {
  id: "image.gpt-image-2-6-flare",
  model: "gpt-image-2.6-flare",
  title: "GPT Image 2.6 Flare",
  summary: "高速度版本，适合快速出图与高频迭代",
  testFile: "test/openai-image.test.ts",
  verified: {
    date: "2026-12-03",
    notes:
      "直连 OpenAI 官方接口实测通过：generate（1024x1024、quality=low、png，约 5.0s）和 edit（JSON body + data URL，1024x1024、quality=low、png，约 4.7s）。未实测：mask 局部重绘、transparent 背景、jpeg/webp 压缩、多图输入（2–16 张）与 n>1。",
    evidence: [
      "capabilities/image.gpt-image-2-6-flare/fixtures/generate.json",
      "capabilities/image.gpt-image-2-6-flare/fixtures/edit.json",
      "test/openai-image.test.ts",
    ],
  },
};

const PIXELS = { min: 655_360, max: 8_294_400, ratio: [1 / 3, 3] as [number, number] };

const IMAGE_REF: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["image_url"],
  properties: {
    image_url: {
      type: "string",
      minLength: 1,
      description: "公网可访问的图片 URL，或 `data:image/<png|jpeg|webp>;base64,<data>`。",
    },
  },
};

export function openaiImage26(v: OpenAIImageVariant): CapabilityDef {
  return defineCapability({
    $schema: CAPABILITY_SCHEMA_URL,
    schemaVersion: 1,
    id: v.id,
    version: "1",
    status: v.verified ? "stable" : "experimental",
    tags: ["image", "openai", "gpt-image"],
    ...(v.verified ? { verified: v.verified } : {}),
    description:
      `${v.title}（OpenAI 官方直连，${v.summary}）：文生图（/images/generations）与图生图/编辑（/images/edits，JSON 传图，最多 16 张参考图，可选蒙版）。` +
      "同步返回 Base64 图片（data[].b64_json），不支持 response_format=url。",

    config: {
      BASE_URL: {
        type: "string",
        default: OPENAI_BASE_URL,
        pattern: BASE_URL_PATTERN,
        description: "OpenAI API 的 base URL（含 /v1，不带结尾斜杠）。走自建代理时覆盖。",
      },
    },

    secrets: {
      OPENAI_API_KEY: { description: "OpenAI API Key（Bearer token），需开通对应 GPT Image 2.6 模型权限。" },
    },

    input: {
      type: "object",
      properties: {
        prompt: {
          type: "string",
          minLength: 1,
          maxLength: 32_000,
          description: "图片生成或编辑的文字描述（必填，最多 32000 字符）。",
        },
        size: {
          type: "string",
          pattern: "^(auto|[1-9][0-9]{2,3}x[1-9][0-9]{2,3})$",
          description:
            "输出尺寸：`auto`（缺省）或自定义 `宽x高`（如 `1024x1024`、`1536x1024`）。" +
            "自定义宽高必须均为 16 的倍数、单边 ≤ 3840、长短边比 ≤ 3:1、总像素 655360–8294400。",
        },
        quality: {
          type: "string",
          enum: ["low", "medium", "high", "auto"],
          description: "生成质量，缺省 auto。质量越高耗时与 token 费用越高。",
        },
        background: {
          type: "string",
          enum: ["auto", "opaque", "transparent"],
          description: "背景透明度，缺省 auto。设 transparent 时 output_format 不能是 jpeg（需 png 或 webp）。",
        },
        output_format: {
          type: "string",
          enum: ["png", "jpeg", "webp"],
          description: "输出图片格式，缺省 png。",
        },
        output_compression: {
          type: "integer",
          minimum: 0,
          maximum: 100,
          description: "压缩率 0–100，仅 output_format 为 jpeg 或 webp 时有效。",
        },
        n: {
          type: "integer",
          minimum: 1,
          maximum: 10,
          description: "单次生成图片张数 1–10，缺省 1。",
        },
        moderation: {
          type: "string",
          enum: ["auto", "low"],
          description: "内容审查严格度，缺省 auto。",
        },
        user: {
          type: "string",
          minLength: 1,
          description: "终端用户标识（兼容字段），建议传哈希后的用户 ID。",
        },
        safety_identifier: {
          type: "string",
          minLength: 1,
          maxLength: 64,
          description: "终端用户固定安全标识（≤64 字符，建议哈希值）。",
        },
      },
    },

    scenarios: {
      generate: {
        summary: "文生图：通过 POST /images/generations 凭提示词生成图片。",
        when: "没有参考图、纯文字生图时用。需要参考已有图片或局部重绘时用 edit。",
        fixed: { _endpoint: "generations" },
        input: {
          required: ["prompt"],
          properties: {},
        },
        checks: [{ kind: "pixelArea", field: "size", ...PIXELS }],
        example: {
          prompt: "一只极简风格的红色陶瓷马克杯放在白色桌面上，棚拍柔光",
          size: "1024x1024",
          quality: "medium",
          output_format: "png",
        },
      },
      edit: {
        summary: "图生图 / 编辑：通过 POST /images/edits（JSON）基于 1–16 张参考图编辑或融合。",
        when: "需要修改已有图片、融合多张参考图，或配合透明 PNG mask 局部重绘时用。",
        fixed: { _endpoint: "edits" },
        input: {
          required: ["prompt", "images"],
          properties: {
            images: {
              type: "array",
              minItems: 1,
              maxItems: 16,
              items: IMAGE_REF,
              description: "参考图列表（1–16 张），每项为 { image_url }（公网 URL 或 data URL）。",
            },
            mask: {
              ...IMAGE_REF,
              description: "可选蒙版图片（{ image_url }，带透明通道的 PNG，透明区域表示重绘区域，尺寸须与主图一致）。",
            },
          },
        },
        checks: [{ kind: "pixelArea", field: "size", ...PIXELS }],
        example: {
          prompt: "把汽车车身颜色改成哑光黑，保持背景和光影不变",
          images: [{ image_url: "https://example.com/car.png" }],
          size: "1024x1024",
          quality: "medium",
        },
      },
    },

    output: {
      type: "object",
      required: ["data"],
      properties: {
        created: { type: "integer", description: "创建时间，Unix 秒。" },
        background: { type: "string", enum: ["opaque", "transparent"] },
        output_format: { type: "string", enum: ["png", "jpeg", "webp"] },
        quality: { type: "string", enum: ["low", "medium", "high"] },
        size: { type: "string", description: "实际输出尺寸，如 1024x1024。" },
        safety_identifier: { type: ["string", "null"], description: "未传时上游返回 null。" },
        data: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["b64_json"],
            properties: {
              b64_json: { type: "string", description: "生成图片的 Base64 编码。" },
              generation_id: { type: "string", description: "OpenAI 生成记录 ID。" },
            },
          },
        },
        usage: {
          type: "object",
          description: "token 用量明细（计费依据）。",
          properties: {
            input_tokens: { type: "integer" },
            output_tokens: { type: "integer" },
            total_tokens: { type: "integer" },
            input_tokens_details: { type: "object", additionalProperties: true },
            output_tokens_details: { type: "object", additionalProperties: true },
          },
          additionalProperties: true,
        },
      },
    },

    execution: {
      driver: "http",
      submit: {
        method: "POST",
        url: "{{config.BASE_URL}}/images/{{input._endpoint}}",
        headers: { Authorization: "Bearer {{secret.OPENAI_API_KEY}}" },
        body: {
          model: v.model,
          prompt: "{{input.prompt}}",
          images: "{{input.images?}}",
          mask: "{{input.mask?}}",
          size: "{{input.size?}}",
          quality: "{{input.quality?}}",
          background: "{{input.background?}}",
          output_format: "{{input.output_format?}}",
          output_compression: "{{input.output_compression?}}",
          n: "{{input.n?}}",
          moderation: "{{input.moderation?}}",
          user: "{{input.user?}}",
          safety_identifier: "{{input.safety_identifier?}}",
        },
      },
    },

    completion: {
      mode: "sync",
    },

    policy: {
      idempotent: false,
      submitTimeoutMs: 180_000,
      deadlineMs: 200_000,
      maxSubmitAttempts: 3,
    },

    rules: [
      {
        text: "自定义 size 的总像素在 655360–8294400 之间、长短边比不超过 3:1（SDK 通过 pixelArea 预检）；此外宽和高必须都是 16 的倍数且单边 ≤ 3840（由上游检查）。",
        fields: ["size"],
        enforcedBy: "sdk",
        verified: "2026-12-03",
        evidence: [OPENAI_DOCS.images, v.testFile],
      },
      {
        text: "background=transparent 时 output_format 不能是 jpeg（上游会报错 invalid_transparent_background_output_format），请用 png 或 webp。",
        fields: ["background", "output_format"],
        enforcedBy: "upstream",
        verified: "2026-12-03",
        evidence: [OPENAI_DOCS.images],
      },
      {
        text: "GPT Image 2.6 固定返回 b64_json，不支持 response_format（传了报 unknown_parameter），也不支持 input_fidelity（传了报 invalid_input_fidelity_model）；这两个字段不在 Schema 中，传了会被本地拒绝。",
        enforcedBy: "sdk",
        verified: "2026-12-03",
        evidence: [v.testFile],
      },
      {
        text: "本地二进制上传（multipart/form-data）与流式部分图（stream / partial_images）暂未纳入本定义；edit 场景使用 JSON 方式传入公网 URL 或 data URL。",
        enforcedBy: "none",
        evidence: [OPENAI_DOCS.images],
      },
    ],

    errors: [
      { id: "transparent-jpeg", match: { contains: "invalid_transparent_background_output_format" }, hint: "透明背景不支持 jpeg 输出：把 output_format 改为 png 或 webp（或不传使用默认 png）。", nextAction: "fix_input" },
      { id: "invalid-image", match: { regex: "Failed to download file|invalid_image" }, hint: "参考图或蒙版无法下载/解析：确认 URL 公网可访问，或改用 data:image/png;base64,... 格式。", nextAction: "fix_input" },
      { id: "content-policy", match: { regex: "moderation_blocked|content_policy_violation|safety_system" }, hint: "提示词或参考图触发 OpenAI 内容安全审核。调整提示词或素材后再试。", nextAction: "fix_input" },
      { id: "insufficient-quota", match: { status: 429, contains: "insufficient_quota" }, hint: "OpenAI 账户余额或配额不足，重试不会成功。请先充值或调整额度上限。", nextAction: "ask_user", retryable: false },
      { id: "rate-limited", match: { status: 429 }, hint: "触发 OpenAI 限流（RPM / IPM）。SDK 已按 Retry-After 退避，仍失败请稍后再试。", nextAction: "wait" },
      { id: "auth", match: { status: [401, 403] }, hint: "OPENAI_API_KEY 无效、过期，或当前组织未通过验证/无权访问该模型。", nextAction: "ask_user" },
      { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：上游可能已经出图并计费。不要自动重发，请先在 OpenAI 控制台核对用量后再用 resolve() 结单。" },
    ],

    "x-billing": {
      paid: true,
      unit: "token",
      notes: ["按输入文本/图像 token 与输出图像 token 计费，详见 usage 字段"],
    },
    "x-model": v.model,
  });
}
