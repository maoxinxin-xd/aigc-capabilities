# aigc-capabilities

[![npm](https://img.shields.io/npm/v/@miragari/aigc-capabilities.svg)](https://www.npmjs.com/package/@miragari/aigc-capabilities)
[![license](https://img.shields.io/npm/l/@miragari/aigc-capabilities.svg)](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/LICENSE)

**AIGC 方向的能力定义**，配合 [@miragari/async-exec](https://github.com/maoxinxin-xd/async-exec)（Schema 驱动的统一异步执行器）使用。
每个定义**直连各家官方接口**，带场景、规则（谁保证、证据）、错误目录与验证状态；提交即得 taskId，由执行器在后台推进到终态。

[English](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/README.en.md)

## 能力

| 能力 id | 是什么 | 场景 | 状态 |
|---|---|---|---|
| `image.seedream-5-pro` | 火山方舟 Seedream 5.0 pro（同步） | `generate` 文生图 / 图生图 / 多图融合 · `layers` 图层拆分 · `rgba` 图生透明 | ✅ 已实测（`stable`） |
| `image.seedream-5-5` | 火山方舟 Seedream 5.5（同步，最新旗舰） | `generate` 文生图 / 图生图 / 4K · `layers` 图层拆分（含细粒度选项） · `rgba` 图生透明 | ✅ 已实测（`stable`） |
| `video.seedance-2-5` | 火山方舟 Seedance 2.5（异步任务） | `text` · `first_frame` · `first_last_frame` · `reference` · `edit` · `extend` | ✅ 已实测（`stable`） |
| `video.seedance-2-5-flash` | 火山方舟 Seedance 2.5 flash（异步任务） | 同上，素材上限与分辨率更低 | ✅ 已实测（`stable`） |
| `image.gpt-image-2-6-sunburst` | OpenAI GPT Image 2.6 Sunburst（同步，高精度） | `generate` 文生图 · `edit` 图生图/蒙版编辑（JSON） | ✅ 已实测（`stable`） |
| `image.gpt-image-2-6-flare` | OpenAI GPT Image 2.6 Flare（同步，高速度） | `generate` 文生图 · `edit` 图生图/蒙版编辑（JSON） | ✅ 已实测（`stable`） |
| `image.gemini-3-pro-image` | Google Gemini 3 Pro Image（同步，支持通过 `BASE_URL` 走兼容代理） | 单一协议（`contents` 支持文生图/图生图） | ✅ 已实测（`stable`） |
| `image.gemini-3-1-flash-image` | Google Gemini 3.1 Flash Image（同步，支持通过 `BASE_URL` 走兼容代理） | 同上，支持 512–4K 与超宽/超长比例 | ✅ 已实测（`stable`） |
| `image.gemini-nano-banana-2-1` | Google Gemini Nano Banana 2.1（同步，支持通过 `BASE_URL` 走兼容代理） | 同上，1K–4K 与超宽/超长比例 | 🧪 未实测（`experimental`） |
| `image.qwen-image-3-pro` | 阿里云百炼通义千问图像 3.0 Pro（同步） | 单一协议（`messages` 支持文生图/图生图） | ✅ 已实测（`stable`） |
| `image.wan-2-7-image-pro` | 阿里云百炼通义万相 2.7 Image Pro（同步） | 单一协议（`messages` 支持文生图/多图参考/思考模式） | ✅ 已实测（`stable`） |
| `video.wan-2-7-t2v` | 阿里云百炼通义万相 2.7 文生视频（异步任务） | 单一协议（720P/1080P，`ratio` 比例，2–15 秒，可选音频） | ✅ 已实测（`stable`） |
| `video.wan-2-7-i2v` | 阿里云百炼通义万相 2.7 图生视频（异步任务） | `first_frame` 首帧 · `first_last_frame` 首尾帧（可选音频驱动，720P/1080P，2–15 秒） | ✅ 已实测（`stable`） |
| `video.kling-v3` | 可灵 Kling V3 视频生成（异步任务，HS256 JWT） | `text` 文生视频 · `image` 图生/首尾帧视频（3–15 秒） | ✅ 已实测（`stable`） |
| `video.minimax-h3` | MiniMax H3 / 海螺 3 视频生成（异步任务，v2 协议） | `text` · `first_frame` · `first_last_frame` · `reference`（480P/768P/2K，4–15 秒） | ✅ 已实测（`stable`） |
| `audio.elevenlabs-v4` | ElevenLabs V4 语音合成（同步 JSON + 时间戳） | 单一协议（Base64 音频 + 逐字符起止时间） | ✅ 已实测（`stable`） |
| `model3d.tripo-v3-5` | Tripo3D v3.5 模型生成（异步任务，带进度） | `text` 文生 3D · `image` 图生 3D（PBR GLB） | ✅ 已实测（`stable`） |
| `audio.suno-v6` | Suno V6 音乐生成（异步任务，SunoAPI.org） | `simple` 灵感模式 · `custom` 自定义词曲模式 | ✅ 已实测（`stable`） |

每个能力的字段、规则与错误目录见各自目录下的 `CAPABILITY.md`（由定义生成）。🧪 表示 `status: experimental`：真实调用验证通过后改为 `stable` 并补上 `verified`。

## 安装与使用

```bash
npm install @miragari/async-exec @miragari/aigc-capabilities
```

```ts
import { createExecutor, envSecrets, MemoryStore } from "@miragari/async-exec";
import { capabilities } from "@miragari/aigc-capabilities";

// 密钥只从环境变量读取（如 ARK_API_KEY），不写进任何文件
const executor = await createExecutor({ store: new MemoryStore(), secrets: envSecrets() }, capabilities);

const { taskId } = await executor.submit("image.seedream-5-pro#generate", { prompt: "一只戴红围巾的橘猫", size: "2K" });
const task = await executor.wait(taskId);
```

- 只想要其中一个：`import { seedream5Pro } from "@miragari/aigc-capabilities"`。
- 不用 TS / 其他语言：JSON 定义随包发布，路径是 `@miragari/aigc-capabilities/capabilities/<id>/capability.json`（Node 里可用 `registerFile` 注册）。
- 走网关或其他地域：用部署配置覆盖 `BASE_URL`，如 `createExecutor({ config: { BASE_URL: "https://…/api/v3" }, … })`。
- 本包入口只依赖 `@miragari/async-exec/core`，可在浏览器 / 插件沙箱里使用。

## 维护原则

- **直连各家官方接口**。网关、代理、宿主通道是另一种执行方式，写成另外的能力 id（例如经 Cindy 插件宿主的定义在 [async-exec-cindy](https://github.com/maoxinxin-xd/async-exec-cindy)）。
- **模型版本是不同的能力 id**（`image.seedream-5-pro` 与以后的 `image.seedream-5-5`），同一模型的不同用法只有字段规则不同时才拆场景。
- **规则要有证据**：官方文档链接、本仓库的测试，或脱敏后的真实响应；`npm run validate` 会检查证据路径都存在。
- **会产生费用的真实调用先征得同意**；密钥只经环境变量传入。

`archive/` 里是不再维护的定义（如早期经 Cindy LLM 网关验证 SDK 时的 Seedream 5.0 pro），保留它们的真实调用固件作为回归样本，不随 npm 包发布。

## 开发

```bash
npm test                     # 测试（上游用本地模拟，不联网）
npm run validate             # 校验全部定义：元 Schema、模板、场景、示例、证据路径
npm run capabilities:build   # capability.ts → capability.json / CAPABILITY.md
npm run capabilities:check   # 生成物是否过期
npm run cap -- dry-run capabilities/image.seedream-5-pro --scenario layers   # 看实际会发出的请求，不发送
ARK_API_KEY=… npm run live:seedream-pro   # 真实调用（会产生费用）
```

在本仓库工作的 Agent 先看 [AGENTS.md](AGENTS.md)。

## 许可证

MIT
