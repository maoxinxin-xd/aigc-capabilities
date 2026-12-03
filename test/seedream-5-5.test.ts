/**
 * Seedream 5.5（火山方舟直连）：注册、5.5 专属 layer_decomposition_options 与真实固件回放。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type Task } from "@miragari/async-exec";
import { ARK_BASE_URL } from "../capabilities/_shared/ark.js";
import { IMAGES_PATH } from "../capabilities/image.seedream-5-pro/capability.js";
import { SEEDREAM_5_5_MODEL, seedream55 } from "../capabilities/image.seedream-5-5/capability.js";

const KEY = "fake-ark-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { url: string; headers: Record<string, string>; body: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const fakeFetch: typeof fetch = async (url, init = {}) => {
  calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined });
  return json(200, load("image.seedream-5-5/fixtures/text2image.json"));
};

const live: Executor[] = [];
async function run(scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "ARK_API_KEY" ? KEY : undefined) }, [seedream55]);
  live.push(ex);
  const { taskId } = await ex.submit(`image.seedream-5-5#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
});

describe("Seedream 5.5（直连）", () => {
  it("注册零警告；支持 4K 与 layers 场景专属 layer_decomposition_options；真实固件回放成功", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(seedream55);
    assert.deepEqual(r.warnings, []);
    assert.equal(seedream55.status, "stable");

    const t1 = await run("generate", { prompt: "陶瓷小猫", size: "1K", output_format: "png" });
    assert.equal(t1.status, "succeeded", JSON.stringify(t1.error));
    assert.equal(calls[0]!.url, `${ARK_BASE_URL}${IMAGES_PATH}`);
    assert.equal(calls[0]!.body.model, SEEDREAM_5_5_MODEL);

    calls.length = 0;
    const t2 = await run("layers", {
      image: "https://example.com/poster.png",
      size: "auto",
      layer_decomposition_options: { max_images: 20, text_recognition: true },
    });
    assert.equal(t2.status, "succeeded");
    assert.deepEqual(calls[0]!.body.layer_decomposition_options, { max_images: 20, text_recognition: true });
    assert.equal(calls[0]!.body.layer_decomposition, true);
  });

  it("generate 不接受 layer_decomposition_options 与 4.0 组图字段", async () => {
    let t = await run("generate", { prompt: "x", layer_decomposition_options: { max_images: 10 } });
    assert.equal(t.error!.code, "VALIDATION");
    t = await run("generate", { prompt: "x", sequential_image_generation: "auto" });
    assert.equal(t.error!.code, "VALIDATION");
    assert.equal(calls.length, 0);
  });
});
