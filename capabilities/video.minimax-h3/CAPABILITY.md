<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# video.minimax-h3

版本 `1` · 状态 `stable` · 标签 `video` `minimax` `hailuo` `h3`

MiniMax H3（海螺 3，官方 v2 接口直连）：新一代全模态音视频生成，支持文生视频、首帧 / 首尾帧与多模态参考（图片 ≤9、视频 ≤3、音频 ≤3），输出 480P / 768P / 2K、4–15 秒带原生立体声视频。异步任务，查询接口直接返回 MP4 下载链接与用量明细。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `video.minimax-h3#text` | 文生视频：仅用文本提示词（需指定具体画幅比例，不能用 adaptive）。 | 无参考素材、纯文字生视频时用。 | `content` `ratio` | — |
| `video.minimax-h3#first_frame` | 首帧生视频：指定 1 张首帧图 + 文本提示词（画幅跟随首帧，ratio 固定 adaptive）。 | 要求视频从指定第一帧出发时用。 | `content` | `ratio: "adaptive"` |
| `video.minimax-h3#first_last_frame` | 首尾帧生视频：指定首帧图、尾帧图与文本提示词（ratio 固定 adaptive）。 | 需要严格控制开头与结尾画面过渡时用。 | `content` | `ratio: "adaptive"` |
| `video.minimax-h3#reference` | 全模态参考生视频：结合参考图（≤9）、参考视频（≤3）、参考音频（≤3）与提示词。 | 需要参考主体形象、运镜或音色生成视频时用。 | `content` | — |

### text

文生视频：仅用文本提示词（需指定具体画幅比例，不能用 adaptive）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `resolution` | enum: "480P" \| "768P" \| "2K" |  | 输出分辨率档位：480P / 768P / 2K，缺省 768P。 |
| `duration` | integer |  | 视频时长 4–15 秒（整数），缺省 5。 |
| `ratio` | enum: "16:9" \| "4:3" \| "1:1" \| "3:4" \| "9:16" \| "21:9" | 是 | 文生视频必须指定具体比例（不支持 adaptive），缺省 16:9。 |
| `callback_url` | string (pattern) |  | 可选任务状态 Webhook 回调地址。 |
| `content` | array | 是 | 恰好 1 个文本元素。 |

示例：

```json
{
  "content": [
    {
      "type": "text",
      "text": "Soft morning light over a calm ceramic teacup with gentle steam, static camera"
    }
  ],
  "resolution": "768P",
  "duration": 5,
  "ratio": "16:9"
}
```

### first_frame

首帧生视频：指定 1 张首帧图 + 文本提示词（画幅跟随首帧，ratio 固定 adaptive）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `resolution` | enum: "480P" \| "768P" \| "2K" |  | 输出分辨率档位：480P / 768P / 2K，缺省 768P。 |
| `duration` | integer |  | 视频时长 4–15 秒（整数），缺省 5。 |
| `callback_url` | string (pattern) |  | 可选任务状态 Webhook 回调地址。 |
| `content` | array | 是 | 1 个文本提示词 + 1 张 role=first_frame 的首帧图片。 |

检查：

- `count` `content`：text prompts 1–1 个
- `count` `content`：first-frame images 1–1 个

示例：

```json
{
  "content": [
    {
      "type": "text",
      "text": "镜头缓缓推进，微风轻拂树叶"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "https://example.com/first.png"
      },
      "role": "first_frame"
    }
  ],
  "resolution": "768P",
  "duration": 5
}
```

### first_last_frame

首尾帧生视频：指定首帧图、尾帧图与文本提示词（ratio 固定 adaptive）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `resolution` | enum: "480P" \| "768P" \| "2K" |  | 输出分辨率档位：480P / 768P / 2K，缺省 768P。 |
| `duration` | integer |  | 视频时长 4–15 秒（整数），缺省 5。 |
| `callback_url` | string (pattern) |  | 可选任务状态 Webhook 回调地址。 |
| `content` | array | 是 | 1 个文本提示词 + 1 张 first_frame + 1 张 last_frame 图片。 |

检查：

- `count` `content`：text prompts 1–1 个
- `count` `content`：first-frame images 1–1 个
- `count` `content`：last-frame images 1–1 个

示例：

```json
{
  "content": [
    {
      "type": "text",
      "text": "花苞缓缓绽放成盛开的花朵"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "https://example.com/bud.png"
      },
      "role": "first_frame"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "https://example.com/bloom.png"
      },
      "role": "last_frame"
    }
  ],
  "resolution": "768P",
  "duration": 5
}
```

