<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# image.qwen-image-3-pro

版本 `1` · 状态 `stable` · 标签 `image` `qwen` `dashscope` `aliyun`

通义千问图像 3.0 Pro（阿里云百炼 DashScope 官方直连）：文生图与图像编辑（通过 messages[].content 组合参考图与指令）。同步返回图片下载链接（24 小时有效，请及时转存）。

## 入参

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `messages` | array | 是 | 单轮用户消息列表（含参考图与提示词）。 |
| `size` | string (pattern) |  | 输出尺寸，格式为 `宽*高`（注意是星号 `*`，如 `1024*1024`、`2048*1536`）。 |
| `n` | integer |  | 生成张数 1–6，缺省 1。 |
| `prompt_extend` | boolean |  | 是否开启智能提示词改写。 |
| `negative_prompt` | string |  | 反向提示词（不希望出现在画面中的内容）。 |
| `watermark` | boolean |  | 是否添加水印，本定义缺省 false。 |
| `seed` | integer |  | 随机种子（0–2147483647）。 |

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `DASHSCOPE_API_KEY` | 是 | 阿里云百炼 DashScope API Key（Bearer token），注意北京与新加坡地域密钥不通用。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://dashscope.aliyuncs.com/api/v1` | 阿里云百炼 DashScope API 的 base URL（含 /api/v1，不带结尾斜杠）。新加坡地域可覆盖为 https://dashscope-intl.aliyuncs.com/api/v1。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| size 必须用星号分隔（width*height，如 1024*1024），不能用 x；n 上限为 6（均已由 SDK 校验并通过上游探测证实）。 | 字段 size、n | SDK（提交时校验） | 2026-12-03 |
| 图生图/编辑时参考图在 content 中的顺序具有语义，建议按引用顺序先放 { image } 再放 { text }。 | 字段 messages | 仅说明 |  |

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

直连阿里云百炼实测通过：文生图（1024*1024、n=1、prompt_extend=false、watermark=false，约 8.6s）；零费用探测确认 parameters.n 上限为 6、size 必须使用星号 width*height、不可下载参考图返回 InvalidParameter + URL hostname cannot be resolved。未实测：图生图/多图编辑付费出图、prompt_extend=true、n>1。

证据：

- `capabilities/image.qwen-image-3-pro/fixtures/text2image.json`
- `capabilities/image.qwen-image-3-pro/fixtures/error-invalid-image.json`
- `test/dashscope.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"image","notes":["按输出图片张数及分辨率档位计费，详见 usage.output_image_count / output_image_type"]}`
- `x-model`：`"qwen-image-3.0-pro"`
