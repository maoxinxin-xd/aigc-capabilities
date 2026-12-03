import { CAPABILITY_SCHEMA_URL, defineCapability } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "../_shared/ark.js";

/**
 * 能力：可灵 Kling V3 视频生成（官方直连，异步轮询）。
 *
 * 官方文档：https://app.klingai.com/global/dev/document-api/quickStart/productIntroduction/overview
 *
 * 鉴权说明：
 *   可灵官方接口使用 HS256 JWT 作为 Authorization: Bearer <token>，由控制台的 AccessKey (iss) 与 SecretKey (HMAC-SHA256) 签发，
 *   有效期通常为 30 分钟。在 async-exec 中只需通过函数式 SecretProvider 动态签发 KLING_TOKEN，即可直接使用内置 http driver。
 */
export const KLING_BASE_URL = "https://api-singapore.klingai.com";
export const KLING_V3_MODEL = "kling-v3";
const DOC_URL = "https://app.klingai.com/global/dev/document-api/apiReference/model/textToVideo";
const TEST = "test/kling.test.ts";

const DURATIONS = ["3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"];

export const klingV3 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "video.kling-v3",
  version: "1",
  status: "stable",
  tags: ["video", "kling", "kuaishou"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连可灵新加坡节点（api-singapore.klingai.com）实测通过：text 场景（kling-v3、3s、16:9、mode=std、sound=off，约 178s 完成，返回 videos[].url 与 final_balance_deduction）；零费用探测确认 duration（3–15）、mode（std/pro/master/4k）、aspect_ratio（16:9/9:16/1:1）、sound（on/off）边界以及 image 场景不可下载图片的异步 failed 行为（不扣费）。未实测：image 场景付费出片、pro/master/4k、sound=on、camera_control。",
    evidence: [
      "capabilities/video.kling-v3/fixtures/poll-succeeded.json",
      "capabilities/video.kling-v3/fixtures/poll-failed.json",
      TEST,
    ],
  },
  description:
    "可灵 Kling V3 视频生成（官方直连）：支持文生视频（text）与图生/首尾帧视频（image），时长 3–15 秒，支持 std/pro/master/4k 模式与原生声音（sound）。" +
    "异步任务；鉴权使用由 AccessKey + SecretKey 按 HS256 签发的短期 JWT（KLING_TOKEN）。",

  config: {
    BASE_URL: {
      type: "string",
      default: KLING_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "可灵 API 的 base URL（不带结尾斜杠，默认新加坡节点 https://api-singapore.klingai.com，北京节点可覆盖为 https://api-beijing.klingai.com）。",
    },
  },

  secrets: {
    KLING_TOKEN: {
      description: "可灵 API 的 HS256 JWT Bearer Token（由 AccessKey 作为 iss、SecretKey 作为密钥签发，建议通过函数式 SecretProvider 动态生成）。",
    },
  },

  input: {
    type: "object",
    properties: {
      negative_prompt: { type: "string", maxLength: 2500, description: "负向提示词（不希望出现的画面元素）。" },
      duration: {
        type: "string",
        enum: DURATIONS,
        default: "5",
        description: "视频时长（秒，字符串形式 \"3\"–\"15\"），缺省 \"5\"。",
      },
      mode: {
        type: "string",
        enum: ["std", "pro", "master", "4k"],
        default: "std",
        description: "生成模式：std（标准）、pro（高品质）、master、4k，缺省 std。",
      },
      sound: {
        type: "string",
        enum: ["on", "off"],
        description: "是否生成原生同步音频：\"on\" 或 \"off\"。",
      },
      cfg_scale: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description: "提示词遵循度（0–1，官方缺省 0.5；部分高阶模式不支持调节）。",
      },
      camera_control: {
        type: "object",
        description: "可选运镜控制配置（透传可灵官方 camera_control 结构）。",
        additionalProperties: true,
      },
      external_task_id: {
        type: "string",
        minLength: 1,
        maxLength: 128,
        description: "调用方自定义任务 ID（可用于对账去重）。",
      },
      callback_url: {
        type: "string",
        pattern: "^https?://",
        description: "可选任务状态变更回调地址。",
      },
    },
  },

  scenarios: {
    text: {
      summary: "文生视频（POST /v1/videos/text2video）。",
      when: "无参考图、仅凭提示词生成视频时用；有首帧/首尾帧图时用 image 场景。",
      fixed: { _endpoint: "text2video" },
      input: {
        required: ["prompt"],
        properties: {
          prompt: { type: "string", minLength: 1, maxLength: 2500, description: "正向提示词（必填，≤2500 字符）。" },
          aspect_ratio: {
            type: "string",
            enum: ["16:9", "9:16", "1:1"],
            default: "16:9",
            description: "输出宽高比：16:9 / 9:16 / 1:1，缺省 16:9。",
          },
        },
      },
      example: {
        prompt: "A paper boat gently floating on calm water at sunrise, static camera",
        duration: "5",
        aspect_ratio: "16:9",
        mode: "std",
        sound: "off",
      },
    },
    image: {
      summary: "图生视频 / 首尾帧（POST /v1/videos/image2video）。",
      when: "指定首帧图（及可选尾帧图 image_tail）生成视频时用。",
      fixed: { _endpoint: "image2video" },
      input: {
        required: ["image"],
        properties: {
          image: { type: "string", minLength: 1, description: "首帧图片公网 URL 或纯 Base64（必填）。" },
          image_tail: { type: "string", minLength: 1, description: "可选尾帧图片公网 URL 或纯 Base64。" },
          prompt: { type: "string", maxLength: 2500, description: "镜头与动作描述（可选，≤2500 字符）。" },
        },
      },
      example: {
        image: "https://example.com/first-frame.png",
        prompt: "镜头缓缓推进，水波轻荡",
        duration: "5",
        mode: "std",
      },
    },
  },

  output: {
    type: "object",
    required: ["videos"],
    properties: {
      videos: {
        type: "array",
        minItems: 1,
        description: "生成的视频列表（通常 1 条）；链接有时效，请及时转存。",
        items: {
          type: "object",
          required: ["url"],
          properties: {
            id: { type: "string" },
            url: { type: "string", description: "MP4 下载地址。" },
            duration: { type: "string", description: "实际视频时长（秒）。" },
          },
          additionalProperties: true,
        },
      },
      final_unit_deduction: { type: "string", description: "实际扣减的资源包点数。" },
      final_balance_deduction: {
        type: "object",
        description: "实际扣减余额明细（如 quota / list_price）。",
        additionalProperties: true,
      },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: "{{config.BASE_URL}}/v1/videos/{{input._endpoint}}",
      headers: { Authorization: "Bearer {{secret.KLING_TOKEN}}" },
      body: {
        model_name: KLING_V3_MODEL,
        prompt: "{{input.prompt?}}",
        negative_prompt: "{{input.negative_prompt?}}",
        image: "{{input.image?}}",
        image_tail: "{{input.image_tail?}}",
        duration: "{{input.duration?}}",
        aspect_ratio: "{{input.aspect_ratio?}}",
        mode: "{{input.mode?}}",
        sound: "{{input.sound?}}",
        cfg_scale: "{{input.cfg_scale?}}",
        camera_control: "{{input.camera_control?}}",
        external_task_id: "{{input.external_task_id?}}",
        callback_url: "{{input.callback_url?}}",
      },
    },
    poll: {
      method: "GET",
      url: "{{config.BASE_URL}}/v1/videos/{{input._endpoint}}/{{remoteId}}",
      headers: { Authorization: "Bearer {{secret.KLING_TOKEN}}" },
      intervalMs: 10_000,
      backoff: 1.5,
      maxIntervalMs: 60_000,
    },
  },

  completion: {
    mode: "poll",
    remoteId: "$.data.task_id",
    status: {
      path: "$.data.task_status",
      map: {
        submitted: "running",
        processing: "running",
        succeed: "succeeded",
        failed: "failed",
      },
    },
    result: {
      videos: "$.data.task_result.videos",
      final_unit_deduction: "$.data.final_unit_deduction",
      final_balance_deduction: "$.data.final_balance_deduction",
    },
    error: "$.data.task_status_msg",
  },

  policy: {
    idempotent: false,
    submitTimeoutMs: 60_000,
    pollTimeoutMs: 30_000,
    deadlineMs: 30 * 60_000,
  },

  rules: [
    {
      text: "duration 仅支持 \"3\"–\"15\" 秒，mode 仅支持 std/pro/master/4k，aspect_ratio 仅支持 16:9/9:16/1:1，sound 仅支持 on/off（均由 SDK 预检并通过上游 400 探测证实）。",
      fields: ["duration", "mode", "sound"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_URL, TEST],
    },
    {
      text: "image 场景下不可访问的图片 URL 不会在提交时立即拒收，而是受理后异步变为 failed（task_status_msg 提示获取文件失败，实测 final_unit_deduction 为 0 不扣费）。",
      scenarios: ["image"],
      fields: ["image"],
      enforcedBy: "upstream",
      verified: "2026-12-03",
      evidence: [DOC_URL],
    },
    {
      text: "KLING_TOKEN 为短期 JWT（约 30 分钟过期），长耗时轮询请使用函数式 SecretProvider 动态签发，避免轮询中途 401。",
      enforcedBy: "none",
      evidence: [DOC_URL],
    },
  ],

  errors: [
    { id: "invalid-parameter", match: { status: 400, contains: "1201" }, hint: "请求参数非法（code 1201）：检查 duration（3–15）、mode、aspect_ratio 或 sound 取值。", nextAction: "fix_input" },
    { id: "image-fetch-failed", match: { contains: "tried to get the contents of the file" }, hint: "参考图无法下载：确认 image / image_tail URL 公网可访问或改传 Base64。", nextAction: "fix_input" },
    { id: "content-safety", match: { regex: "1301|content.*policy|sensitive|risk" }, hint: "输入或输出未通过内容安全审核，请修改提示词或参考图后重试。", nextAction: "fix_input" },
    { id: "insufficient-balance", match: { regex: "1102|balance|quota|resource pack" }, hint: "可灵账户余额或资源包不足：请先在可灵控制台充值/购买资源包。", nextAction: "ask_user", retryable: false },
    { id: "rate-limited", match: { status: 429 }, hint: "触发可灵并发或频率限制（code 1302/1303）。SDK 已退避重试，仍失败请稍后再试。", nextAction: "wait" },
    { id: "auth", match: { status: [401, 403] }, hint: "KLING_TOKEN 无效或已过期：检查 AccessKey/SecretKey 及 JWT 签发时间（iat/nbf/exp）。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：任务可能已创建并扣费。不要自动重发，请通过列表接口或控制台按 external_task_id 核对后用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "unit",
    notes: ["按模式、时长和是否生成声音扣减资源包点数，详见 final_unit_deduction"],
  },
  "x-model": KLING_V3_MODEL,
});

export default klingV3;
