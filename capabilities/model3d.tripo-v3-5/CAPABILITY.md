<!-- 由 async-exec build 从能力定义生成，请勿手改；改定义后重新运行 async-exec build -->

# model3d.tripo-v3-5

版本 `1` · 状态 `stable` · 标签 `model3d` `3d` `tripo3d`

Tripo3D v3.5（OpenAPI v3 官方直连）：支持文生 3D（text）与图生 3D（image），生成带 PBR 材质的 GLB 模型及渲染预览图。异步任务（带 0–100 进度）；模型下载链接通常 5 分钟内有效（服务端保留 7 天），请及时转存。

## 场景

| 地址 | 说明 | 何时用 | 必填 | 固定值 |
|---|---|---|---|---|
| `model3d.tripo-v3-5#text` | 文生 3D（POST /generation/text-to-model）。 | 没有参考图、凭文字描述生成 3D 模型时用；有参考图时用 image 场景。 | `prompt` | `_endpoint: "text-to-model"` |
| `model3d.tripo-v3-5#image` | 图生 3D（POST /generation/image-to-model）。 | 基于单张参考图片（PNG/JPG/WebP）重建 3D 模型时用。 | `file` | `_endpoint: "image-to-model"` |

### text

文生 3D（POST /generation/text-to-model）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `texture` | boolean |  | 是否生成贴图，缺省 true。 |
| `pbr` | boolean |  | 是否生成 PBR 材质（金属度/粗糙度/法线），缺省 true。 |
| `texture_quality` | enum: "fast" \| "standard" \| "detailed" \| "extreme" |  | 贴图质量档位：fast / standard / detailed / extreme。 |
| `geometry_quality` | enum: "standard" \| "detailed" |  | 几何网格精细度：standard 或 detailed。 |
| `face_limit` | integer |  | 可选最大三角面数限制。 |
| `texture_alignment` | enum: "original_image" \| "geometry" |  | 贴图对齐方式：original_image（优先贴合原图）或 geometry（优先贴合几何结构）。 |
| `negative_prompt` | string |  | 负向提示词（可选）。 |
| `model_seed` | integer |  | 几何生成随机种子（可选）。 |
| `texture_seed` | integer |  | 贴图生成随机种子（可选）。 |
| `prompt` | string | 是 | 3D 模型文字描述（必填，≤1024 字符）。 |

示例：

```json
{
  "prompt": "A minimalist wooden cube stool",
  "texture": true,
  "pbr": true,
  "texture_quality": "standard"
}
```

### image

图生 3D（POST /generation/image-to-model）。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `texture` | boolean |  | 是否生成贴图，缺省 true。 |
| `pbr` | boolean |  | 是否生成 PBR 材质（金属度/粗糙度/法线），缺省 true。 |
| `texture_quality` | enum: "fast" \| "standard" \| "detailed" \| "extreme" |  | 贴图质量档位：fast / standard / detailed / extreme。 |
| `geometry_quality` | enum: "standard" \| "detailed" |  | 几何网格精细度：standard 或 detailed。 |
| `face_limit` | integer |  | 可选最大三角面数限制。 |
| `texture_alignment` | enum: "original_image" \| "geometry" |  | 贴图对齐方式：original_image（优先贴合原图）或 geometry（优先贴合几何结构）。 |
| `negative_prompt` | string |  | 负向提示词（可选）。 |
| `model_seed` | integer |  | 几何生成随机种子（可选）。 |
| `texture_seed` | integer |  | 贴图生成随机种子（可选）。 |
| `file` | object | 是 | 参考图片对象：传公网 URL（{ url }）或先上传取得的 file_token（{ file_token, type }）。 |

示例：

```json
{
  "file": {
    "url": "https://example.com/chair.png"
  },
  "texture": true,
  "pbr": true,
  "texture_quality": "standard"
}
```

## 密钥

值永远不在定义里，只在发请求时从 SecretProvider 取。

| 名称 | 必填 | 说明 |
|---|---|---|
| `TRIPO_API_KEY` | 是 | Tripo3D API Key（Bearer token，tsk_ 开头）。 |

## 部署配置

| 名称 | 类型 | 缺省 | 说明 |
|---|---|---|---|
| `BASE_URL` | string | `https://openapi.tripo3d.com/v3` | Tripo OpenAPI v3 的 base URL（含 /v3，不带结尾斜杠；中国站默认 https://openapi.tripo3d.com/v3，国际站可覆盖为 https://openapi.tripo3d.ai/v3）。 |

## 规则

| 规则 | 范围 | 谁保证 | 验证 |
|---|---|---|---|
| Tripo OpenAPI v2 已退役，本定义直连 v3 接口（/v3/generation/text-to-model、/v3/generation/image-to-model 与 /v3/tasks/{id}）；texture_quality 仅允许 fast / standard / detailed / extreme（已由 SDK 校验并通过上游探测证实）。 | 字段 texture_quality | SDK（提交时校验） | 2026-12-03 |
| 生成的 model_url 签名链接通常仅 5 分钟有效，拿到结果后需立即下载或转存到自有对象存储。 | 全部 | 上游（可能计费） |  |

## 错误目录

错误目录只做说明，不改变错误码、状态与重试逻辑。按声明顺序匹配，第一个命中的生效。

| id | 匹配 | 范围 | 建议动作 | 说明 |
|---|---|---|---|---|
| `invalid-image` | contains "input image URL is not accessible" | 全部 | `fix_input` | 参考图片无法访问：确认 file.url 公网可达，或改用 Tripo 上传接口取得 file_token。 |
| `invalid-parameter` | status 400 · contains "1004" | 全部 | `fix_input` | 请求参数不合法（code 1004）：检查 prompt、file、texture_quality 或 face_limit。 |
| `insufficient-credits` | regex /2010\|insufficient.*credit\|balance/ | 全部 | `ask_user` 不要重提 | Tripo3D 账户积分不足，请先充值。 |
| `content-policy` | regex /banned\|moderation\|content.*policy/ | 全部 | `fix_input` | 输入内容未通过安全审核，请修改提示词或参考图。 |
| `rate-limited` | status 429 | 全部 | `wait` | 触发 Tripo3D 限流或并发上限。SDK 已退避重试，仍失败请稍后再试。 |
| `auth` | status 401/403 | 全部 | `ask_user` | TRIPO_API_KEY 无效或与站点（.com / .ai）不匹配。 |
| `outcome-unknown` | status 500/502/503/504 | 全部 |  | 结果不明：任务可能已冻结积分并排队执行，请核对后再用 resolve() 结单。 |

## 验证状态

最近验证：**2026-12-03**

直连 Tripo OpenAPI v3（openapi.tripo3d.com/v3）实测通过：text 场景（v3.5-20261108、texture=true、pbr=true、texture_quality=fast，约 183s 完成，credits_consumed=20），轮询返回 progress 0–100 及 output.model_url / rendered_image_url / generated_image_url；零费用探测确认 texture_quality 允许 fast/standard/detailed/extreme、image 场景不可访问 URL 返回 HTTP 400 code=1004。未实测：image 场景付费生成、face_limit、geometry_quality、standard/detailed/extreme 贴图档位。

证据：

- `capabilities/model3d.tripo-v3-5/fixtures/poll-succeeded.json`
- `test/tripo.test.ts`

## 自定义字段（`x-`）

由开发者自行定义，SDK 原样保留、不解释。

- `x-billing`：`{"paid":true,"unit":"credit","notes":["按模型版本与贴图档位消耗积分，失败任务冻结积分自动退回"]}`
- `x-model`：`"v3.5-20261108"`
