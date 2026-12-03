import { CAPABILITY_SCHEMA_URL, defineCapability, type JsonSchema } from "@miragari/async-exec/core";
import { ARK_BASE_URL, ARK_ERRORS_DOC, BASE_URL_PATTERN } from "../_shared/ark.js";
import { IMAGES_PATH } from "../image.seedream-5-pro/capability.js";

/**
 * 能力：Seedream 5.5（火山方舟，直连官方接口）—— 最新旗舰生图、多图融合、图层拆分（支持 layer_decomposition_options）与图生透明。
 */
export const SEEDREAM_5_5_MODEL = "doubao-seedream-5-5-261028";
const DOC_API = "https://ark.volcengine.com/region:cn-beijing/docs/image-generation-api";
const TEST = "test/seedream-5-5.test.ts";

const TIERS = ["1K", "1.5K", "2K", "4K"];
const PIXELS = { min: 921_600, max: 16_777_216, ratio: [1 / 16, 16] as [number, number] };

const images = (max: number, doc: string): JsonSchema => ({
  type: ["string", "array"],
  minLength: 1,
  items: { type: "string", minLength: 1 },
  minItems: 1,
  maxItems: max,
  description: doc,
});

export const seedream55 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "image.seedream-5-5",
  version: "1",
  status: "stable",
  tags: ["image", "seedream", "volcengine"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连火山方舟实测通过：generate 文生图（1K png，1248x832，约 12.9s，output_tokens=4056）；零费用探测确认不可访问参考图 URL 返回 InvalidParameter + Error while downloading。未实测：图生图/多图融合、layers（含 layer_decomposition_options）、rgba 与 4K。",
    evidence: [
      "capabilities/image.seedream-5-5/fixtures/text2image.json",
      TEST,
    ],
  },
  description:
    "Seedream 5.5（火山方舟，直连官方接口，最新旗舰生图）：文生图、图生图/多图（≤10 张）融合、图层拆分（支持 5.5 专属 layer_decomposition_options 精细控制最大层数与文字识别）与图生透明 RGBA。" +
    "同步返回；图片链接 24 小时有效，请及时转存。",

  config: {
    BASE_URL: {
      type: "string",
      default: ARK_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "方舟 API 的 base URL（含 /api/v3，不带结尾斜杠）。走网关或其他地域时覆盖。",
    },
  },

  secrets: {
    ARK_API_KEY: { description: "火山方舟 API Key：方舟控制台 → API Key 管理。账号需先开通 Seedream 5.5。" },
  },

  input: {
    type: "object",
    properties: {
      optimize_prompt_options: {
        type: "object",
        description: "提示词优化配置。",
        properties: {
          mode: { type: "string", enum: ["standard", "fast"], description: "standard（缺省）或 fast。" },
        },
      },
      response_format: {
        type: "string",
        enum: ["url", "b64_json"],
        description: "url（缺省，24 小时有效）或 b64_json。",
      },
      watermark: {
        type: "boolean",
        default: false,
        description: "是否在右下角加“AI 生成”水印，本定义缺省 false。",
      },
      safety_identifier: {
        type: "string",
        pattern: "^[\\x21-\\x7E]{1,64}$",
        description: "终端用户固定标识（≤64 个可见 ASCII 字符，建议传哈希值）。",
      },
    },
  },

  scenarios: {
    generate: {
      summary: "图片生成：文生图、单图生图、多图（最多 10 张）融合。",
      when: "凭文字生成新图或基于 1–10 张参考图重绘/融合时用；图层拆分用 layers，透明背景输出用 rgba。",
      input: {
        required: ["prompt"],
        properties: {
          prompt: { type: "string", minLength: 1, description: "提示词（必填）。" },
          image: images(10, "参考图（公网 URL 或 data URL），最多 10 张；不传即文生图。"),
          size: {
            type: "string",
            pattern: "^(1K|1\\.5K|2K|4K|[1-9][0-9]{2,4}x[1-9][0-9]{2,4})$",
            description: "输出尺寸：档位 1K / 1.5K / 2K / 4K 或 宽x高 像素。",
          },
          output_format: { type: "string", enum: ["png", "jpeg"], description: "输出格式，缺省 jpeg。" },
        },
      },
      checks: [{ kind: "pixelArea", field: "size", ...PIXELS }],
      example: { prompt: "一只极简风格的陶瓷小猫摆件放在木桌上，柔和自然光", size: "2K" },
    },
    layers: {
      summary: "图层拆分：把一张图拆成底图 + 多个透明 PNG 图层，支持 5.5 专属 layer_decomposition_options。",
      when: "需要把现成图片拆成可编辑独立图层，并按需控制最大图层数或文字识别时用。",
      fixed: { layer_decomposition: true },
      input: {
        required: ["image"],
        properties: {
          prompt: { type: "string", minLength: 1, description: "可选拆分元素说明。" },
          image: images(1, "必须恰好 1 张输入图（png/jpeg）。"),
          size: { type: "string", enum: [...TIERS, "auto"], description: "档位 1K / 1.5K / 2K / 4K 或 auto（缺省）。" },
          output_format: { type: "string", enum: ["png", "jpeg"], description: "底图格式，缺省 jpeg；图层恒为 png。" },
          layer_decomposition_options: {
            type: "object",
            additionalProperties: false,
            description: "Seedream 5.5 专属图层拆分选项。",
            properties: {
              max_images: { type: "integer", minimum: 2, maximum: 100, description: "最大输出图层总数（2–100）。" },
              text_recognition: { type: "boolean", description: "是否启用文字精细识别与独立分层。" },
            },
          },
        },
      },
      example: {
        image: "https://example.com/poster.png",
        prompt: "把标题文字、主体人物和背景拆成独立图层",
        size: "auto",
        layer_decomposition_options: { max_images: 20, text_recognition: true },
      },
    },
    rgba: {
      summary: "图生透明：输出带透明通道的 PNG（RGBA）。",
      when: "需要透明背景素材（贴纸、图标、抠图主体）时用。",
      fixed: { background: "transparent" },
      input: {
        required: ["prompt", "image"],
        properties: {
          prompt: { type: "string", minLength: 1, description: "提示词（必填）。" },
          image: images(1, "必须恰好 1 张带透明通道的输入图。"),
          size: {
            type: "string",
            pattern: "^(1K|1\\.5K|2K|4K|[1-9][0-9]{2,4}x[1-9][0-9]{2,4})$",
            description: "输出尺寸档位或 宽x高 像素。",
          },
          output_format: { type: "string", enum: ["png"], description: "透明输出仅支持 png。" },
        },
      },
      checks: [{ kind: "pixelArea", field: "size", ...PIXELS }],
      example: { prompt: "把这个红色圆形变成发光玻璃球，保持透明背景", image: "https://example.com/rgba.png", size: "1K" },
    },
  },

  output: {
    type: "object",
    required: ["data"],
    properties: {
      created: { type: "integer" },
      model: { type: "string" },
      safety_identifier: { type: "string" },
      data: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            url: { type: "string" },
            b64_json: { type: "string" },
            size: { type: "string" },
            output_format: { type: "string", enum: ["png", "jpeg"] },
            background: { type: "string", enum: ["transparent", "opaque"] },
            z_index: { type: "integer" },
            name: { type: "string" },
            description: { type: "string" },
            bounding_box: { type: "object", additionalProperties: true },
          },
        },
      },
      usage: { type: "object", additionalProperties: true },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: `{{config.BASE_URL}}${IMAGES_PATH}`,
      headers: { Authorization: "Bearer {{secret.ARK_API_KEY}}" },
      body: {
        model: SEEDREAM_5_5_MODEL,
        prompt: "{{input.prompt?}}",
        image: "{{input.image?}}",
        size: "{{input.size?}}",
        layer_decomposition: "{{input.layer_decomposition?}}",
        layer_decomposition_options: "{{input.layer_decomposition_options?}}",
        background: "{{input.background?}}",
        output_format: "{{input.output_format?}}",
        optimize_prompt_options: "{{input.optimize_prompt_options?}}",
        response_format: "{{input.response_format?}}",
        watermark: "{{input.watermark?}}",
        safety_identifier: "{{input.safety_identifier?}}",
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
      text: "Seedream 5.5 支持 layer_decomposition_options（仅 layers 场景），不支持 4.0 的组图（sequential_image_generation*）与流式（stream）。",
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_API, TEST],
    },
  ],

  errors: [
    { id: "real-person", match: { contains: "PrivacyInformation" }, hint: "输入图片可能包含真人，平台不接受。", nextAction: "fix_input" },
    { id: "sensitive-content", match: { regex: "SensitiveContentDetected|RiskDetection" }, hint: "输入或输出未通过内容安全审核，请修改提示词或参考图。", nextAction: "fix_input" },
    { id: "invalid-image", match: { regex: "InvalidImageURL|Error while downloading|resource download failed" }, hint: "参考图无法下载或格式错误。", nextAction: "fix_input" },
    { id: "model-not-open", match: { contains: "ModelNotOpen" }, hint: "当前账号未开通 Seedream 5.5，请先到方舟控制台开通。", nextAction: "ask_user", retryable: false },
    { id: "account-overdue", match: { contains: "AccountOverdueError" }, hint: "火山引擎账号欠费，请充值后再试。", nextAction: "ask_user", retryable: false },
    { id: "rate-limited", match: { status: 429 }, hint: "触发方舟限流（IPM）。SDK 已退避重试，仍失败请稍后再试。", nextAction: "wait" },
    { id: "auth", match: { status: [401, 403] }, hint: "ARK_API_KEY 无效或无权访问。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：上游可能已出图并计费，请核对后再用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "image",
    notes: ["按成功生成的图片张数计费，usage.output_tokens = Σ(宽×高)/256"],
  },
  "x-model": SEEDREAM_5_5_MODEL,
});

export default seedream55;
