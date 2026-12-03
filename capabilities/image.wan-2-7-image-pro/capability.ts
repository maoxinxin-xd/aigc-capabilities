import { CAPABILITY_SCHEMA_URL, defineCapability, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN, DASHSCOPE_BASE_URL, DASHSCOPE_COMMON_ERRORS, DASHSCOPE_DOCS } from "../_shared/dashscope.js";
import { DASHSCOPE_MULTIMODAL_PATH } from "../image.qwen-image-3-pro/capability.js";

/**
 * 能力：通义万相 2.7 Image Pro（阿里云百炼 DashScope 直连，同步接口）。
 */
export const WAN_2_7_IMAGE_PRO_MODEL = "wan2.7-image-pro";
const TEST = "test/dashscope.test.ts";

const TEXT_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["text"],
  properties: {
    type: { const: "text" },
    text: { type: "string", minLength: 1, description: "文本提示词或编辑指令。" },
  },
};

const IMAGE_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["image"],
  properties: {
    type: { const: "image" },
    image: { type: "string", minLength: 1, description: "参考图片公网 URL 或 Base64 data URL。" },
  },
};

const MESSAGE_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["role", "content"],
  properties: {
    role: { const: "user" },
    content: {
      type: "array",
      minItems: 1,
      items: { anyOf: [TEXT_ITEM, IMAGE_ITEM] },
      description: "内容列表：可包含文本 { text } 与 0 或多张参考图 { image }。",
    },
  },
};

export const wan27ImagePro = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "image.wan-2-7-image-pro",
  version: "1",
  status: "stable",
  tags: ["image", "wan", "dashscope", "aliyun"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连阿里云百炼实测通过：文生图（size=1K，实际输出 1024*1024、n=1、watermark=false，约 19.9s）；零费用探测确认非法 size 返回 InvalidParameter、不可下载参考图返回 InvalidParameter + Failed to download image。未实测：图生图/多图参考付费出图、thinking_mode=true、2K/4K 及自定义 width*height、n>1。",
    evidence: [
      "capabilities/image.wan-2-7-image-pro/fixtures/text2image.json",
      "capabilities/image.wan-2-7-image-pro/fixtures/error-invalid-image.json",
      TEST,
    ],
  },
  description:
    "通义万相 2.7 Image Pro（阿里云百炼 DashScope 官方直连）：支持文生图、多图参考编辑与思考模式（thinking_mode），支持 1K/2K/4K 档位或 width*height 尺寸。" +
    "同步返回图片下载链接（24 小时有效，请及时转存）。",

  config: {
    BASE_URL: {
      type: "string",
      default: DASHSCOPE_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "阿里云百炼 DashScope API 的 base URL（含 /api/v1，不带结尾斜杠）。",
    },
  },

  secrets: {
    DASHSCOPE_API_KEY: { description: "阿里云百炼 DashScope API Key（Bearer token）。" },
  },

  input: {
    type: "object",
    required: ["messages"],
    properties: {
      messages: {
        type: "array",
        minItems: 1,
        maxItems: 1,
        items: MESSAGE_ITEM,
        description: "单轮用户消息列表（含提示词与可选参考图）。",
      },
      size: {
        type: "string",
        pattern: "^(1K|2K|4K|[1-9][0-9]{2,3}\\*[1-9][0-9]{2,3})$",
        description: "输出尺寸：档位 `1K` / `2K` / `4K`，或 `宽*高`（星号分隔，如 `2048*2048`）。",
      },
      n: {
        type: "integer",
        minimum: 1,
        maximum: 4,
        description: "生成张数 1–4，缺省 1。",
      },
      thinking_mode: {
        type: "boolean",
        description: "是否开启推理思考模式（提升复杂指令理解，耗时略增）。",
      },
      watermark: {
        type: "boolean",
        default: false,
        description: "是否添加水印，本定义缺省 false。",
      },
      seed: {
        type: "integer",
        minimum: 0,
        maximum: 2_147_483_647,
        description: "随机种子（0–2147483647）。",
      },
    },
  },

  output: {
    type: "object",
    required: ["output"],
    properties: {
      request_id: { type: "string" },
      output: {
        type: "object",
        required: ["choices"],
        properties: {
          finished: { type: "boolean" },
          choices: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              properties: {
                finish_reason: { type: "string" },
                message: {
                  type: "object",
                  properties: {
                    role: { type: "string" },
                    content: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          image: { type: "string", description: "生成图片下载链接（限时有效，请及时转存）。" },
                          type: { type: "string" },
                        },
                        additionalProperties: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        additionalProperties: true,
      },
      usage: {
        type: "object",
        properties: {
          image_count: { type: "integer" },
          input_tokens: { type: "integer" },
          output_tokens: { type: "integer" },
          total_tokens: { type: "integer" },
          size: { type: "string" },
        },
        additionalProperties: true,
      },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: `{{config.BASE_URL}}${DASHSCOPE_MULTIMODAL_PATH}`,
      headers: { Authorization: "Bearer {{secret.DASHSCOPE_API_KEY}}" },
      body: {
        model: WAN_2_7_IMAGE_PRO_MODEL,
        input: { messages: "{{input.messages}}" },
        parameters: {
          size: "{{input.size?}}",
          n: "{{input.n?}}",
          thinking_mode: "{{input.thinking_mode?}}",
          watermark: "{{input.watermark?}}",
          seed: "{{input.seed?}}",
        },
      },
    },
  },

  completion: { mode: "sync" },

  policy: {
    idempotent: false,
    submitTimeoutMs: 180_000,
    deadlineMs: 200_000,
    maxSubmitAttempts: 3,
  },

  rules: [
    {
      text: "size 支持档位 1K / 2K / 4K 或星号分隔的 width*height（不能使用 x）。实测 1K 输出 1024*1024。",
      fields: ["size"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DASHSCOPE_DOCS.wanImage, "capabilities/image.wan-2-7-image-pro/fixtures/text2image.json", TEST],
    },
  ],

  errors: DASHSCOPE_COMMON_ERRORS,

  "x-billing": {
    paid: true,
    unit: "image",
    notes: ["按张计费，详见 usage.image_count 与 usage.size"],
  },
  "x-model": WAN_2_7_IMAGE_PRO_MODEL,
});

export default wan27ImagePro;
