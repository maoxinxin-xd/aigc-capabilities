# aigc-capabilities

[![npm](https://img.shields.io/npm/v/@miragari/aigc-capabilities.svg)](https://www.npmjs.com/package/@miragari/aigc-capabilities)
[![license](https://img.shields.io/npm/l/@miragari/aigc-capabilities.svg)](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/LICENSE)

**AIGC 方向的能力定义**，配合 [@miragari/async-exec](https://github.com/maoxinxin-xd/async-exec)（Schema 驱动的统一异步执行器）使用。
每个定义**直连各家官方接口**，带场景、规则（谁保证、证据）、错误目录与验证状态；提交即得 taskId，由执行器在后台推进到终态。

[English](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/README.en.md)

## 能力

| 能力 id | 是什么 | 场景 | 状态 |
|---|---|---|---|
| `image.seedream-5-pro` | 火山方舟 Seedream 5.0 pro（同步） | `generate` 文生图 / 图生图 / 多图融合 · `layers` 图层拆分 · `rgba` 图生透明 | 🧪 按官方文档编写，尚未真实调用 |
| `video.seedance-2-5` | 火山方舟 Seedance 2.5（异步任务） | `text` · `first_frame` · `first_last_frame` · `reference` · `edit` · `extend` | 🧪 同上 |
| `video.seedance-2-5-flash` | 火山方舟 Seedance 2.5 flash | 同上，素材上限与分辨率更低 | 🧪 同上 |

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
