<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# video.wan-2-7-i2v

版本 `1` · 状态 `stable` · 标签 `video` `wan` `dashscope` `aliyun`

通义万相 2.7 图生视频（阿里云百炼 DashScope 官方直连）：通过 input.media 传入首帧（及可选尾帧、驱动音频）生成 720P/1080P、2–15 秒视频。异步任务（提交带 X-DashScope-Async: enable，轮询 GET /tasks/{id}）；视频链接 24 小时有效，请及时转存。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `video.wan-2-7-i2v#first_frame` | 首帧图生视频：提供 1 张首帧图（可选 1 段驱动音频）生成视频。 | 从指定首帧图片起拍生成动态视频时用。 | `media` | — |
| `video.wan-2-7-i2v#first_last_frame` | 首尾帧图生视频：提供首帧图与尾帧图（可选 1 段驱动音频）控制起止画面。 | 需要精准控制视频首帧与尾帧过渡时用。 | `media` | — |

### first_frame

首帧图生视频：提供 1 张首帧图（可选 1 段驱动音频）生成视频。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `media` | array | 是 | 1 个 first_frame 图片，可选追加 1 个 driving_audio。 |
| `prompt` | string |  | 画面运动与镜头描述（可选）。 |
| `negative_prompt` | string |  | 反向提示词（可选）。 |
| `resolution` | enum: "720P" \| "1080P" |  | 输出分辨率档位：720P 或 1080P，缺省 720P（画幅自动跟随首帧图）。 |
| `duration` | integer |  | 视频时长 2–15 秒，缺省 5。 |
| `audio` | boolean |  | 是否生成同步音频。 |
| `prompt_extend` | boolean |  | 是否启用智能提示词改写，缺省 true。 |
| `shot_type` | enum: "single" \| "multi" |  | 镜头模式：single（单镜头）或 multi（多镜头叙事，需 prompt_extend=true）。 |
| `watermark` | boolean |  | 是否添加水印，本定义缺省 false。 |
| `seed` | integer |  | 随机种子（0–2147483647）。 |

检查：

- `count` `media`：first_frame images 1–1 个
- `count` `media`：last_frame images 0–0 个
- `count` `media`：driving_audio clips 0–1 个

示例：

```json
{
  "media": [
    {
      "type": "first_frame",
      "url": "https://example.com/first.png"
    }
  ],
  "prompt": "柔和光晕缓缓流动",
  "resolution": "720P",
  "duration": 5
}
```

### first_last_frame

首尾帧图生视频：提供首帧图与尾帧图（可选 1 段驱动音频）控制起止画面。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `media` | array | 是 | 1 个 first_frame + 1 个 last_frame，可选追加 1 个 driving_audio。 |
| `prompt` | string |  | 画面运动与镜头描述（可选）。 |
| `negative_prompt` | string |  | 反向提示词（可选）。 |
| `resolution` | enum: "720P" \| "1080P" |  | 输出分辨率档位：720P 或 1080P，缺省 720P（画幅自动跟随首帧图）。 |
| `duration` | integer |  | 视频时长 2–15 秒，缺省 5。 |
| `audio` | boolean |  | 是否生成同步音频。 |
| `prompt_extend` | boolean |  | 是否启用智能提示词改写，缺省 true。 |
| `shot_type` | enum: "single" \| "multi" |  | 镜头模式：single（单镜头）或 multi（多镜头叙事，需 prompt_extend=true）。 |
| `watermark` | boolean |  | 是否添加水印，本定义缺省 false。 |
| `seed` | integer |  | 随机种子（0–2147483647）。 |

检查：

- `count` `media`：first_frame images 1–1 个
- `count` `media`：last_frame images 1–1 个
- `count` `media`：driving_audio clips 0–1 个

示例：

```json
{
  "media": [
    {
      "type": "first_frame",
      "url": "https://example.com/first.png"
    },
    {
      "type": "last_frame",
      "url": "https://example.com/last.png"
    }
  ],
  "prompt": "平滑过渡到目标画面",
  "resolution": "720P",
  "duration": 5
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `DASHSCOPE_API_KEY` | 是 | 阿里云百炼 DashScope API Key（Bearer token）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://dashscope.aliyuncs.com/api/v1` | 阿里云百炼 DashScope API 的 base URL（含 /api/v1，不带结尾斜杠）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| wan2.7-i2v 使用 input.media 数组，必须恰好包含 1 个 first_frame，可选最多 1 个 last_frame 和 1 个 driving_audio（由 SDK count 检查拦截）。 | 字段 media | SDK（提交时校验） | 2026-12-03 |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `invalid-image` | regex /URL hostname cannot be resolved\|Failed to download image\|Failed to establish a new connection\|InvalidURL/ | 全部 | `fix_input` | 参考图片或媒体 URL 无法下载：检查链接是否公网可访问、是否过期或域名拼写错误。 |
| `content-safety` | regex /DataInspectionFailed\|InputDataInspectionFailed\|OutputDataInspectionFailed/ | 全部 | `fix_input` | 输入或输出未通过阿里云内容安全审核。修改提示词或参考素材后再试。 |
| `invalid-parameter` | contains "InvalidParameter" | 全部 | `fix_input` | 请求参数不合法：检查 size（使用星号 width*height）、duration、n 或图片格式限制。 |
| `account-overdue` | regex /Arrearage\|AllocationQuota\.FreeTierOnly/ | 全部 | `ask_user` 不要重提 | 阿里云百炼账户欠费或免费额度已用尽：请到控制台充值或开通按量付费。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发百炼限流（Throttling）。SDK 已退避重试，仍失败请稍后再试或提高配额。 |
| `auth` | status 401/403 | 全部 | `ask_user` | DASHSCOPE_API_KEY 无效、过期或无权访问该模型：检查百炼控制台 API Key 与地域（北京/新加坡密钥不通用）。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：任务可能已受理并计费。不要自动重发，请到百炼控制台核对任务状态后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连阿里云百炼实测通过：wan2.7-i2v（input.media=[{type:'first_frame', url: dataUrl}]、resolution=720P、duration=5、audio=false、prompt_extend=false，约 181s 完成，usage.SR=720）；异步探测确认 duration 范围 2–15 秒。未实测：last_frame 首尾帧、driving_audio、1080P、audio=true、shot_type=multi。

证据：

- `capabilities/video.wan-2-7-i2v/fixtures/poll-succeeded.json`
- `test/dashscope.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"second","notes":["按分辨率档位与输出时长计费，详见 usage 字段"]}`
- `x-model`：`"wan2.7-i2v"`
