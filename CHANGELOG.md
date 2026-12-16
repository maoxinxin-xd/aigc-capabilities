# 更新日志 / Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循 [SemVer](https://semver.org/)（0.x 阶段次版本号可能包含不兼容变更）。

## [0.3.0] — 2026-12-16

### 新增能力 / Added Capabilities

- `image.gemini-nano-banana-2-1`（`gemini-nano-banana-2.1`，`generateContent`，1K/2K/4K，14 种画幅）。依据官方模型页，未做计费实测，状态为 `experimental`。
- 入口新增导出 `geminiNanoBanana21`、`GEMINI_NANO_BANANA_2_1`。

## [0.2.2] — 2026-12-14

### 修复 / Fixed

- 17 个直连能力仅校验核心结果，不再用质量、尺寸、用量、时间戳等附带字段判定失败。图片列表支持 URL 和 Base64，批量响应中部分条目缺失不影响其余有效结果。
- 保留现有请求参数、默认值、场景约束、执行模板和轮询完成条件。未改变错误处理和提交次数。

## [0.2.1] — 2026-12-04

### 改进 / Changed

- 放宽 `peerDependencies` 中 `@miragari/async-exec` 版本范围至 `>=0.3.0 <1.0.0`，无缝兼容 `@miragari/async-exec@0.4.0`（含 `ArtifactHooks` 插件管道与原生 `unknown` 轮询终态），避免与 0.4.x 混装时出现 peer 冲突。

## 0.2.0 — 2026-12-03

### 已实测并升级为 stable / Verified & Promoted to stable

- `image.seedream-5-pro`（version 2）：完成直连实测（文生图 / 图生图 / 图生透明 RGBA / 图层拆分 `size=auto`）与错误目录修正（`Error while downloading`），补齐脱敏固件与回放测试。
- `video.seedance-2-5`、`video.seedance-2-5-flash`（version 2）：完成直连 `text` 场景实测（480p / 4s）与零费用边界探测，补齐脱敏固件与 `invalid-media` 错误规则。

### 新增能力 / Added Capabilities

- **火山方舟 Seedream 5.5**：`image.seedream-5-5`（`doubao-seedream-5-5-261028`，支持 `generate` / `layers` / `rgba`、`4K` 与 `layer_decomposition_options`），已完成官方直连实测并升为 `stable`。
- **OpenAI GPT Image 2.6**：`image.gpt-image-2-6-sunburst`、`image.gpt-image-2-6-flare`（`generate` `/images/generations` + `edit` `/images/edits` JSON），已完成官方直连实测并升为 `stable`。
- **Google Gemini**：`image.gemini-3-pro-image`、`image.gemini-3-1-flash-image`（标准 Gemini `/v1beta/models/<model>:generateContent` 协议 + `x-goog-api-key` 请求头，支持覆盖 `BASE_URL` 走兼容代理），已通过 `baidu_sg` 代理完成文生图与图生图实测并升为 `stable`。
- **阿里云百炼 DashScope**：`image.qwen-image-3-pro`、`image.wan-2-7-image-pro`、`video.wan-2-7-t2v`、`video.wan-2-7-i2v`，全部采用最新 2.7/3.0 模型完成官方直连实测与边界探测并升为 `stable`（`wan2.7-t2v` 采用 `resolution` + `ratio`，`wan2.7-i2v` 采用 `input.media` 首尾帧/音频驱动结构）。
- **可灵 Kling**：`video.kling-v3`（`text` / `image` 场景，支持 HS256 JWT `KLING_TOKEN` 与 3–15 秒、std/pro/master/4k、sound），已完成新加坡节点直连实测并升为 `stable`。
- **MiniMax**：`video.minimax-h3`（海螺 3 `MiniMax-H3`，新版 `/v2/video_generation` + `/v2/query/video_generation/{task_id}` 协议，支持 `text` 与多模态 `content[]` 参考、480P/768P/2K、4–15 秒，轮询直接返回视频 URL），已完成官方直连实测并升为 `stable`。
- **ElevenLabs**：`audio.elevenlabs-v4`（`eleven_v4`，`/with-timestamps` 同步返回 `audio_base64` 与字级时间戳），已完成官方直连实测并升为 `stable`。
- **Tripo3D**：`model3d.tripo-v3-5`（OpenAPI v3 `v3.5-20261108`，`text` / `image` 场景，带进度提取），已完成官方直连实测并升为 `stable`。
- **Suno**：`audio.suno-v6`（SunoAPI.org `V6`，`simple` / `custom` 场景，映射 `data.response.sunoData`），已完成直连实测并升为 `stable`。

## 0.1.0 — 首个版本 / First release

从 [async-exec](https://github.com/maoxinxin-xd/async-exec) 仓库拆出，独立维护、独立发版。需要 `@miragari/async-exec` ≥ 0.3.0。

Split out of the async-exec repository; released on its own. Requires `@miragari/async-exec` ≥ 0.3.0.

### 能力 / Capabilities

- `image.seedream-5-pro`：直连火山方舟官方接口（`ARK_API_KEY`，模型 `doubao-seedream-5-0-pro-260628`），`generate` / `layers` / `rgba` 三个场景，规则与错误目录按官方文档和错误码编写；图层拆分支持 `size=auto`。尚未真实调用验证（`experimental`）。
- `video.seedance-2-5`、`video.seedance-2-5-flash`：直连火山方舟，文生、首帧、首尾帧、全模态参考、视频编辑、视频延长 6 个场景。尚未真实调用验证（`experimental`）。

### 归档 / Archived

- 早期验证 SDK 时经 Cindy LLM 网关的 Seedream 5.0 pro 定义归档为 `archive/image.seedream-5-pro.cindy-gateway/`（`deprecated`，不发布）。它的真实调用固件仍作为回归样本（`test/seedream-gateway.test.ts`）。原来用网关地址、`CINDY_LLM_API_KEY` 或入参 `model: "bytedance-seed/seedream-5-pro"` 的调用方，请改用直连定义，或在 Cindy 插件里使用 async-exec-cindy 的 `image.seedream-5-pro.cindy-media`。
