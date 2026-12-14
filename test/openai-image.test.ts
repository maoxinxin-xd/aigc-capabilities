/**
 * OpenAI GPT Image 2.6（Sunburst / Flare，直连官方接口）：请求形状、路由、场景边界、真实固件回放与错误目录。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { OPENAI_BASE_URL } from "../capabilities/_shared/openai-image.js";
import { gptImage26Flare } from "../capabilities/image.gpt-image-2-6-flare/capability.js";
import { gptImage26Sunburst } from "../capabilities/image.gpt-image-2-6-sunburst/capability.js";

const KEY = "fake-openai-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { url: string; headers: Record<string, string>; body: any };
const calls: Call[] = [];
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
let reply: () => Response = () => json(200, load("image.gpt-image-2-6-flare/fixtures/generate.json"));
const fakeFetch: typeof fetch = async (url, init = {}) => {
  calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined });
  return reply();
};

const live: Executor[] = [];
async function run(def: CapabilityDef, scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "OPENAI_API_KEY" ? KEY : undefined) }, [def]);
  live.push(ex);
  const { taskId } = await ex.submit(`${def.id}#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
async function rejected(def: CapabilityDef, scenario: string, input: unknown, re: RegExp) {
  const t = await run(def, scenario, input);
  assert.equal(t.status, "failed", JSON.stringify(input));
  assert.equal(t.error!.code, "VALIDATION");
  assert.match(t.error!.message, re);
  assert.equal(calls.length, 0);
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  reply = () => json(200, load("image.gpt-image-2-6-flare/fixtures/generate.json"));
});

describe("OpenAI GPT Image 2.6：定义", () => {
  for (const def of [gptImage26Sunburst, gptImage26Flare]) {
    it(`${def.id}：注册零警告；直连 OpenAI 官方地址；2 个场景；已实测 stable`, () => {
      const r = new Executor({ store: new MemoryStore() }).register(def);
      assert.deepEqual(r.warnings, []);
      assert.deepEqual(r.secrets, ["OPENAI_API_KEY"]);
      assert.deepEqual(r.config, ["BASE_URL"]);
      assert.deepEqual(r.scenarios, ["generate", "edit"]);
      assert.equal(def.config!.BASE_URL!.default, OPENAI_BASE_URL);
      assert.equal(def.status, "stable");
      assert.equal(def.verified?.date, "2026-12-03");
    });
  }
});

describe("OpenAI GPT Image 2.6：请求形状与路由", () => {
  it("generate 路由到 /images/generations，edit 路由到 /images/edits，不泄露 _endpoint", async () => {
    const t1 = await run(gptImage26Sunburst, "generate", { prompt: "a red cup", size: "1024x1024", quality: "low" });
    assert.equal(t1.status, "succeeded", JSON.stringify(t1.error));
    assert.equal(calls[0]!.url, `${OPENAI_BASE_URL}/images/generations`);
    assert.equal(calls[0]!.headers.Authorization, `Bearer ${KEY}`);
    assert.deepEqual(calls[0]!.body, { model: "gpt-image-2.6-sunburst", prompt: "a red cup", size: "1024x1024", quality: "low" });
    assert.ok(!("_endpoint" in calls[0]!.body));

    calls.length = 0;
    reply = () => json(200, load("image.gpt-image-2-6-flare/fixtures/edit.json"));
    const t2 = await run(gptImage26Flare, "edit", {
      prompt: "make it blue",
      images: [{ image_url: "https://example.com/a.png" }],
      mask: { image_url: "https://example.com/m.png" },
    });
    assert.equal(t2.status, "succeeded", JSON.stringify(t2.error));
    assert.equal(calls[0]!.url, `${OPENAI_BASE_URL}/images/edits`);
    assert.deepEqual(calls[0]!.body, {
      model: "gpt-image-2.6-flare",
      prompt: "make it blue",
      images: [{ image_url: "https://example.com/a.png" }],
      mask: { image_url: "https://example.com/m.png" },
    });
  });
});

describe("OpenAI GPT Image 2.6：场景边界与参数校验", () => {
  it("禁止传入上游不支持的字段：response_format、input_fidelity、model、_endpoint", async () => {
    await rejected(gptImage26Sunburst, "generate", { prompt: "x", response_format: "url" }, /additional|response_format/i);
    await rejected(gptImage26Sunburst, "edit", { prompt: "x", images: [{ image_url: "https://x.example/a.png" }], input_fidelity: "high" }, /additional|input_fidelity/i);
    await rejected(gptImage26Sunburst, "generate", { prompt: "x", model: "gpt-image-2" }, /additional|model/i);
    await rejected(gptImage26Sunburst, "generate", { prompt: "x", _endpoint: "edits" }, /additional|_endpoint/i);
  });

  it("size 像素预算与长短边比由 pixelArea 预检拦下", async () => {
    await rejected(gptImage26Flare, "generate", { prompt: "x", size: "512x512" }, /pixel|area|size/i);
    await rejected(gptImage26Flare, "generate", { prompt: "x", size: "2048x512" }, /ratio|size/i);
    await rejected(gptImage26Flare, "generate", { prompt: "x", size: "4096x4096" }, /pixel|area|size/i);
  });

  it("edit 要求至少 1 张且最多 16 张 images；generate 不允许 images", async () => {
    await rejected(gptImage26Flare, "edit", { prompt: "x" }, /images/);
    await rejected(gptImage26Flare, "edit", { prompt: "x", images: [] }, /images|minItems/i);
    await rejected(gptImage26Flare, "generate", { prompt: "x", images: [{ image_url: "https://x.example/a.png" }] }, /additional|images/i);
  });
});

describe("OpenAI GPT Image 2.6：请求档位与响应元数据分开校验", () => {
  for (const def of [gptImage26Flare, gptImage26Sunburst]) {
    it(`${def.id}：缺省质量出图和编辑保留上游档位，附带字段变化不丢图`, async () => {
      for (const quality of ["xhigh", "max", "future-tier", null, 1]) {
        const scenario = quality === "max" ? "edit" : "generate";
        const response = { quality, usage: "new", background: null, data: [null, { b64_json: "YWJj", generation_id: 1 }] };
        reply = () => json(200, response);
        const input = scenario === "edit" ? { prompt: "x", images: [{ image_url: "https://example.com/a.png" }] } : { prompt: "x" };
        const t = await run(def, scenario, input);
        assert.equal(t.status, "succeeded", JSON.stringify(t.error));
        assert.deepEqual(t.result, response);
        assert.ok(!("quality" in calls.at(-1)!.body));
      }
      assert.equal(calls.length, 5);
    });

    it(`${def.id}：请求仍拒绝未知档位，没有图片仍报错`, async () => {
      await rejected(def, "generate", { prompt: "x", quality: "future-tier" }, /quality/);
      for (const response of [{ quality: "max", data: [] }, { quality: "xhigh", data: [{}] }, { error: { message: "no result" } }]) {
        reply = () => json(200, response);
        const t = await run(def, "generate", { prompt: "x", quality: "auto" });
        assert.equal(t.error?.code, "RESULT_INVALID");
        assert.equal(t.status, "failed");
      }
      assert.equal(calls.length, 3);
    });
  }
});

describe("OpenAI GPT Image 2.6：真实固件回放与错误目录", () => {
  it("sunburst / flare 真实脱敏固件均能通过 output 校验（含 safety_identifier: null）", async () => {
    reply = () => json(200, load("image.gpt-image-2-6-sunburst/fixtures/generate.json"));
    const t = await run(gptImage26Sunburst, "generate", { prompt: "x" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal((t.result as any).safety_identifier, null);
    assert.equal((t.result as any).usage.total_tokens, 842);
  });

  it("错误目录：图片下载失败、透明+JPEG、配额不足、限流、500", async () => {
    const errFix = load("image.gpt-image-2-6-sunburst/fixtures/error-download.json");
    reply = () => json(errFix.status, errFix.body);
    let t = await run(gptImage26Sunburst, "edit", { prompt: "x", images: [{ image_url: "https://invalid.invalid/none.png" }] });
    assert.equal(t.error!.rule, "invalid-image");

    reply = () => json(400, { error: { code: "invalid_transparent_background_output_format", message: "Transparent background is not supported for JPEG output format" } });
    t = await run(gptImage26Sunburst, "generate", { prompt: "x", background: "transparent", output_format: "jpeg" });
    assert.equal(t.error!.rule, "transparent-jpeg");

    reply = () => json(429, { error: { code: "insufficient_quota", message: "You exceeded your current quota." } }, { "retry-after": "0" });
    t = await run(gptImage26Sunburst, "generate", { prompt: "x" });
    assert.equal(t.error!.rule, "insufficient-quota");
    assert.equal(t.error!.nextAction, "ask_user");
    assert.equal(t.error!.retryable, false);

    calls.length = 0;
    reply = () => json(500, { error: { message: "server error" } });
    t = await run(gptImage26Sunburst, "generate", { prompt: "x" });
    assert.equal(t.status, "unknown");
    assert.equal(calls.length, 1);
  });
});
