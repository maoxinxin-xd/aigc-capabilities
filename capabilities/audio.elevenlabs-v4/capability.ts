import { CAPABILITY_SCHEMA_URL, defineCapability } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "../_shared/ark.js";

/**
 * 能力：ElevenLabs V4 语音合成（带字级时间戳，官方直连，同步 JSON 接口）。
 *
 * 官方文档：https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
 *
 * 为什么采用 /with-timestamps 端点：
 *   普通 /v1/text-to-speech/{voice_id} 返回二进制音频流，而 /with-timestamps 返回标准 JSON
 *   （含 audio_base64 及字符级对齐时间戳），天然适配 async-exec 的 JSON HTTP driver，也方便字幕/口型同步。
 */
export const ELEVENLABS_BASE_URL = "https://api.elevenlabs.io";
export const ELEVENLABS_V4_MODEL = "eleven_v4";
const DOC_URL = "https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps";
const TEST = "test/elevenlabs.test.ts";

const OUTPUT_FORMATS = [
  "mp3_22050_32",
  "mp3_44100_32",
  "mp3_44100_64",
  "mp3_44100_96",
  "mp3_44100_128",
  "mp3_44100_192",
  "pcm_16000",
  "pcm_22050",
  "pcm_24000",
  "pcm_44100",
  "ulaw_8000",
];

const ALIGNMENT_SCHEMA = {
  type: ["object", "null"] as ["object", "null"],
  properties: {
    characters: { type: "array", items: { type: "string" } },
    character_start_times_seconds: { type: "array", items: { type: "number" } },
    character_end_times_seconds: { type: "array", items: { type: "number" } },
  },
  additionalProperties: true,
};

