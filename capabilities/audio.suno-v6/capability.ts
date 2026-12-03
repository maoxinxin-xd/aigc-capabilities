import { CAPABILITY_SCHEMA_URL, defineCapability } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "../_shared/ark.js";

/**
 * 能力：Suno V6 音乐生成（经 SunoAPI.org 标准接口，异步轮询）。
 *
 * 官方文档：https://docs.sunoapi.org/suno-api/generate-music
 *
 * 两种用法字段规则不同，拆成两个场景：
 *   - simple：灵感模式（customMode=false），只需 prompt（自动谱曲写词），不需要 style / title。
 *   - custom：自定义模式（customMode=true），style 与 title 必填；instrumental=false 时 prompt 作为歌词必填。
 */
export const SUNO_BASE_URL = "https://api.sunoapi.org/api/v1";
export const SUNO_V6_MODEL = "V6";
const DOC_URL = "https://docs.sunoapi.org/suno-api/generate-music";
const TEST = "test/suno.test.ts";

export const sunoV6 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "audio.suno-v6",
  version: "1",
  status: "stable",
  tags: ["audio", "music", "suno"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连 SunoAPI.org 实测通过：simple 场景（instrumental=true、model=V6，约 30s 内完成），实测确认结果曲目数组位于 data.response.sunoData[]（每条含 audio_url、stream_audio_url、image_url、title、tags、duration）；零费用探测确认 callBackUrl 必填且业务报错返回 HTTP 200 + code=400 + data=null。未实测：custom 场景、带人声（instrumental=false）、vocalGender、negativeTags、权重调节。",
    evidence: [
      "capabilities/audio.suno-v6/fixtures/poll-succeeded.json",
      TEST,
    ],
  },
  description:
    "Suno V6 音乐生成（SunoAPI.org 最新旗舰模型）：支持灵感模式（simple）与自定义词曲模式（custom），每次生成通常返回 2 首完整歌曲（含 MP3 链接、封面图与时长）。" +
    "异步任务：提交后轮询 GET /generate/record-info?taskId={id}；音频链接有时效，请及时转存。",

  config: {
    BASE_URL: {
      type: "string",
      default: SUNO_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "SunoAPI.org 的 base URL（含 /api/v1，不带结尾斜杠）。",
    },
  },

  secrets: {
    SUNO_API_KEY: { description: "SunoAPI.org API Key（Bearer token）。" },
  },

  input: {
    type: "object",
    properties: {
      instrumental: {
        type: "boolean",
        default: false,
        description: "是否纯音乐（无人声），缺省 false。",
      },
      callBackUrl: {
        type: "string",
        pattern: "^https?://",
        description: "Webhook 回调地址（上游强制必填；仅使用轮询时可填一个合法的 https:// 占位 URL）。",
      },
      negativeTags: { type: "string", description: "要规避的音乐风格标签（可选）。" },
      vocalGender: {
        type: "string",
        enum: ["m", "f"],
        description: "人声性别偏好：m（男声）或 f（女声），仅非纯音乐时生效。",
      },
      styleWeight: { type: "number", minimum: 0, maximum: 1, description: "风格权重 0–1。" },
      weirdnessConstraint: { type: "number", minimum: 0, maximum: 1, description: "创意/实验性约束 0–1。" },
      audioWeight: { type: "number", minimum: 0, maximum: 1, description: "音频特征权重 0–1。" },
    },
  },

  scenarios: {
    simple: {
      summary: "灵感模式（customMode=false）：只需一句话描述主题与氛围，自动写词谱曲。",
      when: "快速生成音乐、不需要自己写歌词或精确指定曲名与风格时用；要自己提供歌词/标题/风格用 custom。",
      fixed: { customMode: false },
      input: {
        required: ["prompt", "callBackUrl"],
        properties: {
          prompt: { type: "string", minLength: 1, maxLength: 500, description: "音乐主题、氛围与乐器描述（必填，≤500 字符）。" },
        },
      },
      example: {
        prompt: "A short calm acoustic piano piece for a rainy morning",
        instrumental: true,
        callBackUrl: "https://example.com/suno-callback",
      },
    },
    custom: {
      summary: "自定义模式（customMode=true）：显式指定风格（style）、标题（title）与可选歌词（prompt）。",
      when: "需要提供完整歌词、指定曲名与精确曲风标签时用。",
      fixed: { customMode: true },
      input: {
        required: ["style", "title", "callBackUrl"],
        properties: {
          style: { type: "string", minLength: 1, maxLength: 1000, description: "曲风与配器标签（必填，≤1000 字符）。" },
          title: { type: "string", minLength: 1, maxLength: 100, description: "歌曲标题（必填，≤100 字符）。" },
          prompt: { type: "string", maxLength: 5000, description: "自定义歌词（instrumental=false 时必填，≤5000 字符；纯音乐时可省）。" },
        },
      },
      example: {
        title: "Soft Rain Window",
        style: "Acoustic piano ballad, gentle, warm",
        prompt: "[Verse 1]\nRaindrops fall softly on the window glass...",
        instrumental: false,
        callBackUrl: "https://example.com/suno-callback",
      },
    },
  },

  output: {
    type: "object",
    required: ["tracks"],
    properties: {
      tracks: {
        type: "array",
        minItems: 1,
        description: "生成的歌曲列表（通常 2 首变体），映射自上游 data.response.sunoData。",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            tags: { type: "string" },
            prompt: { type: "string" },
            duration: { type: "number", description: "时长（秒）。" },
            audio_url: { type: "string", description: "完整音频 MP3 链接。" },
            stream_audio_url: { type: "string", description: "流式试听链接。" },
            image_url: { type: "string", description: "封面图片链接。" },
            model_name: { type: "string" },
          },
          additionalProperties: true,
        },
      },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: "{{config.BASE_URL}}/generate",
      headers: { Authorization: "Bearer {{secret.SUNO_API_KEY}}" },
      body: {
        model: SUNO_V6_MODEL,
        customMode: "{{input.customMode}}",
        instrumental: "{{input.instrumental?}}",
        prompt: "{{input.prompt?}}",
        style: "{{input.style?}}",
        title: "{{input.title?}}",
        callBackUrl: "{{input.callBackUrl}}",
        negativeTags: "{{input.negativeTags?}}",
        vocalGender: "{{input.vocalGender?}}",
        styleWeight: "{{input.styleWeight?}}",
        weirdnessConstraint: "{{input.weirdnessConstraint?}}",
        audioWeight: "{{input.audioWeight?}}",
      },
    },
    poll: {
      method: "GET",
      url: "{{config.BASE_URL}}/generate/record-info",
      query: { taskId: "{{remoteId}}" },
      headers: { Authorization: "Bearer {{secret.SUNO_API_KEY}}" },
      intervalMs: 10_000,
      backoff: 1.5,
      maxIntervalMs: 30_000,
    },
  },

  completion: {
    mode: "poll",
    remoteId: "$.data.taskId",
    status: {
      path: "$.data.status",
      map: {
        PENDING: "running",
        TEXT_SUCCESS: "running",
        FIRST_SUCCESS: "running",
        SUCCESS: "succeeded",
        CREATE_TASK_FAILED: "failed",
        GENERATE_AUDIO_FAILED: "failed",
        CALLBACK_EXCEPTION: "failed",
        SENSITIVE_WORD_ERROR: "failed",
      },
    },
    result: {
      tracks: "$.data.response.sunoData",
    },
    error: "$.data.errorMessage",
  },

  policy: {
    idempotent: false,
    submitTimeoutMs: 60_000,
    pollTimeoutMs: 30_000,
    deadlineMs: 15 * 60_000,
  },

  rules: [
    {
      text: "SunoAPI.org 强制要求传 callBackUrl（缺失返回 HTTP 200 + code=400），即使仅走轮询也要传合法 URL；提交阶段业务错误常返回 HTTP 200 且 data=null，SDK 提取不到 taskId 时会落为 status=unknown 并保留 task.debug，不会进入死轮询。",
      fields: ["callBackUrl"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_URL, TEST],
    },
    {
      text: "custom 场景下如果 instrumental=false，歌词 prompt 必填（由上游校验）；纯音乐（instrumental=true）可省略 prompt。",
      scenarios: ["custom"],
      fields: ["prompt", "instrumental"],
      enforcedBy: "upstream",
      evidence: [DOC_URL],
    },
  ],

  errors: [
    { id: "sensitive-word", match: { contains: "SENSITIVE_WORD" }, hint: "提示词或歌词触发敏感词过滤，请修改内容后重试。", nextAction: "fix_input" },
    { id: "insufficient-credits", match: { regex: "insufficient|credit|balance|429" }, hint: "SunoAPI 积分不足或触发限流：请检查账户积分（GET /generate/credit）或稍后重试。", nextAction: "ask_user" },
    { id: "auth", match: { status: [401, 403] }, hint: "SUNO_API_KEY 无效或过期。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：任务可能已扣积分，请核对后再用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "credit",
    notes: ["按次扣减 SunoAPI 积分，每次生成通常产出 2 首变体"],
  },
  "x-model": SUNO_V6_MODEL,
});

export default sunoV6;
