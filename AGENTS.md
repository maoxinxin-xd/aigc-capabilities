# AGENTS.md

给在本仓库工作的 Agent（和人）的说明。仓库是 `@miragari/aigc-capabilities`：AIGC 方向的能力定义，配合 [@miragari/async-exec](https://github.com/maoxinxin-xd/async-exec) 使用。
文档以中文为主；`README.md` 改了要同步 `README.en.md`。

## 先看这里

- **怎么写能力定义**：SDK 自带的 skill（`npx async-exec skill install` 装到 `.claude/skills/`），按它的工作流和检查清单做。本仓库的约定见 [capabilities/README.md](capabilities/README.md)。
- **只维护直连各家官方接口的定义。** 网关 / 宿主通道是另一种执行方式：另起能力 id，并放到对应的仓库（如 Cindy 宿主在 async-exec-cindy）。
- **以官方文档为准**，每条规则写清 `enforcedBy` 和证据（文档链接、测试、脱敏固件）。没真实调用过的能力保持 `experimental`、不写 `verified`。
- **密钥**：只通过环境变量传入，绝不写进任何文件、测试、固件或提交信息。
- **会产生费用的真实调用**（`scripts/live-*.ts`、手写探测）**先问用户**；先做不计费的探测。固件存之前脱敏（签名 URL、密钥、账号、邮箱）。
- **提交身份**：用 GitHub 的 noreply 地址提交，不要在仓库里留下个人邮箱。

## 目录

| 路径 | 内容 |
|---|---|
| `capabilities/<id>/` | 能力：`capability.ts`（源）→ 生成 `capability.json`、`CAPABILITY.md`；`fixtures/` 是脱敏后的真实响应 |
| `capabilities/_shared/` | 共享代码：方舟公共常量、同一系列多个变体的定义工厂 |
| `archive/<id>/` | 不再维护的定义（不发布），保留真实调用固件作回归样本 |
| `src/index.ts` | 包入口：导出全部能力（只依赖 `@miragari/async-exec/core`，保持可移植） |
| `test/` | node:test 测试，上游用本地模拟 |
| `scripts/` | 真实调用脚本（会产生费用） |

## 命令

```bash
npm test                    # 测试（不联网）
npm run typecheck
npm run validate            # 校验全部定义（含证据路径）
npm run capabilities:build  # 改了 capability.ts 后重新生成
npm run capabilities:check  # 生成物是否过期
npm run cap -- <命令>       # 运行 async-exec 命令行，如 npm run cap -- dry-run capabilities/<id> --scenario <名称>
npm run build
```

改动后至少跑：`npm run typecheck && npm run capabilities:check && npm run validate && npm test`。

## 版本与发布

- 能力定义有任何改动就升该能力的 `version`；包的版本按 SemVer：新增能力升次版本，收紧已有能力的规则（会让以前合法的调用失败）在 0.x 阶段也升次版本，并写进 `CHANGELOG.md`。
- 发布前征得用户同意；npm 账号开了两步验证，需要用户在浏览器里确认。先把代码推送到 GitHub。
- 依赖的 SDK 写在 `peerDependencies`；需要 SDK 新功能时先在 SDK 仓库发版，再提高这里的下限。
