<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# image.wan-2-7-image-pro

版本 `1` · 状态 `stable` · 标签 `image` `wan` `dashscope` `aliyun`

通义万相 2.7 Image Pro（阿里云百炼 DashScope 官方直连）：支持文生图、多图参考编辑与思考模式（thinking_mode），支持 1K/2K/4K 档位或 width*height 尺寸。同步返回图片下载链接（24 小时有效，请及时转存）。

## 入参

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `messages` | array | 是 | 单轮用户消息列表（含提示词与可选参考图）。 |
| `size` | string (pattern) |  | 输出尺寸：档位 `1K` / `2K` / `4K`，或 `宽*高`（星号分隔，如 `2048*2048`）。 |
| `n` | integer |  | 生成张数 1–4，缺省 1。 |
| `thinking_mode` | boolean |  | 是否开启推理思考模式（提升复杂指令理解，耗时略增）。 |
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
| size 支持档位 1K / 2K / 4K 或星号分隔的 width*height（不能使用 x）。实测 1K 输出 1024*1024。 | 字段 size | SDK（提交时校验） | 2026-12-03 |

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

直连阿里云百炼实测通过：文生图（size=1K，实际输出 1024*1024、n=1、watermark=false，约 19.9s）；零费用探测确认非法 size 返回 InvalidParameter、不可下载参考图返回 InvalidParameter + Failed to download image。未实测：图生图/多图参考付费出图、thinking_mode=true、2K/4K 及自定义 width*height、n>1。

证据：

- `capabilities/image.wan-2-7-image-pro/fixtures/text2image.json`
- `capabilities/image.wan-2-7-image-pro/fixtures/error-invalid-image.json`
- `test/dashscope.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"image","notes":["按张计费，详见 usage.image_count 与 usage.size"]}`
- `x-model`：`"wan2.7-image-pro"`
