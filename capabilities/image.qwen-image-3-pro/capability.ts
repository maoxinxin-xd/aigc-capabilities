import { CAPABILITY_SCHEMA_URL, defineCapability, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN, DASHSCOPE_BASE_URL, DASHSCOPE_COMMON_ERRORS, DASHSCOPE_DOCS } from "../_shared/dashscope.js";

/**
 * 能力：通义千问图像生成与编辑 3.0 Pro（阿里云百炼 DashScope 直连，同步接口）。
 */
export const QWEN_IMAGE_3_PRO_MODEL = "qwen-image-3.0-pro";
export const DASHSCOPE_MULTIMODAL_PATH = "/services/aigc/multimodal-generation/generation";
const TEST = "test/dashscope.test.ts";

const TEXT_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["text"],
  properties: {
    text: { type: "string", minLength: 1, description: "文本提示词或图像编辑指令。" },
  },
};

const IMAGE_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["image"],
  properties: {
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
      items: { anyOf: [IMAGE_ITEM, TEXT_ITEM] },
      description: "内容列表：文生图传 [{ text }]；图生图/编辑建议先按顺序放参考图 { image }，再放指令 { text }。",
    },
  },
};

export const qwenImage3Pro = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "image.qwen-image-3-pro",
  version: "1",
  status: "stable",
  tags: ["image", "qwen", "dashscope", "aliyun"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连阿里云百炼实测通过：文生图（1024*1024、n=1、prompt_extend=false、watermark=false，约 8.6s）；零费用探测确认 parameters.n 上限为 6、size 必须使用星号 width*height、不可下载参考图返回 InvalidParameter + URL hostname cannot be resolved。未实测：图生图/多图编辑付费出图、prompt_extend=true、n>1。",
    evidence: [
      "capabilities/image.qwen-image-3-pro/fixtures/text2image.json",
      "capabilities/image.qwen-image-3-pro/fixtures/error-invalid-image.json",
      TEST,
    ],
  },
  description:
    "通义千问图像 3.0 Pro（阿里云百炼 DashScope 官方直连）：文生图与图像编辑（通过 messages[].content 组合参考图与指令）。" +
    "同步返回图片下载链接（24 小时有效，请及时转存）。",

  config: {
    BASE_URL: {
      type: "string",
      default: DASHSCOPE_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "阿里云百炼 DashScope API 的 base URL（含 /api/v1，不带结尾斜杠）。新加坡地域可覆盖为 https://dashscope-intl.aliyuncs.com/api/v1。",
    },
  },

  secrets: {
    DASHSCOPE_API_KEY: { description: "阿里云百炼 DashScope API Key（Bearer token），注意北京与新加坡地域密钥不通用。" },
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
        description: "单轮用户消息列表（含参考图与提示词）。",
      },
      size: {
        type: "string",
        pattern: "^[1-9][0-9]{2,3}\\*[1-9][0-9]{2,3}$",
        description: "输出尺寸，格式为 `宽*高`（注意是星号 `*`，如 `1024*1024`、`2048*1536`）。",
      },
      n: {
        type: "integer",
        minimum: 1,
        maximum: 6,
        description: "生成张数 1–6，缺省 1。",
      },
      prompt_extend: {
        type: "boolean",
        description: "是否开启智能提示词改写。",
      },
      negative_prompt: {
        type: "string",
        description: "反向提示词（不希望出现在画面中的内容）。",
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
          rewrite_status: { type: "string" },
        },
        additionalProperties: true,
      },
      usage: {
        type: "object",
        properties: {
          input_image_count: { type: "integer" },
          output_image_count: { type: "integer" },
          output_width: { type: "integer" },
          output_height: { type: "integer" },
          input_image_type: { type: "string" },
          output_image_type: { type: "string" },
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
        model: QWEN_IMAGE_3_PRO_MODEL,
        input: { messages: "{{input.messages}}" },
        parameters: {
          size: "{{input.size?}}",
          n: "{{input.n?}}",
          prompt_extend: "{{input.prompt_extend?}}",
          negative_prompt: "{{input.negative_prompt?}}",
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
      text: "size 必须用星号分隔（width*height，如 1024*1024），不能用 x；n 上限为 6（均已由 SDK 校验并通过上游探测证实）。",
      fields: ["size", "n"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DASHSCOPE_DOCS.qwenImage, TEST],
    },
    {
      text: "图生图/编辑时参考图在 content 中的顺序具有语义，建议按引用顺序先放 { image } 再放 { text }。",
      fields: ["messages"],
      enforcedBy: "none",
      evidence: [DASHSCOPE_DOCS.qwenImage],
    },
  ],

  errors: DASHSCOPE_COMMON_ERRORS,

  "x-billing": {
    paid: true,
    unit: "image",
    notes: ["按输出图片张数及分辨率档位计费，详见 usage.output_image_count / output_image_type"],
  },
  "x-model": QWEN_IMAGE_3_PRO_MODEL,
});

export default qwenImage3Pro;
