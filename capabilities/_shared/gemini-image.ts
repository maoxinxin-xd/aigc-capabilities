/**
 * Google Gemini 生图系列（Gemini API 标准协议）的能力定义工厂。
 *
 * 官方文档：
 *   Image Generation  https://ai.google.dev/gemini-api/docs/image-generation
 *   GenerateContent   https://ai.google.dev/api/generate-content
 *   Troubleshooting   https://ai.google.dev/gemini-api/docs/troubleshooting
 *
 * 说明：
 *   - 采用 Gemini Developer API 标准路径（POST /v1beta/models/<model>:generateContent），使用请求头 x-goog-api-key 鉴权
 *     （不把 key 拼在 URL query 中，避免落入代理或服务端访问日志）。
 *   - 经兼容代理调用时只需覆盖 config.BASE_URL（例如兼容 x-goog-api-key 的新加坡加速代理）；若使用 Vertex AI OAuth2，请另走独立通道。
 *   - 文生图与图生图/多图编辑走同一个端点与同一套参数约束，通过 contents[].parts 组合文本与图片，因此不强拆场景。
 */
import { CAPABILITY_SCHEMA_URL, defineCapability, type CapabilityDef, type JsonSchema } from "@miragari/async-exec/core";
import { BASE_URL_PATTERN } from "./ark.js";

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

export const GEMINI_DOCS = {
  image: "https://ai.google.dev/gemini-api/docs/image-generation",
  api: "https://ai.google.dev/api/generate-content",
  errors: "https://ai.google.dev/gemini-api/docs/troubleshooting",
};

const RATIOS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9", "1:4", "4:1", "1:8", "8:1"];

export interface GeminiImageVariant {
  id: string;
  model: string;
  title: string;
  summary: string;
  aspectRatios: string[];
  imageSizes: string[];
  testFile: string;
  verified?: { date: string; notes: string; evidence: string[] };
}

export const GEMINI_3_PRO_IMAGE: GeminiImageVariant = {
  id: "image.gemini-3-pro-image",
  model: "gemini-3-pro-image",
  title: "Gemini 3 Pro Image",
  summary: "旗舰推理生图与多图编辑，支持 1K/2K/4K 高清输出",
  aspectRatios: RATIOS,
  imageSizes: ["1K", "2K", "4K"],
  testFile: "test/gemini-image.test.ts",
  verified: {
    date: "2026-12-03",
    notes:
      "通过 Gemini 兼容代理（baidu_sg /v1beta）实测通过：文生图 1:1 1K（约 16.1s）与 8:1 1K（约 18.2s），响应包含 inlineData、thoughtSignature、usageMetadata 与 modelVersion=gemini-3-pro-image；零费用探测证实 x-goog-api-key 请求头可用、imageSize=512 与非法比例 99:1 均返回 HTTP 400 INVALID_ARGUMENT。未实测：2K/4K 输出、图生图/多图编辑（同系 3.1-flash 已实测）、fileData、systemInstruction 与 safetySettings。",
    evidence: [
      "capabilities/image.gemini-3-pro-image/fixtures/text2image.json",
      "capabilities/image.gemini-3-pro-image/fixtures/error-invalid-argument.json",
      "test/gemini-image.test.ts",
    ],
  },
};

export const GEMINI_3_1_FLASH_IMAGE: GeminiImageVariant = {
  id: "image.gemini-3-1-flash-image",
  model: "gemini-3.1-flash-image",
  title: "Gemini 3.1 Flash Image",
  summary: "高速多模态生图与编辑，支持 512–4K 档位及超宽/超长比例",
  aspectRatios: RATIOS,
  imageSizes: ["512", "1K", "2K", "4K"],
  testFile: "test/gemini-image.test.ts",
  verified: {
    date: "2026-12-03",
    notes:
      "通过 Gemini 兼容代理（baidu_sg /v1beta）实测通过：文生图 1:1 1K（约 7.6s）与图生图 inlineData 1:1 1K（约 8.4s），modelVersion=gemini-3.1-flash-image；零费用探测确认非法比例返回 HTTP 400 INVALID_ARGUMENT。未实测：512/2K/4K 输出、fileData、多轮编辑、systemInstruction 与 safetySettings。",
    evidence: [
      "capabilities/image.gemini-3-1-flash-image/fixtures/text2image.json",
      "capabilities/image.gemini-3-1-flash-image/fixtures/img2img.json",
      "test/gemini-image.test.ts",
    ],
  },
};

const TEXT_PART: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["text"],
  properties: {
    text: { type: "string", minLength: 1, description: "文本提示词或编辑指令。" },
  },
};

