<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# image.seedream-5-5

版本 `1` · 状态 `stable` · 标签 `image` `seedream` `volcengine`

Seedream 5.5（火山方舟，直连官方接口，最新旗舰生图）：文生图、图生图/多图（≤10 张）融合、图层拆分（支持 5.5 专属 layer_decomposition_options 精细控制最大层数与文字识别）与图生透明 RGBA。同步返回；图片链接 24 小时有效，请及时转存。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `image.seedream-5-5#generate` | 图片生成：文生图、单图生图、多图（最多 10 张）融合。 | 凭文字生成新图或基于 1–10 张参考图重绘/融合时用；图层拆分用 layers，透明背景输出用 rgba。 | `prompt` | — |
| `image.seedream-5-5#layers` | 图层拆分：把一张图拆成底图 + 多个透明 PNG 图层，支持 5.5 专属 layer_decomposition_options。 | 需要把现成图片拆成可编辑独立图层，并按需控制最大图层数或文字识别时用。 | `image` | `layer_decomposition: true` |
| `image.seedream-5-5#rgba` | 图生透明：输出带透明通道的 PNG（RGBA）。 | 需要透明背景素材（贴纸、图标、抠图主体）时用。 | `prompt` `image` | `background: "transparent"` |

### generate

图片生成：文生图、单图生图、多图（最多 10 张）融合。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `optimize_prompt_options` | object |  | 提示词优化配置。 |
| `response_format` | enum: "url" \| "b64_json" |  | url（缺省，24 小时有效）或 b64_json。 |
| `watermark` | boolean |  | 是否在右下角加“AI 生成”水印，本定义缺省 false。 |
| `safety_identifier` | string (pattern) |  | 终端用户固定标识（≤64 个可见 ASCII 字符，建议传哈希值）。 |
| `prompt` | string | 是 | 提示词（必填）。 |
| `image` | string \| array |  | 参考图（公网 URL 或 data URL），最多 10 张；不传即文生图。 |
| `size` | string (pattern) |  | 输出尺寸：档位 1K / 1.5K / 2K / 4K 或 宽x高 像素。 |
| `output_format` | enum: "png" \| "jpeg" |  | 输出格式，缺省 jpeg。 |

检查：

- `pixelArea` `size`：像素 921600–16777216，宽高比 0.0625–16

示例：

```json
{
  "prompt": "一只极简风格的陶瓷小猫摆件放在木桌上，柔和自然光",
  "size": "2K"
}
```

### layers

图层拆分：把一张图拆成底图 + 多个透明 PNG 图层，支持 5.5 专属 layer_decomposition_options。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `optimize_prompt_options` | object |  | 提示词优化配置。 |
| `response_format` | enum: "url" \| "b64_json" |  | url（缺省，24 小时有效）或 b64_json。 |
| `watermark` | boolean |  | 是否在右下角加“AI 生成”水印，本定义缺省 false。 |
| `safety_identifier` | string (pattern) |  | 终端用户固定标识（≤64 个可见 ASCII 字符，建议传哈希值）。 |
| `prompt` | string |  | 可选拆分元素说明。 |
| `image` | string \| array | 是 | 必须恰好 1 张输入图（png/jpeg）。 |
| `size` | enum: "1K" \| "1.5K" \| "2K" \| "4K" \| "auto" |  | 档位 1K / 1.5K / 2K / 4K 或 auto（缺省）。 |
| `output_format` | enum: "png" \| "jpeg" |  | 底图格式，缺省 jpeg；图层恒为 png。 |
| `layer_decomposition_options` | object |  | Seedream 5.5 专属图层拆分选项。 |

示例：

```json
{
  "image": "https://example.com/poster.png",
  "prompt": "把标题文字、主体人物和背景拆成独立图层",
  "size": "auto",
  "layer_decomposition_options": {
    "max_images": 20,
    "text_recognition": true
  }
}
```

### rgba

图生透明：输出带透明通道的 PNG（RGBA）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `optimize_prompt_options` | object |  | 提示词优化配置。 |
| `response_format` | enum: "url" \| "b64_json" |  | url（缺省，24 小时有效）或 b64_json。 |
| `watermark` | boolean |  | 是否在右下角加“AI 生成”水印，本定义缺省 false。 |
| `safety_identifier` | string (pattern) |  | 终端用户固定标识（≤64 个可见 ASCII 字符，建议传哈希值）。 |
| `prompt` | string | 是 | 提示词（必填）。 |
| `image` | string \| array | 是 | 必须恰好 1 张带透明通道的输入图。 |
| `size` | string (pattern) |  | 输出尺寸档位或 宽x高 像素。 |
| `output_format` | enum: "png" |  | 透明输出仅支持 png。 |

检查：

- `pixelArea` `size`：像素 921600–16777216，宽高比 0.0625–16

示例：

```json
{
  "prompt": "把这个红色圆形变成发光玻璃球，保持透明背景",
  "image": "https://example.com/rgba.png",
  "size": "1K"
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `ARK_API_KEY` | 是 | 火山方舟 API Key：方舟控制台 → API Key 管理。账号需先开通 Seedream 5.5。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://ark.cn-beijing.volces.com/api/v3` | 方舟 API 的 base URL（含 /api/v3，不带结尾斜杠）。走网关或其他地域时覆盖。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| Seedream 5.5 支持 layer_decomposition_options（仅 layers 场景），不支持 4.0 的组图（sequential_image_generation*）与流式（stream）。 | 全部 | SDK（提交时校验） | 2026-12-03 |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `real-person` | contains "PrivacyInformation" | 全部 | `fix_input` | 输入图片可能包含真人，平台不接受。 |
| `sensitive-content` | regex /SensitiveContentDetected\|RiskDetection/ | 全部 | `fix_input` | 输入或输出未通过内容安全审核，请修改提示词或参考图。 |
| `invalid-image` | regex /InvalidImageURL\|Error while downloading\|resource download failed/ | 全部 | `fix_input` | 参考图无法下载或格式错误。 |
| `model-not-open` | contains "ModelNotOpen" | 全部 | `ask_user` 不要重提 | 当前账号未开通 Seedream 5.5，请先到方舟控制台开通。 |
| `account-overdue` | contains "AccountOverdueError" | 全部 | `ask_user` 不要重提 | 火山引擎账号欠费，请充值后再试。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发方舟限流（IPM）。SDK 已退避重试，仍失败请稍后再试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | ARK_API_KEY 无效或无权访问。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：上游可能已出图并计费，请核对后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连火山方舟实测通过：generate 文生图（1K png，1248x832，约 12.9s，output_tokens=4056）；零费用探测确认不可访问参考图 URL 返回 InvalidParameter + Error while downloading。未实测：图生图/多图融合、layers（含 layer_decomposition_options）、rgba 与 4K。

证据：

- `capabilities/image.seedream-5-5/fixtures/text2image.json`
- `test/seedream-5-5.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"image","notes":["按成功生成的图片张数计费，usage.output_tokens = Σ(宽×高)/256"]}`
- `x-model`：`"doubao-seedream-5-5-261028"`
