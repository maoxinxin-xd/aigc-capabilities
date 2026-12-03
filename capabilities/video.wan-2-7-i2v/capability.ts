import { CAPABILITY_SCHEMA_URL, defineCapability, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN, DASHSCOPE_BASE_URL, DASHSCOPE_COMMON_ERRORS, DASHSCOPE_DOCS } from "../_shared/dashscope.js";
import { DASHSCOPE_VIDEO_PATH } from "../video.wan-2-7-t2v/capability.js";

/**
 * 能力：通义万相 2.7 图生视频 / 首尾帧（阿里云百炼 DashScope 官方直连，异步轮询）。
 *
 * wan2.7-i2v 使用新版 input.media 数组，统一支持首帧（first_frame）、尾帧（last_frame）及驱动音频（driving_audio）。
 */
export const WAN_2_7_I2V_MODEL = "wan2.7-i2v";
const TEST = "test/dashscope.test.ts";

const MEDIA_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["type", "url"],
  properties: {
    type: {
      type: "string",
      enum: ["first_frame", "last_frame", "driving_audio"],
      description: "素材类型：first_frame（首帧图）、last_frame（尾帧图）或 driving_audio（驱动音频）。",
    },
    url: {
      type: "string",
      minLength: 1,
      description: "素材公网 URL 或图片 Base64 data URL。",
    },
  },
};

