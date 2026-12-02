# 更新日志 / Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循 [SemVer](https://semver.org/)（0.x 阶段次版本号可能包含不兼容变更）。

## 0.1.0 — 首个版本 / First release

从 [async-exec](https://github.com/maoxinxin-xd/async-exec) 仓库拆出，独立维护、独立发版。需要 `@miragari/async-exec` ≥ 0.3.0。

Split out of the async-exec repository; released on its own. Requires `@miragari/async-exec` ≥ 0.3.0.

### 能力 / Capabilities

- `image.seedream-5-pro`：直连火山方舟官方接口（`ARK_API_KEY`，模型 `doubao-seedream-5-0-pro-260628`），`generate` / `layers` / `rgba` 三个场景，规则与错误目录按官方文档和错误码编写；图层拆分支持 `size=auto`。尚未真实调用验证（`experimental`）。
- `video.seedance-2-5`、`video.seedance-2-5-flash`：直连火山方舟，文生、首帧、首尾帧、全模态参考、视频编辑、视频延长 6 个场景。尚未真实调用验证（`experimental`）。

### 归档 / Archived

- 早期验证 SDK 时经 Cindy LLM 网关的 Seedream 5.0 pro 定义归档为 `archive/image.seedream-5-pro.cindy-gateway/`（`deprecated`，不发布）。它的真实调用固件仍作为回归样本（`test/seedream-gateway.test.ts`）。原来用网关地址、`CINDY_LLM_API_KEY` 或入参 `model: "bytedance-seed/seedream-5-pro"` 的调用方，请改用直连定义，或在 Cindy 插件里使用 async-exec-cindy 的 `image.seedream-5-pro.cindy-media`。
