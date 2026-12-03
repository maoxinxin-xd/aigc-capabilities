import { CAPABILITY_SCHEMA_URL, defineCapability, type CheckDef, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "../_shared/ark.js";

/**
 * 能力：MiniMax H3（海螺 3）全模态视频生成（官方直连 v2 端点，异步轮询）。
 *
 * 官方文档：https://platform.minimax.io/docs/api-reference/video-generation-t2v
 *
 * 相比旧版 v1（Hailuo 2.3）：
 *   - 端点升级为 POST /v2/video_generation 与 GET /v2/query/video_generation/{task_id}
 *   - 错误采用标准 HTTP 4xx，查询响应直接返回 MP4 地址（task.content.url）与 token/秒数用量
 *   - 支持 4–15 秒、480P/768P/2K、全模态参考（图片/视频/音频）及首尾帧控制
 */
export const MINIMAX_BASE_URL = "https://api.minimax.io";
export const MINIMAX_H3_MODEL = "MiniMax-H3";
const DOC_URL = "https://platform.minimax.io/docs/api-reference/video-generation-t2v";
const TEST = "test/minimax.test.ts";

const RATIOS = ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9", "adaptive"];

const mediaRef = (description: string): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  required: ["url"],
  properties: { url: { type: "string", minLength: 1, description } },
});

const textItem: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["type", "text"],
  properties: {
    type: { const: "text" },
    text: { type: "string", minLength: 1, maxLength: 7000, description: "视频提示词（≤7000 字符；参考素材可用 @Image1 / @Video1 / @Audio1 指代）。" },
  },
};

const imageItem = (roles: string[]): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  required: ["type", "image_url", "role"],
  properties: {
    type: { const: "image_url" },
    image_url: mediaRef("图片公网 URL 或 Base64 data URL。"),
    role: roles.length === 1 ? { const: roles[0] } : { enum: roles },
  },
});

const videoItem: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["type", "video_url", "role"],
  properties: {
    type: { const: "video_url" },
    video_url: mediaRef("参考视频公网 URL。"),
    role: { const: "reference_video" },
  },
};

const audioItem: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["type", "audio_url", "role"],
  properties: {
    type: { const: "audio_url" },
    audio_url: mediaRef("参考音频公网 URL。"),
    role: { const: "reference_audio" },
  },
};

const contentArr = (items: JsonSchema[], minItems: number, maxItems: number, description: string): JsonSchema => ({
  type: "array",
  minItems,
  maxItems,
  items: { anyOf: items },
  description,
});

const count = (where: Record<string, string | string[]>, min: number | undefined, max: number | undefined, label: string): CheckDef => ({
  kind: "count",
  field: "content",
  where,
  ...(min !== undefined ? { min } : {}),
  ...(max !== undefined ? { max } : {}),
  label,
});

