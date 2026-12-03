import { CAPABILITY_SCHEMA_URL, defineCapability } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN, DASHSCOPE_BASE_URL, DASHSCOPE_COMMON_ERRORS, DASHSCOPE_DOCS } from "../_shared/dashscope.js";

/**
 * 能力：通义万相 2.7 文生视频（阿里云百炼 DashScope 官方直连，异步轮询）。
 */
export const WAN_2_7_T2V_MODEL = "wan2.7-t2v";
export const DASHSCOPE_VIDEO_PATH = "/services/aigc/video-generation/video-synthesis";
const TEST = "test/dashscope.test.ts";

export const wan27T2v = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "video.wan-2-7-t2v",
  version: "1",
  status: "stable",
  tags: ["video", "wan", "dashscope", "aliyun"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连阿里云百炼实测通过：wan2.7-t2v（resolution=720P、ratio=16:9、duration=5、audio=false、prompt_extend=false，约 84s 完成，usage.SR=720、ratio=16:9）；异步探测确认 duration 范围 2–15 秒。未实测：1080P、其他比例、audio=true、audio_url、shot_type=multi、prompt_extend=true。",
    evidence: [
      "capabilities/video.wan-2-7-t2v/fixtures/poll-succeeded.json",
      TEST,
    ],
  },
  description:
    "通义万相 2.7 文生视频（阿里云百炼 DashScope 官方直连）：根据提示词生成 720P/1080P、2–15 秒视频，支持 ratio 比例、同步音频与多镜头叙事。" +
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
    required: ["prompt"],
    properties: {
      prompt: { type: "string", minLength: 1, description: "视频画面与运动描述（必填）。" },
      negative_prompt: { type: "string", description: "反向提示词（可选）。" },
      audio_url: { type: "string", minLength: 1, description: "可选参考音频公网 URL。" },
      resolution: {
        type: "string",
        enum: ["720P", "1080P"],
        default: "720P",
        description: "输出分辨率档位：720P 或 1080P，缺省 720P。",
      },
      ratio: {
        type: "string",
        enum: ["16:9", "9:16", "1:1", "4:3", "3:4"],
        default: "16:9",
        description: "画幅比例，缺省 16:9。",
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
        model: WAN_2_7_T2V_MODEL,
        input: {
          prompt: "{{input.prompt}}",
          negative_prompt: "{{input.negative_prompt?}}",
          audio_url: "{{input.audio_url?}}",
        },
        parameters: {
          resolution: "{{input.resolution?}}",
          ratio: "{{input.ratio?}}",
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
      text: "wan2.7-t2v 使用 resolution（720P/1080P）+ ratio 控制画幅，duration 为 2–15 秒；部分参数错误在 DashScope 异步阶段才会失败，由 SDK 在提交前预检拦截。",
      fields: ["resolution", "ratio", "duration"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DASHSCOPE_DOCS.wanVideo, "capabilities/video.wan-2-7-t2v/fixtures/poll-succeeded.json", TEST],
    },
  ],

  errors: DASHSCOPE_COMMON_ERRORS,

  "x-billing": {
    paid: true,
    unit: "second",
    notes: ["按分辨率档位与输出时长计费，详见 usage 字段"],
  },
  "x-model": WAN_2_7_T2V_MODEL,
});

export default wan27T2v;
