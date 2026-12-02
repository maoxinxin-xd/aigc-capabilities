# capabilities/

一个能力一个目录。字段含义、场景、规则与错误目录的写法见 SDK 的 [能力定义规范](https://github.com/maoxinxin-xd/async-exec/blob/main/docs/SCHEMA.md)。

| 目录 | 能力 | 状态 |
|---|---|---|
| [`image.seedream-5-pro/`](image.seedream-5-pro/) | Seedream 5.0 pro（火山方舟直连）：文生图 / 图生图 / 多图融合 / 图层拆分 / 图生透明 | 🧪 按官方文档编写并用模拟上游测试，**尚未真实调用** |
| [`video.seedance-2-5/`](video.seedance-2-5/) | Seedance 2.5（火山方舟直连）：文生 / 首帧 / 首尾帧 / 全模态参考 / 视频编辑 / 视频延长 | 🧪 同上 |
| [`video.seedance-2-5-flash/`](video.seedance-2-5-flash/) | Seedance 2.5 flash（火山方舟直连）：同上，素材上限与分辨率更低 | 🧪 同上 |

`_shared/` 放共享代码（方舟公共常量、Seedance 2.5 两个变体的定义工厂），不是能力目录。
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
