/**
 * Tripo3D v3.5（OpenAPI v3 官方直连）：注册、text/image 路由、进度提取、真实固件回放与参数边界。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { TRIPO_BASE_URL, tripoV35 } from "../capabilities/model3d.tripo-v3-5/capability.js";

const KEY = "fake-tripo-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { method: string; url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
let submitReply: () => Response = () => json(200, { code: 0, status: "success", data: { task_id: "tr-1", status: "queued" } });
let pollReplies: Array<() => Response> = [];
const fakeFetch: typeof fetch = async (url, init = {}) => {
  const c: Call = { method: init.method ?? "GET", url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
  calls.push(c);
  if (c.method === "POST") return submitReply();
  return (pollReplies.shift() ?? (() => json(200, load("model3d.tripo-v3-5/fixtures/poll-succeeded.json"))))();
};

const fast = (def: CapabilityDef): CapabilityDef =>
  ({ ...def, execution: { ...(def.execution as any), poll: { ...(def.execution as any).poll, intervalMs: 5, maxIntervalMs: 5 } } }) as CapabilityDef;

const live: Executor[] = [];
async function run(scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "TRIPO_API_KEY" ? KEY : undefined) }, [fast(tripoV35)]);
  live.push(ex);
  const { taskId } = await ex.submit(`model3d.tripo-v3-5#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  pollReplies = [];
  submitReply = () => json(200, { code: 0, status: "success", data: { task_id: "tr-1", status: "queued" } });
});

describe("Tripo3D v3.5", () => {
  it("注册零警告；text / image 路由正确；轮询提取 model_url 与 credits_consumed", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(tripoV35);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.scenarios, ["text", "image"]);
    assert.equal(tripoV35.status, "stable");

    const okFix = load("model3d.tripo-v3-5/fixtures/poll-succeeded.json");
    pollReplies = [() => json(200, { code: 0, data: { status: "running", progress: 60 } }), () => json(200, okFix)];
    const t = await run("text", { prompt: "wooden stool", texture_quality: "fast" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${TRIPO_BASE_URL}/generation/text-to-model`);
    assert.equal(calls[1]!.url, `${TRIPO_BASE_URL}/tasks/tr-1`);
    assert.equal((t.result as any).model_url, okFix.data.output.model_url);
    assert.equal((t.result as any).credits_consumed, 20);

    calls.length = 0;
    const t2 = await run("image", { file: { url: "https://example.com/a.png" } });
    assert.equal(t2.status, "succeeded");
    assert.equal(calls[0]!.url, `${TRIPO_BASE_URL}/generation/image-to-model`);
  });

  it("非法 texture_quality 与错误目录匹配", async () => {
    const t = await run("text", { prompt: "x", texture_quality: "ultra" });
    assert.equal(t.error!.code, "VALIDATION");
    assert.equal(calls.length, 0);

    submitReply = () => json(400, { code: 1004, status: "error", message: "input image URL is not accessible; connection failed" });
    const t2 = await run("image", { file: { url: "https://invalid.invalid/none.png" } });
    assert.equal(t2.error!.rule, "invalid-image");
  });
});
