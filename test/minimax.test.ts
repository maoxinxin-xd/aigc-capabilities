/**
 * MiniMax H3（海螺 3，官方 v2 接口直连）：注册、4 场景边界、轮询真实固件回放与错误处理。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { MINIMAX_BASE_URL, minimaxH3 } from "../capabilities/video.minimax-h3/capability.js";

const KEY = "fake-minimax-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { method: string; url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
let submitReply: () => Response = () => json(200, { task_id: "h3-1" });
let pollReplies: Array<() => Response> = [];
const fakeFetch: typeof fetch = async (url, init = {}) => {
  const c: Call = { method: init.method ?? "GET", url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
  calls.push(c);
  if (c.method === "POST") return submitReply();
  return (pollReplies.shift() ?? (() => json(200, load("video.minimax-h3/fixtures/poll-succeeded.json"))))();
};

const fast = (def: CapabilityDef): CapabilityDef =>
  ({ ...def, execution: { ...(def.execution as any), poll: { ...(def.execution as any).poll, intervalMs: 5, maxIntervalMs: 5 } } }) as CapabilityDef;

const live: Executor[] = [];
async function run(scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "MINIMAX_API_KEY" ? KEY : undefined) }, [fast(minimaxH3)]);
  live.push(ex);
  const { taskId } = await ex.submit(`video.minimax-h3#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  pollReplies = [];
  submitReply = () => json(200, { task_id: "h3-1" });
});

describe("MiniMax H3（海螺 3）", () => {
  it("注册零警告；4 场景；直连 v2 端点；真实成功/失败固件回放", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(minimaxH3);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.scenarios, ["text", "first_frame", "first_last_frame", "reference"]);
    assert.equal(minimaxH3.status, "stable");

    const okFix = load("video.minimax-h3/fixtures/poll-succeeded.json");
    pollReplies = [() => json(200, { task: { id: "h3-1", status: "running" } }), () => json(200, okFix)];
    const t = await run("text", { content: [{ type: "text", text: "calm teacup" }], resolution: "480P", duration: 4, ratio: "16:9" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${MINIMAX_BASE_URL}/v2/video_generation`);
    assert.equal(calls[1]!.url, `${MINIMAX_BASE_URL}/v2/query/video_generation/h3-1`);
    assert.equal((t.result as any).video_url, okFix.task.content.url);
    assert.equal((t.result as any).usage.total_tokens, 65100);

    calls.length = 0;
    const failFix = load("video.minimax-h3/fixtures/poll-failed.json");
    pollReplies = [() => json(200, failFix)];
    const t2 = await run("first_frame", {
      content: [
        { type: "text", text: "move" },
        { type: "image_url", image_url: { url: "https://invalid.invalid/none.png" }, role: "first_frame" },
      ],
    });
    assert.equal(t2.status, "failed");
    assert.equal(calls[0]!.body.ratio, "adaptive");
    assert.equal(t2.error!.rule, "invalid-media");
  });

  it("text 不允许 adaptive；duration/resolution 与场景素材数由 SDK 拦截", async () => {
    let t = await run("text", { content: [{ type: "text", text: "x" }], ratio: "adaptive" });
    assert.equal(t.error!.code, "VALIDATION");
    t = await run("text", { content: [{ type: "text", text: "x" }], duration: 99, ratio: "16:9" });
    assert.equal(t.error!.code, "VALIDATION");
    t = await run("text", { content: [{ type: "text", text: "x" }], resolution: "999P", ratio: "16:9" });
    assert.equal(t.error!.code, "VALIDATION");
    t = await run("reference", { content: [{ type: "text", text: "missing media" }] });
    assert.equal(t.error!.code, "VALIDATION");
    assert.equal(calls.length, 0);
  });
});
