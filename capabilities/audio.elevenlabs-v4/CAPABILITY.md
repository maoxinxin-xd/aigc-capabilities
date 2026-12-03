<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# audio.elevenlabs-v4

版本 `1` · 状态 `stable` · 标签 `audio` `tts` `elevenlabs`

ElevenLabs V4 语音合成（官方直连，支持 90+ 语言）：通过 /v1/text-to-speech/{voice_id}/with-timestamps 同步返回 Base64 音频（audio_base64）及逐字符起止时间戳，适合配音、口播与字幕/口型对齐。

## 入参

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `voice_id` | string (pattern) | 是 | 目标音色 ID（必填，可由 GET /v1/voices 获取，如 CwhRBWXzGAHq8TQ4Fs17）。 |
| `text` | string | 是 | 要合成为语音的文本内容（必填）。 |
| `output_format` | enum: "mp3_22050_32" \| "mp3_44100_32" \| "mp3_44100_64" \| "mp3_44100_96" \| "mp3_44100_128" \| "mp3_44100_192" \| "pcm_16000" \| "pcm_22050" \| "pcm_24000" \| "pcm_44100" \| "ulaw_8000" |  | 音频编码格式（query 参数，官方缺省 mp3_44100_128；高码率 mp3_44100_192 / pcm_44100 需对应订阅档位）。 |
| `language_code` | string (pattern) |  | 可选 ISO 639-1 两位语言码（如 zh、en、ja）。 |
| `voice_settings` | object |  | 可选音色调节参数。 |
| `seed` | integer |  | 可选随机种子（0–4294967295），用于提升确定性。 |
| `previous_text` | string |  | 前文上下文（不发音，仅用于衔接韵律）。 |
| `next_text` | string |  | 后文上下文（不发音，仅用于衔接韵律）。 |

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `ELEVENLABS_API_KEY` | 是 | ElevenLabs API Key（通过请求头 xi-api-key 传递）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://api.elevenlabs.io` | ElevenLabs API 的 base URL（不带结尾斜杠，默认 https://api.elevenlabs.io）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| 使用 /with-timestamps JSON 端点返回 audio_base64 与字级时间戳；voice_id 会拼入 URL 路径，仅允许字母、数字、下划线和连字符（SDK 预检防止路径注入）。 | 字段 voice_id | SDK（提交时校验） | 2026-12-03 |
| 根据 /v1/models 元数据，eleven_v4 不支持 style 与 speaker_boost 调节；若传入可能被上游忽略或报错。 | 字段 voice_settings | 上游（可能计费） | 2026-12-03 |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `voice-not-found` | regex /voice_not_found\|404/ | 全部 | `fix_input` | 指定的 voice_id 不存在或当前账号无权使用：请通过 GET /v1/voices 确认可用音色 ID。 |
| `quota-exceeded` | contains "quota_exceeded" | 全部 | `ask_user` 不要重提 | ElevenLabs 字符配额已用尽，请升级套餐或充值。 |
| `validation-error` | status 422 | 全部 | `fix_input` | 请求参数校验失败（HTTP 422）：检查 text、language_code 或 voice_settings 取值范围。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发 ElevenLabs 并发或速率限制。SDK 已退避重试，仍失败请稍后再试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | ELEVENLABS_API_KEY 无效、缺少 TTS 权限或账号受限。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：可能已扣减字符配额，请核对后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连 ElevenLabs 官方接口实测通过：eleven_v4（voice_id=CwhRBWXzGAHq8TQ4Fs17，短文本 "Hello."，约 1.16s），确认响应字段为 audio_base64、alignment、normalized_alignment 及 quality_check（可为 null）；免费查询 /v1/models 确认 eleven_v4 已上线。未实测：voice_settings、language_code、output_format 非默认值、长文本与上下文拼接（previous_text/next_text）。

证据：

- `capabilities/audio.elevenlabs-v4/fixtures/tts.json`
- `test/elevenlabs.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"character","notes":["按输入文本字符数扣减 ElevenLabs 字符额度"]}`
- `x-model`：`"eleven_v4"`
