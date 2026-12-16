# capabilities/

一个能力一个目录。字段含义、场景、规则与错误目录的写法见 SDK 的 [能力定义规范](https://github.com/maoxinxin-xd/async-exec/blob/main/docs/SCHEMA.md)。

| 目录 | 能力 | 状态 |
|---|---|---|
| [`image.seedream-5-pro/`](image.seedream-5-pro/) | Seedream 5.0 pro（火山方舟直连）：文生图 / 图生图 / 多图融合 / 图层拆分 / 图生透明 | ✅ 已实测（`stable` v2） |
| [`image.seedream-5-5/`](image.seedream-5-5/) | Seedream 5.5（火山方舟直连）：最新旗舰文生图 / 图生图 / 4K / 图层拆分选项 / 图生透明 | ✅ 已实测（`stable` v1） |
| [`video.seedance-2-5/`](video.seedance-2-5/) | Seedance 2.5（火山方舟直连）：文生 / 首帧 / 首尾帧 / 全模态参考 / 视频编辑 / 视频延长 | ✅ 已实测（`stable` v2） |
| [`video.seedance-2-5-flash/`](video.seedance-2-5-flash/) | Seedance 2.5 flash（火山方舟直连）：同上，素材上限与分辨率更低 | ✅ 已实测（`stable` v2） |
| [`image.gpt-image-2-6-sunburst/`](image.gpt-image-2-6-sunburst/) | OpenAI GPT Image 2.6 Sunburst（官方直连）：文生图 / JSON 图生图编辑（高精度） | ✅ 已实测（`stable` v1） |
| [`image.gpt-image-2-6-flare/`](image.gpt-image-2-6-flare/) | OpenAI GPT Image 2.6 Flare（官方直连）：文生图 / JSON 图生图编辑（高速度） | ✅ 已实测（`stable` v1） |
| [`image.gemini-3-pro-image/`](image.gemini-3-pro-image/) | Google Gemini 3 Pro Image（Gemini API 标准协议）：文生图 / 图生图编辑 | ✅ 已实测（`stable` v1） |
| [`image.gemini-3-1-flash-image/`](image.gemini-3-1-flash-image/) | Google Gemini 3.1 Flash Image（Gemini API 标准协议）：快速生图 / 扩展宽长比 | ✅ 已实测（`stable` v1） |
| [`image.gemini-nano-banana-2-1/`](image.gemini-nano-banana-2-1/) | Google Gemini Nano Banana 2.1（Gemini API 标准协议）：生图 / 多图编辑 | 🧪 未实测（`experimental` v2） |
| [`image.qwen-image-3-pro/`](image.qwen-image-3-pro/) | 阿里云百炼通义千问图像 3.0 Pro（DashScope 直连）：文生图 / 图生图编辑 | ✅ 已实测（`stable` v1） |
| [`image.wan-2-7-image-pro/`](image.wan-2-7-image-pro/) | 阿里云百炼通义万相 2.7 Image Pro（DashScope 直连）：文生图 / 多图参考 / 思考模式 | ✅ 已实测（`stable` v1） |
| [`video.wan-2-7-t2v/`](video.wan-2-7-t2v/) | 阿里云百炼通义万相 2.7 文生视频（DashScope 异步直连） | ✅ 已实测（`stable` v1） |
| [`video.wan-2-7-i2v/`](video.wan-2-7-i2v/) | 阿里云百炼通义万相 2.7 图生视频（DashScope 异步直连，`media` 首尾帧/音频驱动） | ✅ 已实测（`stable` v1） |
| [`video.kling-v3/`](video.kling-v3/) | 可灵 Kling V3（官方直连，JWT 鉴权）：文生视频 / 图生视频 | ✅ 已实测（`stable` v1） |
| [`video.minimax-h3/`](video.minimax-h3/) | MiniMax H3 / 海螺 3（官方 `/v2/video_generation` 直连）：文生 / 多模态参考视频 | ✅ 已实测（`stable` v1） |
| [`audio.elevenlabs-v4/`](audio.elevenlabs-v4/) | ElevenLabs V4 语音合成（`/with-timestamps` 同步 JSON） | ✅ 已实测（`stable` v1） |
| [`model3d.tripo-v3-5/`](model3d.tripo-v3-5/) | Tripo3D v3.5（OpenAPI v3 直连）：文生 3D / 图生 3D | ✅ 已实测（`stable` v1） |
| [`audio.suno-v6/`](audio.suno-v6/) | Suno V6 音乐生成（SunoAPI.org）：灵感模式 / 自定义词曲 | ✅ 已实测（`stable` v1） |

`_shared/` 放共享代码（方舟、OpenAI、Gemini、DashScope 的公共常量与定义工厂），不是能力目录。
不再维护的定义归档在 [`../archive/`](../archive/)。经 Cindy 插件宿主调用的定义在 [async-exec-cindy](https://github.com/maoxinxin-xd/async-exec-cindy)。

## 一个能力目录里有什么

| 文件 | 说明 |
|---|---|
| `capability.ts` | 源：用 TS 复用常量、写注释，默认导出定义 |
| `capability.json` | 由 `capability.ts` 生成的**权威定义**（纯数据），随 npm 包发布 |
| `CAPABILITY.md` | 由定义生成的说明（场景、字段、规则、错误目录、验证状态），请勿手改 |
| `README.md` | 手写的叙述：依据、怎么复跑、已知的坑 |
| `fixtures/` | 真实响应固件（已脱敏），既是测试数据，也是规则的证据 |

## 新增一个能力

按 SDK 自带的 skill（`npx async-exec skill install`）做，本仓库的约定：

1. `npm run cap -- new <id> --ts` 新建目录；`capability.ts` 从 `@miragari/async-exec/core` 导入（与现有能力一致）。
2. 写定义，`npm run validate`、`npm run cap -- dry-run capabilities/<id> --scenario <名称>` 检查。
3. 在 `test/` 里为 `enforcedBy: "sdk"` 的规则写测试（参照 `test/seedream-pro.test.ts`），上游用本地模拟。
4. 把它加进 `src/index.ts` 的 `capabilities`（`test/package.test.ts` 会检查）。
5. 真实验证（**先问用户**，会产生费用）后，把脱敏响应放进 `fixtures/`，补 `rules` / `errors` / `verified`。
6. `npm run capabilities:build`，提交生成物。
