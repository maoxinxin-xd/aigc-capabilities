<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# image.gemini-3-pro-image

版本 `1` · 状态 `stable` · 标签 `image` `gemini` `google`

Gemini 3 Pro Image（Google Gemini API 标准协议，旗舰推理生图与多图编辑，支持 1K/2K/4K 高清输出）：基于 generateContent 接口完成文生图、图生图与多轮对话编辑。支持分辨率档位 1K / 2K / 4K，同步返回 candidates[].content.parts[].inlineData（Base64）。

## 入参

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `contents` | array | 是 | 对话内容列表：文生图传 1 条含 text 的记录；图生图/编辑在 parts 中同时传入 inlineData/fileData 与 text。 |
| `systemInstruction` | object |  | 可选系统提示词。 |
| `generationConfig` | object |  | 生成配置（responseModalities、imageConfig、采样参数等）。 |
| `safetySettings` | array |  | 可选安全过滤阈值列表（透传官方 SafetySetting 结构）。 |

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `GEMINI_API_KEY` | 是 | Gemini API Key 或兼容代理密钥（通过请求头 x-goog-api-key 传递）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://generativelanguage.googleapis.com/v1beta` | Gemini API 的 base URL（含 /v1beta，不带结尾斜杠）。走兼容代理时覆盖此项。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| API Key 通过请求头 x-goog-api-key 传递，不拼接在 URL query 中；BASE_URL 默认指向 Google 官方 Gemini Developer API，走兼容代理时可覆盖 BASE_URL。 | 全部 | SDK（提交时校验） | 2026-12-03 |
| imageConfig.aspectRatio 仅允许 1:1 / 2:3 / 3:2 / 3:4 / 4:3 / 4:5 / 5:4 / 9:16 / 16:9 / 21:9 / 1:4 / 4:1 / 1:8 / 8:1，imageConfig.imageSize 仅允许 1K / 2K / 4K（Pro 实测不支持 512）；inlineData.data 必须是纯 Base64（不带 data:image/...;base64, 前缀）。 | 字段 contents、generationConfig | SDK（提交时校验） | 2026-12-03 |
| 如果触发安全拦截，上游可能仍返回 HTTP 200 但 candidates[0].finishReason 为 SAFETY / IMAGE_SAFETY 且不含 inlineData 图片分片，调用方应检查 finishReason 与 parts。 | 全部 | 上游（可能计费） |  |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `invalid-argument` | status 400 · contains "INVALID_ARGUMENT" | 全部 | `fix_input` | 请求参数或图片格式/尺寸不合法：检查 contents.parts、inlineData 是否去除了 data URI 前缀，以及 imageConfig 取值。 |
| `safety-blocked` | regex /SAFETY\|PROHIBITED_CONTENT\|IMAGE_SAFETY/ | 全部 | `fix_input` | 输入或输出未通过 Google 内容安全策略。调整提示词或参考图后再试。 |
| `model-not-found` | status 404 · regex /NOT_FOUND\|model not exist/ | 全部 | `ask_user` 不要重提 | 模型不存在或当前 API 版本/代理节点不可用：检查模型名与 BASE_URL。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发 Gemini 配额或速率限制（RESOURCE_EXHAUSTED）。SDK 已退避重试，仍失败请检查配额与计费层级。 |
| `auth` | status 401/403 | 全部 | `ask_user` | GEMINI_API_KEY 无效、受限或当前地域不支持：检查 API Key 及项目权限。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：上游可能已经完成生成并计费，不自动重发。请核对用量后用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

通过 Gemini 兼容代理（baidu_sg /v1beta）实测通过：文生图 1:1 1K（约 16.1s）与 8:1 1K（约 18.2s），响应包含 inlineData、thoughtSignature、usageMetadata 与 modelVersion=gemini-3-pro-image；零费用探测证实 x-goog-api-key 请求头可用、imageSize=512 与非法比例 99:1 均返回 HTTP 400 INVALID_ARGUMENT。未实测：2K/4K 输出、图生图/多图编辑（同系 3.1-flash 已实测）、fileData、systemInstruction 与 safetySettings。

证据：

- `capabilities/image.gemini-3-pro-image/fixtures/text2image.json`
- `capabilities/image.gemini-3-pro-image/fixtures/error-invalid-argument.json`
- `test/gemini-image.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"token","notes":["按输入文本/图像 token、思考 token 与输出图像 token 计费，详见 usageMetadata"]}`
- `x-model`：`"gemini-3-pro-image"`