const INLINE_DATA_PART: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["inlineData"],
  properties: {
    inlineData: {
      type: "object",
      additionalProperties: false,
      required: ["mimeType", "data"],
      properties: {
        mimeType: {
          type: "string",
          enum: ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"],
          description: "内联参考图的 MIME 类型。",
        },
        data: {
          type: "string",
          minLength: 1,
          description: "纯 Base64 图片数据（不带 data:image/...;base64, 前缀）。",
        },
      },
    },
  },
};

const FILE_DATA_PART: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["fileData"],
  properties: {
    fileData: {
      type: "object",
      additionalProperties: false,
      required: ["mimeType", "fileUri"],
      properties: {
        mimeType: { type: "string", minLength: 1, description: "通过 Gemini Files API 上传或代理支持的文件 MIME 类型。" },
        fileUri: { type: "string", minLength: 1, description: "Gemini Files API 返回的 fileUri（部分代理也接受公网 URL）。" },
      },
    },
  },
};

const CONTENT_ITEM: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["parts"],
  properties: {
    role: { type: "string", enum: ["user", "model"], description: "对话角色，单轮生图/编辑通常为 user（可省）。" },
    parts: {
      type: "array",
      minItems: 1,
      items: { anyOf: [TEXT_PART, INLINE_DATA_PART, FILE_DATA_PART] },
      description: "内容分片：可组合文本（text）、内联 Base64 图片（inlineData）或 Files API 引用（fileData）。",
    },
  },
};

