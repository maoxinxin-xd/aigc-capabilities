<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# audio.suno-v6

版本 `1` · 状态 `stable` · 标签 `audio` `music` `suno`

Suno V6 音乐生成（SunoAPI.org 最新旗舰模型）：支持灵感模式（simple）与自定义词曲模式（custom），每次生成通常返回 2 首完整歌曲（含 MP3 链接、封面图与时长）。异步任务：提交后轮询 GET /generate/record-info?taskId={id}；音频链接有时效，请及时转存。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `audio.suno-v6#simple` | 灵感模式（customMode=false）：只需一句话描述主题与氛围，自动写词谱曲。 | 快速生成音乐、不需要自己写歌词或精确指定曲名与风格时用；要自己提供歌词/标题/风格用 custom。 | `prompt` `callBackUrl` | `customMode: false` |
| `audio.suno-v6#custom` | 自定义模式（customMode=true）：显式指定风格（style）、标题（title）与可选歌词（prompt）。 | 需要提供完整歌词、指定曲名与精确曲风标签时用。 | `style` `title` `callBackUrl` | `customMode: true` |

### simple

灵感模式（customMode=false）：只需一句话描述主题与氛围，自动写词谱曲。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `instrumental` | boolean |  | 是否纯音乐（无人声），缺省 false。 |
| `callBackUrl` | string (pattern) | 是 | Webhook 回调地址（上游强制必填；仅使用轮询时可填一个合法的 https:// 占位 URL）。 |
| `negativeTags` | string |  | 要规避的音乐风格标签（可选）。 |
| `vocalGender` | enum: "m" \| "f" |  | 人声性别偏好：m（男声）或 f（女声），仅非纯音乐时生效。 |
| `styleWeight` | number |  | 风格权重 0–1。 |
| `weirdnessConstraint` | number |  | 创意/实验性约束 0–1。 |
| `audioWeight` | number |  | 音频特征权重 0–1。 |
| `prompt` | string | 是 | 音乐主题、氛围与乐器描述（必填，≤500 字符）。 |

示例：

```json
{
  "prompt": "A short calm acoustic piano piece for a rainy morning",
  "instrumental": true,
  "callBackUrl": "https://example.com/suno-callback"
}
```

### custom

自定义模式（customMode=true）：显式指定风格（style）、标题（title）与可选歌词（prompt）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `instrumental` | boolean |  | 是否纯音乐（无人声），缺省 false。 |
| `callBackUrl` | string (pattern) | 是 | Webhook 回调地址（上游强制必填；仅使用轮询时可填一个合法的 https:// 占位 URL）。 |
| `negativeTags` | string |  | 要规避的音乐风格标签（可选）。 |
| `vocalGender` | enum: "m" \| "f" |  | 人声性别偏好：m（男声）或 f（女声），仅非纯音乐时生效。 |
| `styleWeight` | number |  | 风格权重 0–1。 |
| `weirdnessConstraint` | number |  | 创意/实验性约束 0–1。 |
| `audioWeight` | number |  | 音频特征权重 0–1。 |
| `style` | string | 是 | 曲风与配器标签（必填，≤1000 字符）。 |
| `title` | string | 是 | 歌曲标题（必填，≤100 字符）。 |
| `prompt` | string |  | 自定义歌词（instrumental=false 时必填，≤5000 字符；纯音乐时可省）。 |

示例：

```json
{
  "title": "Soft Rain Window",
  "style": "Acoustic piano ballad, gentle, warm",
  "prompt": "[Verse 1]\nRaindrops fall softly on the window glass...",
  "instrumental": false,
  "callBackUrl": "https://example.com/suno-callback"
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `SUNO_API_KEY` | 是 | SunoAPI.org API Key（Bearer token）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://api.sunoapi.org/api/v1` | SunoAPI.org 的 base URL（含 /api/v1，不带结尾斜杠）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| SunoAPI.org 强制要求传 callBackUrl（缺失返回 HTTP 200 + code=400），即使仅走轮询也要传合法 URL；提交阶段业务错误常返回 HTTP 200 且 data=null，SDK 提取不到 taskId 时会落为 status=unknown 并保留 task.debug，不会进入死轮询。 | 字段 callBackUrl | SDK（提交时校验） | 2026-12-03 |
| custom 场景下如果 instrumental=false，歌词 prompt 必填（由上游校验）；纯音乐（instrumental=true）可省略 prompt。 | 场景 custom；字段 prompt、instrumental | 上游（可能计费） |  |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `sensitive-word` | contains "SENSITIVE_WORD" | 全部 | `fix_input` | 提示词或歌词触发敏感词过滤，请修改内容后重试。 |
| `insufficient-credits` | regex /insufficient\|credit\|balance\|429/ | 全部 | `ask_user` | SunoAPI 积分不足或触发限流：请检查账户积分（GET /generate/credit）或稍后重试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | SUNO_API_KEY 无效或过期。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：任务可能已扣积分，请核对后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连 SunoAPI.org 实测通过：simple 场景（instrumental=true、model=V6，约 30s 内完成），实测确认结果曲目数组位于 data.response.sunoData[]（每条含 audio_url、stream_audio_url、image_url、title、tags、duration）；零费用探测确认 callBackUrl 必填且业务报错返回 HTTP 200 + code=400 + data=null。未实测：custom 场景、带人声（instrumental=false）、vocalGender、negativeTags、权重调节。

证据：

- `capabilities/audio.suno-v6/fixtures/poll-succeeded.json`
- `test/suno.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"credit","notes":["按次扣减 SunoAPI 积分，每次生成通常产出 2 首变体"]}`
- `x-model`：`"V6"`