export const elevenlabsV4 = defineCapability({
  $schema: CAPABILITY_SCHEMA_URL,
  schemaVersion: 1,
  id: "audio.elevenlabs-v4",
  version: "1",
  status: "stable",
  tags: ["audio", "tts", "elevenlabs"],
  verified: {
    date: "2026-12-03",
    notes:
      "直连 ElevenLabs 官方接口实测通过：eleven_v4（voice_id=CwhRBWXzGAHq8TQ4Fs17，短文本 \"Hello.\"，约 1.16s），确认响应字段为 audio_base64、alignment、normalized_alignment 及 quality_check（可为 null）；免费查询 /v1/models 确认 eleven_v4 已上线。未实测：voice_settings、language_code、output_format 非默认值、长文本与上下文拼接（previous_text/next_text）。",
    evidence: [
      "capabilities/audio.elevenlabs-v4/fixtures/tts.json",
      TEST,
    ],
  },
  description:
    "ElevenLabs V4 语音合成（官方直连，支持 90+ 语言）：通过 /v1/text-to-speech/{voice_id}/with-timestamps 同步返回 Base64 音频（audio_base64）及逐字符起止时间戳，适合配音、口播与字幕/口型对齐。",

  config: {
    BASE_URL: {
      type: "string",
      default: ELEVENLABS_BASE_URL,
      pattern: BASE_URL_PATTERN,
      description: "ElevenLabs API 的 base URL（不带结尾斜杠，默认 https://api.elevenlabs.io）。",
    },
  },

  secrets: {
    ELEVENLABS_API_KEY: { description: "ElevenLabs API Key（通过请求头 xi-api-key 传递）。" },
  },

  input: {
    type: "object",
    required: ["voice_id", "text"],
    properties: {
      voice_id: {
        type: "string",
        minLength: 1,
        pattern: "^[A-Za-z0-9_-]+$",
        description: "目标音色 ID（必填，可由 GET /v1/voices 获取，如 CwhRBWXzGAHq8TQ4Fs17）。",
      },
      text: {
        type: "string",
        minLength: 1,
        description: "要合成为语音的文本内容（必填）。",
      },
      output_format: {
        type: "string",
        enum: OUTPUT_FORMATS,
        description: "音频编码格式（query 参数，官方缺省 mp3_44100_128；高码率 mp3_44100_192 / pcm_44100 需对应订阅档位）。",
      },
      language_code: {
        type: "string",
        pattern: "^[a-z]{2}$",
        description: "可选 ISO 639-1 两位语言码（如 zh、en、ja）。",
      },
      voice_settings: {
        type: "object",
        additionalProperties: false,
        description: "可选音色调节参数。",
        properties: {
          stability: { type: "number", minimum: 0, maximum: 1, description: "稳定性 0–1。" },
          similarity_boost: { type: "number", minimum: 0, maximum: 1, description: "音色相似度 0–1。" },
          style: { type: "number", minimum: 0, maximum: 1, description: "风格夸张度 0–1（eleven_v4 可能不支持，视模型能力）。" },
          use_speaker_boost: { type: "boolean", description: "是否开启人声增强。" },
          speed: { type: "number", minimum: 0.7, maximum: 1.2, description: "语速倍率 0.7–1.2，缺省 1.0。" },
        },
      },
      seed: {
        type: "integer",
        minimum: 0,
        maximum: 4_294_967_295,
        description: "可选随机种子（0–4294967295），用于提升确定性。",
      },
      previous_text: { type: "string", description: "前文上下文（不发音，仅用于衔接韵律）。" },
      next_text: { type: "string", description: "后文上下文（不发音，仅用于衔接韵律）。" },
    },
  },

  output: {
    type: "object",
    required: ["audio_base64"],
    properties: {
      audio_base64: { type: "string", description: "合成音频的 Base64 编码（默认 MP3 44.1kHz 128kbps）。" },
      alignment: ALIGNMENT_SCHEMA,
      normalized_alignment: ALIGNMENT_SCHEMA,
      quality_check: { type: ["object", "null"], additionalProperties: true },
    },
  },

  execution: {
    driver: "http",
    submit: {
      method: "POST",
      url: "{{config.BASE_URL}}/v1/text-to-speech/{{input.voice_id}}/with-timestamps",
      query: {
        output_format: "{{input.output_format?}}",
      },
      headers: { "xi-api-key": "{{secret.ELEVENLABS_API_KEY}}" },
      body: {
        text: "{{input.text}}",
        model_id: ELEVENLABS_V4_MODEL,
        language_code: "{{input.language_code?}}",
        voice_settings: "{{input.voice_settings?}}",
        seed: "{{input.seed?}}",
        previous_text: "{{input.previous_text?}}",
        next_text: "{{input.next_text?}}",
      },
    },
  },

  completion: { mode: "sync" },

  policy: {
    idempotent: false,
    submitTimeoutMs: 120_000,
    deadlineMs: 140_000,
    maxSubmitAttempts: 3,
  },

  rules: [
    {
      text: "使用 /with-timestamps JSON 端点返回 audio_base64 与字级时间戳；voice_id 会拼入 URL 路径，仅允许字母、数字、下划线和连字符（SDK 预检防止路径注入）。",
      fields: ["voice_id"],
      enforcedBy: "sdk",
      verified: "2026-12-03",
      evidence: [DOC_URL, "capabilities/audio.elevenlabs-v4/fixtures/tts.json", TEST],
    },
    {
      text: "根据 /v1/models 元数据，eleven_v4 不支持 style 与 speaker_boost 调节；若传入可能被上游忽略或报错。",
      fields: ["voice_settings"],
      enforcedBy: "upstream",
      verified: "2026-12-03",
      evidence: [DOC_URL],
    },
  ],

  errors: [
    { id: "voice-not-found", match: { regex: "voice_not_found|404" }, hint: "指定的 voice_id 不存在或当前账号无权使用：请通过 GET /v1/voices 确认可用音色 ID。", nextAction: "fix_input" },
    { id: "quota-exceeded", match: { contains: "quota_exceeded" }, hint: "ElevenLabs 字符配额已用尽，请升级套餐或充值。", nextAction: "ask_user", retryable: false },
    { id: "validation-error", match: { status: 422 }, hint: "请求参数校验失败（HTTP 422）：检查 text、language_code 或 voice_settings 取值范围。", nextAction: "fix_input" },
    { id: "rate-limited", match: { status: 429 }, hint: "触发 ElevenLabs 并发或速率限制。SDK 已退避重试，仍失败请稍后再试。", nextAction: "wait" },
    { id: "auth", match: { status: [401, 403] }, hint: "ELEVENLABS_API_KEY 无效、缺少 TTS 权限或账号受限。", nextAction: "ask_user" },
    { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：可能已扣减字符配额，请核对后再用 resolve() 结单。" },
  ],

  "x-billing": {
    paid: true,
    unit: "character",
    notes: ["按输入文本字符数扣减 ElevenLabs 字符额度"],
  },
  "x-model": ELEVENLABS_V4_MODEL,
});

export default elevenlabsV4;