### reference

全模态参考生视频：结合参考图（≤9）、参考视频（≤3）、参考音频（≤3）与提示词。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `resolution` | enum: "480P" \| "768P" \| "2K" |  | 输出分辨率档位：480P / 768P / 2K，缺省 768P。 |
| `duration` | integer |  | 视频时长 4–15 秒（整数），缺省 5。 |
| `ratio` | enum: "16:9" \| "4:3" \| "1:1" \| "3:4" \| "9:16" \| "21:9" \| "adaptive" |  | 画幅比例：16:9 / 4:3 / 1:1 / 3:4 / 9:16 / 21:9 / adaptive。 |
| `callback_url` | string (pattern) |  | 可选任务状态 Webhook 回调地址。 |
| `content` | array | 是 | 1 个文本提示词 + 至少 1 个参考素材（图片 ≤9、视频 ≤3、音频 ≤3）。 |

检查：

- `count` `content`：text prompts 1–1 个
- `count` `content`：reference media 1–∞ 个
- `count` `content`：reference images 0–9 个
- `count` `content`：reference videos 0–3 个
- `count` `content`：reference audios 0–3 个

示例：

```json
{
  "content": [
    {
      "type": "text",
      "text": "@Image1 中的小狗在阳光草地上奔跑"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "https://example.com/dog.png"
      },
      "role": "reference_image"
    }
  ],
  "resolution": "768P",
  "duration": 5,
  "ratio": "16:9"
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `MINIMAX_API_KEY` | 是 | MiniMax API Key（Bearer token）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://api.minimax.io` | MiniMax API 的 base URL（不带结尾斜杠，国际站默认 https://api.minimax.io，国内站可覆盖为 https://api.minimaxi.com）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| MiniMax-H3 必须使用 /v2/video_generation 与 /v2/query/video_generation/{task_id} 端点；duration 为 4–15 秒，resolution 为 480P / 768P / 2K，ratio 允许 16:9 / 4:3 / 1:1 / 3:4 / 9:16 / 21:9 / adaptive（均由 SDK 预检并通过上游 400 探测证实）。 | 字段 duration、resolution、ratio | SDK（提交时校验） | 2026-12-03 |
| 不可访问的参考媒体 URL 在提交时会被受理，随后在异步执行阶段失败（task.status=failed，error.code=2013）。 | 字段 content | 上游（可能计费） | 2026-12-03 |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `invalid-media` | regex /hostname resolution failed\|download.*fail\|invalid.*url/ | 全部 | `fix_input` | 参考图片/视频/音频无法访问：检查 URL 是否公网可达、未过期。 |
| `invalid-params` | contains "2013" | 全部 | `fix_input` | MiniMax v2 参数非法（2013）：检查 content 元素、duration（4–15）、resolution（480P/768P/2K）或 ratio。 |
| `content-safety` | regex /1026\|1027\|sensitive\|risk/ | 全部 | `fix_input` | 提示词或参考素材未通过内容安全审核，请调整后重试。 |
| `insufficient-balance` | regex /1008\|insufficient balance/ | 全部 | `ask_user` 不要重提 | MiniMax 账户余额不足，请先充值。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发 MiniMax 限流或并发上限。SDK 已退避重试，仍失败请稍后再试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | MINIMAX_API_KEY 无效或与站点（api.minimax.io / api.minimaxi.com）不匹配。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：任务可能已受理并计费，请到 MiniMax 控制台核对后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连 MiniMax 官方 v2 接口实测通过：text 场景（480P、4 秒、16:9，约 124s 完成，直接返回 task.content.url 与 usage.total_tokens=65100）；零费用探测证实 /v2/video_generation 的 duration 范围（4–15s）、resolution（480P/768P/2K）、ratio（adaptive/16:9/4:3/1:1/3:4/9:16/21:9）以及不可访问图片 URL 异步 failed（task.error.code=2013）。未实测：first_frame / first_last_frame / reference 付费出片、768P/2K 与 15 秒长视频。

证据：

- `capabilities/video.minimax-h3/fixtures/poll-succeeded.json`
- `capabilities/video.minimax-h3/fixtures/poll-failed.json`
- `test/minimax.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"token","notes":["按分辨率、时长与输入输出 token 计费，详见 usage.total_tokens / total_seconds"]}`
- `x-model`：`"MiniMax-H3"`
