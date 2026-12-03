/**
 * 可灵 Kling V3（官方直连）：注册、text/image 路由、参数边界、真实固件回放与错误目录。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { KLING_BASE_URL, klingV3 } from "../capabilities/video.kling-v3/capability.js";

const TOKEN = "fake-kling-jwt-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { method: string; url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
let submitReply: () => Response = () => json(200, { code: 0, message: "SUCCEED", data: { task_id: "k-1", task_status: "submitted" } });
let pollReplies: Array<() => Response> = [];
const fakeFetch: typeof fetch = async (url, init = {}) => {
  const c: Call = { method: init.method ?? "GET", url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
  calls.push(c);
  if (c.method === "POST") return submitReply();
  return (pollReplies.shift() ?? (() => json(200, load("video.kling-v3/fixtures/poll-succeeded.json"))))();
};

const fast = (def: CapabilityDef): CapabilityDef =>
  ({ ...def, execution: { ...(def.execution as any), poll: { ...(def.execution as any).poll, intervalMs: 5, maxIntervalMs: 5 } } }) as CapabilityDef;

const live: Executor[] = [];
async function run(scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "KLING_TOKEN" ? TOKEN : undefined) }, [fast(klingV3)]);
  live.push(ex);
  const { taskId } = await ex.submit(`video.kling-v3#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
async function rejected(scenario: string, input: unknown, re: RegExp) {
  const t = await run(scenario, input);
  assert.equal(t.status, "failed", JSON.stringify(input));
  assert.equal(t.error!.code, "VALIDATION");
  assert.match(t.error!.message, re);
  assert.equal(calls.length, 0);
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  pollReplies = [];
  submitReply = () => json(200, { code: 0, message: "SUCCEED", data: { task_id: "k-1", task_status: "submitted" } });
});

describe("可灵 Kling V3：定义、路由与边界", () => {
  it("注册零警告；2 个场景；已实测 stable", () => {
    const r = new Executor({ store: new MemoryStore() }).register(klingV3);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.secrets, ["KLING_TOKEN"]);
    assert.deepEqual(r.scenarios, ["text", "image"]);
    assert.equal(klingV3.status, "stable");
  });

  it("text / image 分别路由到 text2video / image2video，轮询路径同步切换，真实固件回放成功", async () => {
    const okFix = load("video.kling-v3/fixtures/poll-succeeded.json");
    pollReplies = [() => json(200, { code: 0, data: { task_id: "k-1", task_status: "processing" } }), () => json(200, okFix)];
    const t = await run("text", { prompt: "paper boat", duration: "3", mode: "std", sound: "off" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${KLING_BASE_URL}/v1/videos/text2video`);
    assert.equal(calls[1]!.url, `${KLING_BASE_URL}/v1/videos/text2video/k-1`);
    assert.equal(calls[0]!.headers.Authorization, `Bearer ${TOKEN}`);
    assert.ok(!("_endpoint" in calls[0]!.body));
    assert.equal((t.result as any).videos[0].url, okFix.data.task_result.videos[0].url);
    assert.equal((t.result as any).final_balance_deduction.quota, "0.2268");

    calls.length = 0;
    const failFix = load("video.kling-v3/fixtures/poll-failed.json");
    pollReplies = [() => json(200, failFix)];
    const t2 = await run("image", { image: "https://invalid.invalid/none.png", duration: "5" });
    assert.equal(t2.status, "failed");
    assert.equal(calls[0]!.url, `${KLING_BASE_URL}/v1/videos/image2video`);
    assert.equal(calls[1]!.url, `${KLING_BASE_URL}/v1/videos/image2video/k-1`);
    assert.equal(t2.error!.rule, "image-fetch-failed");
  });

  it("duration / mode / sound 越界本地拒绝", async () => {
    await rejected("text", { prompt: "x", duration: "99" }, /duration|enum/i);
    await rejected("text", { prompt: "x", mode: "ultra" }, /mode|enum/i);
    await rejected("text", { prompt: "x", sound: "yes" }, /sound|enum/i);
    await rejected("image", { prompt: "missing img" }, /image/);
  });
});