export const wan27I2v = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "video.wan-2-7-i2v",
  version: "1",
  status: "stable",
  tags: ["video", "wan", "dashscope", "aliyun"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连阿里云百炼实测通过：wan2.7-i2v（input.media=[{type:'first_frame', url: dataUrl}]、resolution=720P、duration=5、audio=false、prompt_extend=false，约 181s 完成，usage.SR=720）；异步探测确认 duration 范围 2–15 秒。未实测：last_frame 首尾帧、driving_audio、1080P、audio=true、shot_type=multi。",
    evidence: [
      "capabilities/video.wan-2-7-i2v/fixtures/poll-succeeded.json",
      TEST,
    ],
  },
  description:
    "通义万相 2.7 图生视频（阿里云百炼 DashScope 官方直连）：通过 input.media 传入首帧（及可选尾帧、驱动音频）生成 720P/1080P、2–15 秒视频。" +
    "异步任务（提交带 X-DashScope-Async: enable，轮询 GET /tasks/{id}）；视频链接 24 小时有效，请及时转存。",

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
    required: ["media"],
    properties: {
      media: {
        type: "array",
        minItems: 1,
        maxItems: 3,
        items: MEDIA_ITEM,
        description: "输入素材列表（至少包含 1 个 first_frame，可选追加 last_frame 与 driving_audio）。",
      },
      prompt: { type: "string", description: "画面运动与镜头描述（可选）。" },
      negative_prompt: { type: "string", description: "反向提示词（可选）。" },
      resolution: {
        type: "string",
        enum: ["720P", "1080P"],
        default: "720P",
        description: "输出分辨率档位：720P 或 1080P，缺省 720P（画幅自动跟随首帧图）。",
      },
      duration: {
        type: "integer",
        minimum: 2,
        maximum: 15,
        default: 5,
        description: "视频时长 2–15 秒，缺省 5。",
      },
      audio: { type: "boolean", description: "是否生成同步音频。" },
      prompt_extend: { type: "boolean", default: true, description: "是否启用智能提示词改写，缺省 true。" },
      shot_type: {
        type: "string",
        enum: ["single", "multi"],
        description: "镜头模式：single（单镜头）或 multi（多镜头叙事，需 prompt_extend=true）。",
      },
      watermark: { type: "boolean", default: false, description: "是否添加水印，本定义缺省 false。" },
      seed: { type: "integer", minimum: 0, maximum: 2_147_483_647, description: "随机种子（0–2147483647）。" },
    },
  },

  scenarios: {
    first_frame: {
      summary: "首帧图生视频：提供 1 张首帧图（可选 1 段驱动音频）生成视频。",
      when: "从指定首帧图片起拍生成动态视频时用。",
      input: {
        required: ["media"],
        properties: {
          media: {
            type: "array",
            minItems: 1,
            maxItems: 2,
            items: MEDIA_ITEM,
            description: "1 个 first_frame 图片，可选追加 1 个 driving_audio。",
          },
        },
      },
      checks: [
        { kind: "count", field: "media", where: { type: "first_frame" }, min: 1, max: 1, label: "first_frame images" },
        { kind: "count", field: "media", where: { type: "last_frame" }, max: 0, label: "last_frame images" },
        { kind: "count", field: "media", where: { type: "driving_audio" }, max: 1, label: "driving_audio clips" },
      ],
      example: {
        media: [{ type: "first_frame", url: "https://example.com/first.png" }],
        prompt: "柔和光晕缓缓流动",
        resolution: "720P",
        duration: 5,
      },
    },
    first_last_frame: {
      summary: "首尾帧图生视频：提供首帧图与尾帧图（可选 1 段驱动音频）控制起止画面。",
      when: "需要精准控制视频首帧与尾帧过渡时用。",
      input: {
        required: ["media"],
        properties: {
          media: {
            type: "array",
            minItems: 2,
            maxItems: 3,
            items: MEDIA_ITEM,
            description: "1 个 first_frame + 1 个 last_frame，可选追加 1 个 driving_audio。",
          },
        },
      },
      checks: [
        { kind: "count", field: "media", where: { type: "first_frame" }, min: 1, max: 1, label: "first_frame images" },
        { kind: "count", field: "media", where: { type: "last_frame" }, min: 1, max: 1, label: "last_frame images" },
        { kind: "count", field: "media", where: { type: "driving_audio" }, max: 1, label: "driving_audio clips" },
      ],
      example: {
        media: [
          { type: "first_frame", url: "https://example.com/first.png" },
          { type: "last_frame", url: "https://example.com/last.png" },
        ],
        prompt: "平滑过渡到目标画面",
        resolution: "720P",
        duration: 5,
      },
    },
  },

  output: {
    type: "object",
    required: ["video_url"],
    properties: {
      video_url: { type: "string", description: "生成视频下载链接（24 小时有效，请及时转存）。" },
      orig_prompt: { type: "string" },
      actual_prompt: { type: "string" },
      usage: { type: "object", additionalProperties: true },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: `{{config.BASE_URL}}${DASHSCOPE_VIDEO_PATH}`,
      headers: {
        Authorization: "Bearer {{secret.DASHSCOPE_API_KEY}}",
        "X-DashScope-Async": "enable",
      },
      body: {
        model: WAN_2_7_I2V_MODEL,
        input: {
          media: "{{input.media}}",
          prompt: "{{input.prompt?}}",
          negative_prompt: "{{input.negative_prompt?}}",
        },
        parameters: {
          resolution: "{{input.resolution?}}",
          duration: "{{input.duration?}}",
          audio: "{{input.audio?}}",
          prompt_extend: "{{input.prompt_extend?}}",
          shot_type: "{{input.shot_type?}}",
          watermark: "{{input.watermark?}}",
          seed: "{{input.seed?}}",
        },
      },
    },
    poll: {
      method: "GET",
      url: "{{config.BASE_URL}}/tasks/{{remoteId}}",
      headers: { Authorization: "Bearer {{secret.DASHSCOPE_API_KEY}}" },
      intervalMs: 10_000,
      backoff: 1.5,
      maxIntervalMs: 60_000,
    },
  },

  completion: {
    mode: "poll",
    remoteId: "$.output.task_id",
    status: {
      path: "$.output.task_status",
      map: {
        PENDING: "running",
        RUNNING: "running",
        SUCCEEDED: "succeeded",
        FAILED: "failed",
        CANCELED: "failed",
        UNKNOWN: "failed",
      },
    },
    result: {
      video_url: "$.output.video_url",
      orig_prompt: "$.output.orig_prompt",
      actual_prompt: "$.output.actual_prompt",
      usage: "$.usage",
    },
    error: "$.output.message",
  },

  policy: {
    idempotent: false,
    submitTimeoutMs: 60_000,
    pollTimeoutMs: 30_000,
    deadlineMs: 30 * 60_000,
  },

  rules: [
    {
      text: "wan2.7-i2v 使用 input.media 数组，必须恰好包含 1 个 first_frame，可选最多 1 个 last_frame 和 1 个 driving_audio（由 SDK count 检查拦截）。",
      fields: ["media"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DASHSCOPE_DOCS.wanI2v, "capabilities/video.wan-2-7-i2v/fixtures/poll-succeeded.json", TEST],
    },
  ],

  errors: DASHSCOPE_COMMON_ERRORS,

  "x-billing": {
    paid: true,
    unit: "second",
    notes: ["按分辨率档位与输出时长计费，详见 usage 字段"],
  },
  "x-model": WAN_2_7_I2V_MODEL,
});

export default wan27I2v;
