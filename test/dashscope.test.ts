/**
 * 阿里云百炼 DashScope 能力测试：
 * - image.qwen-image-3-pro（同步）
 * - image.wan-2-7-image-pro（同步）
 * - video.wan-2-7-t2v（异步轮询）
 * - video.wan-2-7-i2v（异步轮询，新版 input.media）
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { DASHSCOPE_BASE_URL } from "../capabilities/_shared/dashscope.js";
import { DASHSCOPE_MULTIMODAL_PATH, qwenImage3Pro } from "../capabilities/image.qwen-image-3-pro/capability.js";
import { wan27ImagePro } from "../capabilities/image.wan-2-7-image-pro/capability.js";
import { wan27I2v } from "../capabilities/video.wan-2-7-i2v/capability.js";
import { DASHSCOPE_VIDEO_PATH, wan27T2v } from "../capabilities/video.wan-2-7-t2v/capability.js";

const KEY = "fake-dashscope-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { method: string; url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

let submitReply: () => Response = () => json(200, load("image.qwen-image-3-pro/fixtures/text2image.json"));
let pollReplies: Array<() => Response> = [];
const fakeFetch: typeof fetch = async (url, init = {}) => {
  const c: Call = {
    method: init.method ?? "GET",
    url: String(url),
    headers: init.headers as Record<string, string>,
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
  calls.push(c);
  if (c.method === "POST") return submitReply();
  return (pollReplies.shift() ?? (() => json(200, load("video.wan-2-7-t2v/fixtures/poll-succeeded.json"))))();
};

const fast = (def: CapabilityDef): CapabilityDef =>
  def.completion.mode === "poll"
    ? ({ ...def, execution: { ...(def.execution as any), poll: { ...(def.execution as any).poll, intervalMs: 5, maxIntervalMs: 5 } } }) as CapabilityDef
    : def;

const live: Executor[] = [];
async function run(def: CapabilityDef, input: unknown, scenario?: string): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "DASHSCOPE_API_KEY" ? KEY : undefined) }, [fast(def)]);
  live.push(ex);
  const { taskId } = await ex.submit(scenario ? `${def.id}#${scenario}` : def.id, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
async function rejected(def: CapabilityDef, input: unknown, re: RegExp, scenario?: string) {
  const t = await run(def, input, scenario);
  assert.equal(t.status, "failed", JSON.stringify(input));
  assert.equal(t.error!.code, "VALIDATION");
  assert.match(t.error!.message, re);
  assert.equal(calls.length, 0);
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  pollReplies = [];
  submitReply = () => json(200, load("image.qwen-image-3-pro/fixtures/text2image.json"));
});

describe("阿里云百炼 DashScope：注册与定义", () => {
  for (const def of [qwenImage3Pro, wan27ImagePro, wan27T2v, wan27I2v]) {
    it(`${def.id}：注册零警告；直连 DashScope 官方地址；已实测 stable`, () => {
      const r = new Executor({ store: new MemoryStore() }).register(def);
      assert.deepEqual(r.warnings, []);
      assert.deepEqual(r.secrets, ["DASHSCOPE_API_KEY"]);
      assert.deepEqual(r.config, ["BASE_URL"]);
      assert.equal(def.config!.BASE_URL!.default, DASHSCOPE_BASE_URL);
      assert.equal(def.status, "stable");
    });
  }
});

describe("阿里云百炼 DashScope：图像能力（Qwen Image 3.0 Pro / Wan 2.7 Image Pro）", () => {
  it("qwen-image-3-pro：请求拼装、真实固件回放与参数边界（size 用 *，n <= 6）", async () => {
    const t = await run(qwenImage3Pro, {
      messages: [{ role: "user", content: [{ text: "一只白色茶杯" }] }],
      size: "1024*1024",
      n: 1,
      prompt_extend: false,
    });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${DASHSCOPE_BASE_URL}${DASHSCOPE_MULTIMODAL_PATH}`);
    assert.equal(calls[0]!.headers.Authorization, `Bearer ${KEY}`);

    calls.length = 0;
    await rejected(qwenImage3Pro, { messages: [{ role: "user", content: [{ text: "x" }] }], size: "1024x1024" }, /size|pattern/i);
    await rejected(qwenImage3Pro, { messages: [{ role: "user", content: [{ text: "x" }] }], n: 7 }, /n|maximum/i);

    const errFix = load("image.qwen-image-3-pro/fixtures/error-invalid-image.json");
    submitReply = () => json(errFix.status, errFix.body);
    const errTask = await run(qwenImage3Pro, {
      messages: [{ role: "user", content: [{ image: "https://invalid.invalid/none.png" }, { text: "x" }] }],
    });
    assert.equal(errTask.error!.rule, "invalid-image");
  });

  it("wan-2-7-image-pro：支持 1K/2K/4K 档位、thinking_mode 与真实固件回放", async () => {
    submitReply = () => json(200, load("image.wan-2-7-image-pro/fixtures/text2image.json"));
    const t = await run(wan27ImagePro, {
      messages: [{ role: "user", content: [{ text: "青瓷小碗" }] }],
      size: "1K",
      thinking_mode: true,
    });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.body.model, "wan2.7-image-pro");
  });
});

describe("阿里云百炼 DashScope：视频能力（Wan 2.7 T2V / I2V）", () => {
  it("wan-2-7-t2v：resolution + ratio + duration 2–15s，真实固件轮询回放", async () => {
    const okFix = load("video.wan-2-7-t2v/fixtures/poll-succeeded.json");
    submitReply = () => json(200, { request_id: "req-1", output: { task_id: "task-27t", task_status: "PENDING" } });
    pollReplies = [
      () => json(200, { request_id: "req-2", output: { task_id: "task-27t", task_status: "RUNNING" } }),
      () => json(200, okFix),
    ];
    const t = await run(wan27T2v, { prompt: "一杯热茶", resolution: "720P", ratio: "16:9", duration: 5, audio: false });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${DASHSCOPE_BASE_URL}${DASHSCOPE_VIDEO_PATH}`);
    assert.equal(calls[0]!.headers["X-DashScope-Async"], "enable");
    assert.equal(calls[0]!.body.model, "wan2.7-t2v");
    assert.equal((t.result as any).video_url, okFix.output.video_url);

    calls.length = 0;
    await rejected(wan27T2v, { prompt: "x", resolution: "480P" }, /resolution|enum/i);
    await rejected(wan27T2v, { prompt: "x", duration: 16 }, /duration|maximum/i);
  });

  it("wan-2-7-i2v：first_frame / first_last_frame 场景 count 校验与真实固件轮询回放", async () => {
    const okFix = load("video.wan-2-7-i2v/fixtures/poll-succeeded.json");
    submitReply = () => json(200, { request_id: "req-1", output: { task_id: "task-27i", task_status: "PENDING" } });
    pollReplies = [() => json(200, okFix)];
    const t = await run(
      wan27I2v,
      {
        media: [{ type: "first_frame", url: "https://example.com/first.png" }],
        prompt: "柔和光晕流动",
        resolution: "720P",
        duration: 5,
      },
      "first_frame",
    );
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.body.model, "wan2.7-i2v");
    assert.equal((t.result as any).video_url, okFix.output.video_url);

    calls.length = 0;
    await rejected(wan27I2v, { media: [{ type: "last_frame", url: "https://example.com/a.png" }] }, /first_frame/i, "first_frame");
    await rejected(
      wan27I2v,
      { media: [{ type: "first_frame", url: "https://example.com/a.png" }, { type: "driving_audio", url: "https://example.com/a.mp3" }] },
      /last_frame/i,
      "first_last_frame",
    );
  });
});
