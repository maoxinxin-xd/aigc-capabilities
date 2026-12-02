/**
 * 包入口：每个能力目录都从入口导出；JSON 与 TS 定义一致；注册零警告、可移植。
 * （生成物是否过期由 npm run capabilities:check 检查，证据路径由 npm run validate 检查。）
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { Executor, exportCapability, loadCapability, MemoryStore } from "@miragari/async-exec";
import { capabilities } from "../src/index.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const dirs = readdirSync(join(ROOT, "capabilities")).filter(
  (n) => statSync(join(ROOT, "capabilities", n)).isDirectory() && existsSync(join(ROOT, "capabilities", n, "capability.ts")),
);

describe("包入口", () => {
  it("capabilities 列出了 capabilities/ 下的每一个能力（新增能力别忘了加进 src/index.ts）", () => {
    assert.deepEqual(capabilities.map((c) => c.id).sort(), [...dirs].sort());
  });
  for (const def of capabilities) {
    it(`${def.id}：capability.json 与 TS 定义一致；注册零警告、可移植`, () => {
      const file = join(ROOT, "capabilities", def.id, "capability.json");
      assert.equal(readFileSync(file, "utf8"), exportCapability(def).json);
      const r = new Executor({ store: new MemoryStore() }).register(loadCapability(file));
      assert.deepEqual(r.warnings, []);
      assert.equal(r.portable, true);
    });
  }
});
