/**
 * Google Gemini 生图（Gemini 3 Pro Image / 3.1 Flash Image）：
 * 注册、请求头鉴权、文生图/图生图结构、变体分辨率边界、真实脱敏固件回放与错误目录。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { GEMINI_BASE_URL } from "../capabilities/_shared/gemini-image.js";
import { gemini31FlashImage } from "../capabilities/image.gemini-3-1-flash-image/capability.js";
import { geminiNanoBanana21 } from "../capabilities/image.gemini-nano-banana-2-1/capability.js";
import { gemini3ProImage } from "../capabilities/image.gemini-3-pro-image/capability.js";

const KEY = "fake-gemini-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { url: string; headers: Record<string, string>; body: any };
const calls: Call[] = [];
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
let reply: () => Response = () => json(200, load("image.gemini-3-pro-image/fixtures/text2image.json"));
const fakeFetch: typeof fetch = async (url, init = {}) => {
  calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined });
  return reply();
};

const live: Executor[] = [];
async function run(def: CapabilityDef, input: unknown, baseUrl?: string): Promise<Task> {
  const ex = await createExecutor(
    {
      store: new MemoryStore(),
      fetch: fakeFetch,
      secrets: (n) => (n === "GEMINI_API_KEY" ? KEY : undefined),
      ...(baseUrl ? { config: { BASE_URL: baseUrl } } : {}),
    },
    [def],
  );
  live.push(ex);
  const { taskId } = await ex.submit(def.id, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
async function rejected(def: CapabilityDef, input: unknown, re: RegExp) {
  const t = await run(def, input);
  assert.equal(t.status, "failed", JSON.stringify(input));
  assert.equal(t.error!.code, "VALIDATION");
  assert.match(t.error!.message, re);
  assert.equal(calls.length, 0);
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  reply = () => json(200, load("image.gemini-3-pro-image/fixtures/text2image.json"));
});

describe("Google Gemini 生图：定义", () => {
  for (const def of [gemini3ProImage, gemini31FlashImage]) {
    it(`${def.id}：注册零警告；默认直连 Developer API；已实测 stable`, () => {
      const r = new Executor({ store: new MemoryStore() }).register(def);
      assert.deepEqual(r.warnings, []);
      assert.deepEqual(r.secrets, ["GEMINI_API_KEY"]);
      assert.deepEqual(r.config, ["BASE_URL"]);
      assert.equal(def.config!.BASE_URL!.default, GEMINI_BASE_URL);
      assert.equal(def.status, "stable");
      assert.equal(def.verified?.date, "2026-12-03");
    });
  }
});

describe("Gemini Nano Banana 2.1", () => {
  it("注册零警告、未实测保持 experimental，请求发往官方模型 ID", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(geminiNanoBanana21);
    assert.deepEqual(r.warnings, []);
    assert.equal(geminiNanoBanana21.status, "experimental");
    assert.equal(geminiNanoBanana21.verified, undefined);
    const imageConfig = { aspectRatio: "8:1", imageSize: "4K" };
    const t = await run(geminiNanoBanana21, {
      contents: [{ parts: [{ text: "x" }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig },
    });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${GEMINI_BASE_URL}/models/gemini-nano-banana-2.1:generateContent`);
    assert.deepEqual(calls[0]!.body.generationConfig.imageConfig, imageConfig);
  });

  it("不支持 512 档位，本地拒绝", async () => {
    await rejected(geminiNanoBanana21, {
      contents: [{ parts: [{ text: "x" }] }],
      generationConfig: { imageConfig: { imageSize: "512" } },
    }, /imageSize|enum/i);
  });
});

describe("Google Gemini 生图：请求形状、代理覆盖与鉴权", () => {
  it("通过 x-goog-api-key 请求头鉴权（不在 URL query 中），缺省补齐 generationConfig.responseModalities", async () => {
    const t = await run(gemini3ProImage, {
      contents: [{ role: "user", parts: [{ text: "一只站在雨夜霓虹街头的橘猫" }] }],
    });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${GEMINI_BASE_URL}/models/gemini-3-pro-image:generateContent`);
    assert.equal(calls[0]!.headers["x-goog-api-key"], KEY);
    assert.ok(!calls[0]!.url.includes("key="));
    assert.deepEqual(calls[0]!.body.generationConfig, { responseModalities: ["IMAGE"] });
  });

  it("支持通过 BASE_URL 覆盖走兼容代理，并支持图生图 inlineData 与真实固件回放", async () => {
    reply = () => json(200, load("image.gemini-3-1-flash-image/fixtures/img2img.json"));
    const t = await run(
      gemini31FlashImage,
      {
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: "image/png", data: "AAAA" } },
              { text: "把背景换成雪山日出" },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: "8:1", imageSize: "512" },
        },
      },
      "https://proxy.example.com/v1beta",
    );
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, "https://proxy.example.com/v1beta/models/gemini-3.1-flash-image:generateContent");
    assert.equal(calls[0]!.body.generationConfig.imageConfig.aspectRatio, "8:1");
    assert.equal(calls[0]!.body.generationConfig.imageConfig.imageSize, "512");
    assert.equal((t.result as any).usageMetadata.totalTokenCount, 2256);
  });
});

describe("Google Gemini 生图：边界校验与错误目录", () => {
  it("Pro 拒绝 Flash 专属的 512 档位；非法比例与未知字段本地拒绝", async () => {
    await rejected(gemini3ProImage, {
      contents: [{ parts: [{ text: "x" }] }],
      generationConfig: { imageConfig: { imageSize: "512" } },
    }, /imageSize|enum/i);
    await rejected(gemini3ProImage, {
      contents: [{ parts: [{ text: "x" }] }],
      generationConfig: { imageConfig: { aspectRatio: "99:1" } },
    }, /aspectRatio|enum/i);
    await rejected(gemini3ProImage, {
      contents: [{ parts: [{ text: "x" }] }],
      unknownField: true,
    }, /additional|unknownField/i);
  });

  it("真实错误固件回放与错误目录：INVALID_ARGUMENT / 404 / 401 / 503", async () => {
    const errFix = load("image.gemini-3-pro-image/fixtures/error-invalid-argument.json");
    reply = () => json(errFix.status, errFix.body);
    let t = await run(gemini3ProImage, { contents: [{ parts: [{ text: "x" }] }] });
    assert.equal(t.error!.rule, "invalid-argument");

    reply = () => json(404, { code: 40402, message: "model not exist:model not exist" });
    t = await run(gemini3ProImage, { contents: [{ parts: [{ text: "x" }] }] });
    assert.equal(t.error!.rule, "model-not-found");

    reply = () => json(401, { error: { code: 401, status: "UNAUTHENTICATED", message: "API key invalid" } });
    t = await run(gemini3ProImage, { contents: [{ parts: [{ text: "x" }] }] });
    assert.equal(t.error!.rule, "auth");

    calls.length = 0;
    reply = () => json(503, { error: { code: 503, status: "UNAVAILABLE", message: "overloaded" } });
    t = await run(gemini3ProImage, { contents: [{ parts: [{ text: "x" }] }] });
    assert.equal(t.status, "unknown");
    assert.equal(calls.length, 1);
  });
});