export const minimaxH3 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "video.minimax-h3",
  version: "1",
  status: "stable",
  tags: ["video", "minimax", "hailuo", "h3"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连 MiniMax 官方 v2 接口实测通过：text 场景（480P、4 秒、16:9，约 124s 完成，直接返回 task.content.url 与 usage.total_tokens=65100）；零费用探测证实 /v2/video_generation 的 duration 范围（4–15s）、resolution（480P/768P/2K）、ratio（adaptive/16:9/4:3/1:1/3:4/9:16/21:9）以及不可访问图片 URL 异步 failed（task.error.code=2013）。未实测：first_frame / first_last_frame / reference 付费出片、768P/2K 与 15 秒长视频。",
    evidence: [
      "capabilities/video.minimax-h3/fixtures/poll-succeeded.json",
      "capabilities/video.minimax-h3/fixtures/poll-failed.json",
      TEST,
    ],
  },
  description:
    "MiniMax H3（海螺 3，官方 v2 接口直连）：新一代全模态音视频生成，支持文生视频、首帧 / 首尾帧与多模态参考（图片 ≤9、视频 ≤3、音频 ≤3），输出 480P / 768P / 2K、4–15 秒带原生立体声视频。" +
    "异步任务，查询接口直接返回 MP4 下载链接与用量明细。",

  config: {
    BASE_URL: {
      type: "string",
      default: MINIMAX_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "MiniMax API 的 base URL（不带结尾斜杠，国际站默认 https://api.minimax.io，国内站可覆盖为 https://api.minimaxi.com）。",
    },
  },

  secrets: {
    MINIMAX_API_KEY: { description: "MiniMax API Key（Bearer token）。" },
  },

  input: {
    type: "object",
    properties: {
      resolution: {
        type: "string",
        enum: ["480P", "768P", "2K"],
        default: "768P",
        description: "输出分辨率档位：480P / 768P / 2K，缺省 768P。",
      },
      duration: {
        type: "integer",
        minimum: 4,
        maximum: 15,
        default: 5,
        description: "视频时长 4–15 秒（整数），缺省 5。",
      },
      ratio: {
        type: "string",
        enum: RATIOS,
        description: "画幅比例：16:9 / 4:3 / 1:1 / 3:4 / 9:16 / 21:9 / adaptive。",
      },
      callback_url: {
        type: "string",
        pattern: "^https?://",
        description: "可选任务状态 Webhook 回调地址。",
      },
    },
  },

  scenarios: {
    text: {
      summary: "文生视频：仅用文本提示词（需指定具体画幅比例，不能用 adaptive）。",
      when: "无参考素材、纯文字生视频时用。",
      input: {
        required: ["content", "ratio"],
        properties: {
          content: contentArr([textItem], 1, 1, "恰好 1 个文本元素。"),
          ratio: {
            type: "string",
            enum: ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
            default: "16:9",
            description: "文生视频必须指定具体比例（不支持 adaptive），缺省 16:9。",
          },
        },
      },
      example: {
        content: [{ type: "text", text: "Soft morning light over a calm ceramic teacup with gentle steam, static camera" }],
        resolution: "768P",
        duration: 5,
        ratio: "16:9",
      },
    },
    first_frame: {
      summary: "首帧生视频：指定 1 张首帧图 + 文本提示词（画幅跟随首帧，ratio 固定 adaptive）。",
      when: "要求视频从指定第一帧出发时用。",
      omit: ["ratio"],
      fixed: { ratio: "adaptive" },
      input: {
        required: ["content"],
        properties: {
          content: contentArr([textItem, imageItem(["first_frame"])], 2, 2, "1 个文本提示词 + 1 张 role=first_frame 的首帧图片。"),
        },
      },
      checks: [count({ type: "text" }, 1, 1, "text prompts"), count({ role: "first_frame" }, 1, 1, "first-frame images")],
      example: {
        content: [
          { type: "text", text: "镜头缓缓推进，微风轻拂树叶" },
          { type: "image_url", image_url: { url: "https://example.com/first.png" }, role: "first_frame" },
        ],
        resolution: "768P",
        duration: 5,
      },
    },
    first_last_frame: {
      summary: "首尾帧生视频：指定首帧图、尾帧图与文本提示词（ratio 固定 adaptive）。",
      when: "需要严格控制开头与结尾画面过渡时用。",
      omit: ["ratio"],
      fixed: { ratio: "adaptive" },
      input: {
        required: ["content"],
        properties: {
          content: contentArr([textItem, imageItem(["first_frame", "last_frame"])], 3, 3, "1 个文本提示词 + 1 张 first_frame + 1 张 last_frame 图片。"),
        },
      },
      checks: [
        count({ type: "text" }, 1, 1, "text prompts"),
        count({ role: "first_frame" }, 1, 1, "first-frame images"),
        count({ role: "last_frame" }, 1, 1, "last-frame images"),
      ],
      example: {
        content: [
          { type: "text", text: "花苞缓缓绽放成盛开的花朵" },
          { type: "image_url", image_url: { url: "https://example.com/bud.png" }, role: "first_frame" },
          { type: "image_url", image_url: { url: "https://example.com/bloom.png" }, role: "last_frame" },
        ],
        resolution: "768P",
        duration: 5,
      },
    },
    reference: {
      summary: "全模态参考生视频：结合参考图（≤9）、参考视频（≤3）、参考音频（≤3）与提示词。",
      when: "需要参考主体形象、运镜或音色生成视频时用。",
      input: {
        required: ["content"],
        properties: {
          content: contentArr(
            [textItem, imageItem(["reference_image"]), videoItem, audioItem],
            2,
            16,
            "1 个文本提示词 + 至少 1 个参考素材（图片 ≤9、视频 ≤3、音频 ≤3）。",
          ),
        },
      },
      checks: [
        count({ type: "text" }, 1, 1, "text prompts"),
        count({ type: ["image_url", "video_url", "audio_url"] }, 1, undefined, "reference media"),
        count({ role: "reference_image" }, undefined, 9, "reference images"),
        count({ role: "reference_video" }, undefined, 3, "reference videos"),
        count({ role: "reference_audio" }, undefined, 3, "reference audios"),
      ],
      example: {
        content: [
          { type: "text", text: "@Image1 中的小狗在阳光草地上奔跑" },
          { type: "image_url", image_url: { url: "https://example.com/dog.png" }, role: "reference_image" },
        ],
        resolution: "768P",
        duration: 5,
        ratio: "16:9",
      },
    },
  },

  output: {
    type: "object",
    required: ["video_url"],
    properties: {
      video_url: { type: "string", description: "生成视频 MP4 下载地址（限时有效，请及时转存）。" },
      model: { type: "string" },
      resolution: { type: "string" },
      duration: { type: "number" },
      ratio: { type: "string" },
      usage: {
        type: "object",
        description: "用量明细（total_seconds / total_tokens / completion_tokens 等）。",
        additionalProperties: true,
      },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: "{{config.BASE_URL}}/v2/video_generation",
      headers: { Authorization: "Bearer {{secret.MINIMAX_API_KEY}}" },
      body: {
        model: MINIMAX_H3_MODEL,
        content: "{{input.content}}",
        resolution: "{{input.resolution?}}",
        duration: "{{input.duration?}}",
        ratio: "{{input.ratio?}}",
        callback_url: "{{input.callback_url?}}",
      },
    },
    poll: {
      method: "GET",
      url: "{{config.BASE_URL}}/v2/query/video_generation/{{remoteId}}",
      headers: { Authorization: "Bearer {{secret.MINIMAX_API_KEY}}" },
      intervalMs: 10_000,
      backoff: 1.5,
      maxIntervalMs: 60_000,
    },
  },

  completion: {
    mode: "poll",
    remoteId: "$.task_id",
    status: {
      path: "$.task.status",
      map: {
        queued: "running",
        pending: "running",
        preparing: "running",
        running: "running",
        processing: "running",
        succeeded: "succeeded",
        failed: "failed",
        cancelled: "failed",
      },
    },
    result: {
      video_url: "$.task.content.url",
      model: "$.task.model",
      resolution: "$.task.resolution",
      duration: "$.task.duration",
      ratio: "$.task.ratio",
      usage: "$.task.usage",
    },
    error: "$.task.error.message",
  },

  policy: {
    idempotent: false,
    submitTimeoutMs: 60_000,
    pollTimeoutMs: 30_000,
    deadlineMs: 30 * 60_000,
  },

  rules: [
    {
      text: "MiniMax-H3 必须使用 /v2/video_generation 与 /v2/query/video_generation/{task_id} 端点；duration 为 4–15 秒，resolution 为 480P / 768P / 2K，ratio 允许 16:9 / 4:3 / 1:1 / 3:4 / 9:16 / 21:9 / adaptive（均由 SDK 预检并通过上游 400 探测证实）。",
      fields: ["duration", "resolution", "ratio"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_URL, TEST],
    },
    {
      text: "不可访问的参考媒体 URL 在提交时会被受理，随后在异步执行阶段失败（task.status=failed，error.code=2013）。",
      fields: ["content"],
      enforcedBy: "upstream",
      verified: "2026-12-03",
      evidence: ["capabilities/video.minimax-h3/fixtures/poll-failed.json"],
    },
  ],

  errors: [
    { id: "invalid-media", match: { regex: "hostname resolution failed|download.*fail|invalid.*url" }, hint: "参考图片/视频/音频无法访问：检查 URL 是否公网可达、未过期。", nextAction: "fix_input" },
    { id: "invalid-params", match: { contains: "2013" }, hint: "MiniMax v2 参数非法（2013）：检查 content 元素、duration（4–15）、resolution（480P/768P/2K）或 ratio。", nextAction: "fix_input" },
    { id: "content-safety", match: { regex: "1026|1027|sensitive|risk" }, hint: "提示词或参考素材未通过内容安全审核，请调整后重试。", nextAction: "fix_input" },
    { id: "insufficient-balance", match: { regex: "1008|insufficient balance" }, hint: "MiniMax 账户余额不足，请先充值。", nextAction: "ask_user", retryable: false },
    { id: "rate-limited", match: { status: 429 }, hint: "触发 MiniMax 限流或并发上限。SDK 已退避重试，仍失败请稍后再试。", nextAction: "wait" },
    { id: "auth", match: { status: [401, 403] }, hint: "MINIMAX_API_KEY 无效或与站点（api.minimax.io / api.minimaxi.com）不匹配。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：任务可能已受理并计费，请到 MiniMax 控制台核对后再用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "token",
    notes: ["按分辨率、时长与输入输出 token 计费，详见 usage.total_tokens / total_seconds"],
  },
  "x-model": MINIMAX_H3_MODEL,
});

export default minimaxH3;
