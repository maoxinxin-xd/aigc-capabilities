<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# video.kling-v3

版本 `1` · 状态 `stable` · 标签 `video` `kling` `kuaishou`

可灵 Kling V3 视频生成（官方直连）：支持文生视频（text）与图生/首尾帧视频（image），时长 3–15 秒，支持 std/pro/master/4k 模式与原生声音（sound）。异步任务；鉴权使用由 AccessKey + SecretKey 按 HS256 签发的短期 JWT（KLING_TOKEN）。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `video.kling-v3#text` | 文生视频（POST /v1/videos/text2video）。 | 无参考图、仅凭提示词生成视频时用；有首帧/首尾帧图时用 image 场景。 | `prompt` | `_endpoint: "text2video"` |
| `video.kling-v3#image` | 图生视频 / 首尾帧（POST /v1/videos/image2video）。 | 指定首帧图（及可选尾帧图 image_tail）生成视频时用。 | `image` | `_endpoint: "image2video"` |

### text

文生视频（POST /v1/videos/text2video）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `negative_prompt` | string |  | 负向提示词（不希望出现的画面元素）。 |
| `duration` | enum: "3" \| "4" \| "5" \| "6" \| "7" \| "8" \| "9" \| "10" \| "11" \| "12" \| "13" \| "14" \| "15" |  | 视频时长（秒，字符串形式 "3"–"15"），缺省 "5"。 |
| `mode` | enum: "std" \| "pro" \| "master" \| "4k" |  | 生成模式：std（标准）、pro（高品质）、master、4k，缺省 std。 |
| `sound` | enum: "on" \| "off" |  | 是否生成原生同步音频："on" 或 "off"。 |
| `cfg_scale` | number |  | 提示词遵循度（0–1，官方缺省 0.5；部分高阶模式不支持调节）。 |
| `camera_control` | object |  | 可选运镜控制配置（透传可灵官方 camera_control 结构）。 |
| `external_task_id` | string |  | 调用方自定义任务 ID（可用于对账去重）。 |
| `callback_url` | string (pattern) |  | 可选任务状态变更回调地址。 |
| `prompt` | string | 是 | 正向提示词（必填，≤2500 字符）。 |
| `aspect_ratio` | enum: "16:9" \| "9:16" \| "1:1" |  | 输出宽高比：16:9 / 9:16 / 1:1，缺省 16:9。 |

示例：

```json
{
  "prompt": "A paper boat gently floating on calm water at sunrise, static camera",
  "duration": "5",
  "aspect_ratio": "16:9",
  "mode": "std",
  "sound": "off"
}
```

### image

图生视频 / 首尾帧（POST /v1/videos/image2video）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `negative_prompt` | string |  | 负向提示词（不希望出现的画面元素）。 |
| `duration` | enum: "3" \| "4" \| "5" \| "6" \| "7" \| "8" \| "9" \| "10" \| "11" \| "12" \| "13" \| "14" \| "15" |  | 视频时长（秒，字符串形式 "3"–"15"），缺省 "5"。 |
| `mode` | enum: "std" \| "pro" \| "master" \| "4k" |  | 生成模式：std（标准）、pro（高品质）、master、4k，缺省 std。 |
| `sound` | enum: "on" \| "off" |  | 是否生成原生同步音频："on" 或 "off"。 |
| `cfg_scale` | number |  | 提示词遵循度（0–1，官方缺省 0.5；部分高阶模式不支持调节）。 |
| `camera_control` | object |  | 可选运镜控制配置（透传可灵官方 camera_control 结构）。 |
| `external_task_id` | string |  | 调用方自定义任务 ID（可用于对账去重）。 |
| `callback_url` | string (pattern) |  | 可选任务状态变更回调地址。 |
| `image` | string | 是 | 首帧图片公网 URL 或纯 Base64（必填）。 |
| `image_tail` | string |  | 可选尾帧图片公网 URL 或纯 Base64。 |
| `prompt` | string |  | 镜头与动作描述（可选，≤2500 字符）。 |

示例：

```json
{
  "image": "https://example.com/first-frame.png",
  "prompt": "镜头缓缓推进，水波轻荡",
  "duration": "5",
  "mode": "std"
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `KLING_TOKEN` | 是 | 可灵 API 的 HS256 JWT Bearer Token（由 AccessKey 作为 iss、SecretKey 作为密钥签发，建议通过函数式 SecretProvider 动态生成）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://api-singapore.klingai.com` | 可灵 API 的 base URL（不带结尾斜杠，默认新加坡节点 https://api-singapore.klingai.com，北京节点可覆盖为 https://api-beijing.klingai.com）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| duration 仅支持 "3"–"15" 秒，mode 仅支持 std/pro/master/4k，aspect_ratio 仅支持 16:9/9:16/1:1，sound 仅支持 on/off（均由 SDK 预检并通过上游 400 探测证实）。 | 字段 duration、mode、sound | SDK（提交时校验） | 2026-12-03 |
| image 场景下不可访问的图片 URL 不会在提交时立即拒收，而是受理后异步变为 failed（task_status_msg 提示获取文件失败，实测 final_unit_deduction 为 0 不扣费）。 | 场景 image；字段 image | 上游（可能计费） | 2026-12-03 |
| KLING_TOKEN 为短期 JWT（约 30 分钟过期），长耗时轮询请使用函数式 SecretProvider 动态签发，避免轮询中途 401。 | 全部 | 仅说明 |  |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `invalid-parameter` | status 400 · contains "1201" | 全部 | `fix_input` | 请求参数非法（code 1201）：检查 duration（3–15）、mode、aspect_ratio 或 sound 取值。 |
| `image-fetch-failed` | contains "tried to get the contents of the file" | 全部 | `fix_input` | 参考图无法下载：确认 image / image_tail URL 公网可访问或改传 Base64。 |
| `content-safety` | regex /1301\|content.*policy\|sensitive\|risk/ | 全部 | `fix_input` | 输入或输出未通过内容安全审核，请修改提示词或参考图后重试。 |
| `insufficient-balance` | regex /1102\|balance\|quota\|resource pack/ | 全部 | `ask_user` 不要重提 | 可灵账户余额或资源包不足：请先在可灵控制台充值/购买资源包。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发可灵并发或频率限制（code 1302/1303）。SDK 已退避重试，仍失败请稍后再试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | KLING_TOKEN 无效或已过期：检查 AccessKey/SecretKey 及 JWT 签发时间（iat/nbf/exp）。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：任务可能已创建并扣费。不要自动重发，请通过列表接口或控制台按 external_task_id 核对后用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连可灵新加坡节点（api-singapore.klingai.com）实测通过：text 场景（kling-v3、3s、16:9、mode=std、sound=off，约 178s 完成，返回 videos[].url 与 final_balance_deduction）；零费用探测确认 duration（3–15）、mode（std/pro/master/4k）、aspect_ratio（16:9/9:16/1:1）、sound（on/off）边界以及 image 场景不可下载图片的异步 failed 行为（不扣费）。未实测：image 场景付费出片、pro/master/4k、sound=on、camera_control。

证据：

- `capabilities/video.kling-v3/fixtures/poll-succeeded.json`
- `capabilities/video.kling-v3/fixtures/poll-failed.json`
- `test/kling.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"unit","notes":["按模式、时长和是否生成声音扣减资源包点数，详见 final_unit_deduction"]}`
- `x-model`：`"kling-v3"`
