<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# video.wan-2-7-t2v

版本 `1` · 状态 `stable` · 标签 `video` `wan` `dashscope` `aliyun`

通义万相 2.7 文生视频（阿里云百炼 DashScope 官方直连）：根据提示词生成 720P/1080P、2–15 秒视频，支持 ratio 比例、同步音频与多镜头叙事。异步任务（提交带 X-DashScope-Async: enable，轮询 GET /tasks/{id}）；视频链接 24 小时有效，请及时转存。

## 入参

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `prompt` | string | 是 | 视频画面与运动描述（必填）。 |
| `negative_prompt` | string |  | 反向提示词（可选）。 |
| `audio_url` | string |  | 可选参考音频公网 URL。 |
| `resolution` | enum: "720P" \| "1080P" |  | 输出分辨率档位：720P 或 1080P，缺省 720P。 |
| `ratio` | enum: "16:9" \| "9:16" \| "1:1" \| "4:3" \| "3:4" |  | 画幅比例，缺省 16:9。 |
| `duration` | integer |  | 视频时长 2–15 秒，缺省 5。 |
| `audio` | boolean |  | 是否生成同步音频。 |
| `prompt_extend` | boolean |  | 是否启用智能提示词改写，缺省 true。 |
| `shot_type` | enum: "single" \| "multi" |  | 镜头模式：single（单镜头）或 multi（多镜头叙事，需 prompt_extend=true）。 |
| `watermark` | boolean |  | 是否添加水印，本定义缺省 false。 |
| `seed` | integer |  | 随机种子（0–2147483647）。 |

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
| wan2.7-t2v 使用 resolution（720P/1080P）+ ratio 控制画幅，duration 为 2–15 秒；部分参数错误在 DashScope 异步阶段才会失败，由 SDK 在提交前预检拦截。 | 字段 resolution、ratio、duration | SDK（提交时校验） | 2026-12-03 |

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

直连阿里云百炼实测通过：wan2.7-t2v（resolution=720P、ratio=16:9、duration=5、audio=false、prompt_extend=false，约 84s 完成，usage.SR=720、ratio=16:9）；异步探测确认 duration 范围 2–15 秒。未实测：1080P、其他比例、audio=true、audio_url、shot_type=multi、prompt_extend=true。

证据：

- `capabilities/video.wan-2-7-t2v/fixtures/poll-succeeded.json`
- `test/dashscope.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"second","notes":["按分辨率档位与输出时长计费，详见 usage 字段"]}`
- `x-model`：`"wan2.7-t2v"`