export function geminiImage(v: GeminiImageVariant): CapabilityDef {
  return defineCapability({
    $schema: CAPABILITY_SCHEMA_URL,
    schemaVersion: 1,
    id: v.id,
    version: "1",
    status: v.verified ? "stable" : "experimental",
    tags: ["image", "gemini", "google"],
    ...(v.verified ? { verified: v.verified } : {}),
    description:
      `${v.title}（Google Gemini API 标准协议，${v.summary}）：基于 generateContent 接口完成文生图、图生图与多轮对话编辑。` +
      `支持分辨率档位 ${v.imageSizes.join(" / ")}，同步返回 candidates[].content.parts[].inlineData（Base64）。`,

    config: {
      BASE_URL: {
        type: "string",
        default: GEMINI_BASE_URL,
        pattern: BASE_URL_PATTERN,
        description: "Gemini API 的 base URL（含 /v1beta，不带结尾斜杠）。走兼容代理时覆盖此项。",
      },
    },

    secrets: {
      GEMINI_API_KEY: { description: "Gemini API Key 或兼容代理密钥（通过请求头 x-goog-api-key 传递）。" },
    },

    input: {
      type: "object",
      required: ["contents"],
      properties: {
        contents: {
          type: "array",
          minItems: 1,
          items: CONTENT_ITEM,
          description: "对话内容列表：文生图传 1 条含 text 的记录；图生图/编辑在 parts 中同时传入 inlineData/fileData 与 text。",
        },
        systemInstruction: {
          type: "object",
          additionalProperties: false,
          required: ["parts"],
          description: "可选系统提示词。",
          properties: {
            parts: { type: "array", minItems: 1, items: TEXT_PART },
          },
        },
        generationConfig: {
          type: "object",
          additionalProperties: false,
          description: "生成配置（responseModalities、imageConfig、采样参数等）。",
          default: { responseModalities: ["IMAGE"] },
          properties: {
            responseModalities: {
              type: "array",
              minItems: 1,
              maxItems: 2,
              uniqueItems: true,
              items: { type: "string", enum: ["IMAGE", "TEXT"] },
              default: ["IMAGE"],
              description: "期望输出的模态，生图必须包含 IMAGE；需要模型同时返回说明文字时传 [\"TEXT\", \"IMAGE\"]。",
            },
            imageConfig: {
              type: "object",
              additionalProperties: false,
              description: "出图尺寸与画幅配置。",
              properties: {
                aspectRatio: {
                  type: "string",
                  enum: v.aspectRatios,
                  description: `输出宽高比，可选 ${v.aspectRatios.join(" / ")}。`,
                },
                imageSize: {
                  type: "string",
                  enum: v.imageSizes,
                  description: `输出分辨率档位，可选 ${v.imageSizes.join(" / ")}（官方缺省 1K）。`,
                },
              },
            },
            temperature: { type: "number", minimum: 0, maximum: 2, description: "采样温度 0–2。" },
            topP: { type: "number", minimum: 0, maximum: 1, description: "核采样概率阈值 0–1。" },
            seed: { type: "integer", description: "可选随机种子（用于提升可复现性）。" },
            candidateCount: { type: "integer", minimum: 1, maximum: 4, description: "候选输出数（部分图像模型仅支持 1）。" },
          },
        },
        safetySettings: {
          type: "array",
          description: "可选安全过滤阈值列表（透传官方 SafetySetting 结构）。",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["category", "threshold"],
            properties: {
              category: { type: "string", minLength: 1 },
              threshold: {
                type: "string",
                enum: ["OFF", "BLOCK_NONE", "BLOCK_ONLY_HIGH", "BLOCK_MEDIUM_AND_ABOVE", "BLOCK_LOW_AND_ABOVE"],
              },
            },
          },
        },
      },
    },

    output: {
      type: "object",
      required: ["candidates"],
      properties: {
        candidates: {
          type: "array",
          minItems: 1,
          description: "模型输出候选列表；生成的图片位于 candidates[].content.parts[].inlineData。",
          items: {
            type: "object",
            properties: {
              content: {
                type: "object",
                properties: {
                  role: { type: "string" },
                  parts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        text: { type: "string" },
                        thought: { type: "boolean" },
                        thoughtSignature: { type: "string" },
                        inlineData: {
                          type: "object",
                          properties: {
                            mimeType: { type: "string" },
                            data: { type: "string" },
                          },
                        },
                      },
                      additionalProperties: true,
                    },
                  },
                },
              },
              finishReason: { type: "string" },
            },
            additionalProperties: true,
          },
        },
        usageMetadata: {
          type: "object",
          description: "token 用量统计（计费依据）。",
          properties: {
            promptTokenCount: { type: "integer" },
            candidatesTokenCount: { type: "integer" },
            totalTokenCount: { type: "integer" },
            thoughtsTokenCount: { type: "integer" },
          },
          additionalProperties: true,
        },
        modelVersion: { type: "string" },
        createTime: { type: "string" },
        responseId: { type: "string" },
      },
    },

    execution: {
      driver: "http",
      submit: {
        method: "POST",
        url: `{{config.BASE_URL}}/models/${v.model}:generateContent`,
        headers: { "x-goog-api-key": "{{secret.GEMINI_API_KEY}}" },
        body: {
          contents: "{{input.contents}}",
          systemInstruction: "{{input.systemInstruction?}}",
          generationConfig: "{{input.generationConfig?}}",
          safetySettings: "{{input.safetySettings?}}",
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
        text: "API Key 通过请求头 x-goog-api-key 传递，不拼接在 URL query 中；BASE_URL 默认指向 Google 官方 Gemini Developer API，走兼容代理时可覆盖 BASE_URL。",
        enforcedBy: "sdk",
        verified: "2026-12-03",
        evidence: [GEMINI_DOCS.api, v.testFile],
      },
      {
        text: `imageConfig.aspectRatio 仅允许 ${v.aspectRatios.join(" / ")}，imageConfig.imageSize 仅允许 ${v.imageSizes.join(" / ")}（Pro 实测不支持 512）；inlineData.data 必须是纯 Base64（不带 data:image/...;base64, 前缀）。`,
        fields: ["contents", "generationConfig"],
        enforcedBy: "sdk",
        verified: "2026-12-03",
        evidence: [GEMINI_DOCS.image, "capabilities/image.gemini-3-pro-image/fixtures/error-invalid-argument.json", v.testFile],
      },
      {
        text: "如果触发安全拦截，上游可能仍返回 HTTP 200 但 candidates[0].finishReason 为 SAFETY / IMAGE_SAFETY 且不含 inlineData 图片分片，调用方应检查 finishReason 与 parts。",
        enforcedBy: "upstream",
        evidence: [GEMINI_DOCS.api],
      },
    ],

    errors: [
      { id: "invalid-argument", match: { status: 400, contains: "INVALID_ARGUMENT" }, hint: "请求参数或图片格式/尺寸不合法：检查 contents.parts、inlineData 是否去除了 data URI 前缀，以及 imageConfig 取值。", nextAction: "fix_input" },
      { id: "safety-blocked", match: { regex: "SAFETY|PROHIBITED_CONTENT|IMAGE_SAFETY" }, hint: "输入或输出未通过 Google 内容安全策略。调整提示词或参考图后再试。", nextAction: "fix_input" },
      { id: "model-not-found", match: { status: 404, regex: "NOT_FOUND|model not exist" }, hint: "模型不存在或当前 API 版本/代理节点不可用：检查模型名与 BASE_URL。", nextAction: "ask_user", retryable: false },
      { id: "rate-limited", match: { status: 429 }, hint: "触发 Gemini 配额或速率限制（RESOURCE_EXHAUSTED）。SDK 已退避重试，仍失败请检查配额与计费层级。", nextAction: "wait" },
      { id: "auth", match: { status: [401, 403] }, hint: "GEMINI_API_KEY 无效、受限或当前地域不支持：检查 API Key 及项目权限。", nextAction: "ask_user" },
      { id: "outcome-unknown", match: { status: [500, 502, 503, 504] }, hint: "结果不明：上游可能已经完成生成并计费，不自动重发。请核对用量后用 resolve() 结单。" },
    ],

    "x-billing": {
      paid: true,
      unit: "token",
      notes: ["按输入文本/图像 token、思考 token 与输出图像 token 计费，详见 usageMetadata"],
    },
    "x-model": v.model,
  });
}
