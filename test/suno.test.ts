/**
 * Suno V6 音乐生成（SunoAPI.org）：注册、simple/custom 场景、真实固件（sunoData）回放与参数校验。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type CapabilityDef, type Task } from "@miragari/async-exec";
import { SUNO_BASE_URL, sunoV6 } from "../capabilities/audio.suno-v6/capability.js";

const KEY = "fake-suno-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { method: string; url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
let submitReply: () => Response = () => json(200, { code: 200, msg: "success", data: { taskId: "sn-1" } });
let pollReplies: Array<() => Response> = [];
const fakeFetch: typeof fetch = async (url, init = {}) => {
  const c: Call = { method: init.method ?? "GET", url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
  calls.push(c);
  if (c.method === "POST") return submitReply();
  return (pollReplies.shift() ?? (() => json(200, load("audio.suno-v6/fixtures/poll-succeeded.json"))))();
};

const fast = (def: CapabilityDef): CapabilityDef =>
  ({ ...def, execution: { ...(def.execution as any), poll: { ...(def.execution as any).poll, intervalMs: 5, maxIntervalMs: 5 } } }) as CapabilityDef;

const live: Executor[] = [];
async function run(scenario: string, input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "SUNO_API_KEY" ? KEY : undefined) }, [fast(sunoV6)]);
  live.push(ex);
  const { taskId } = await ex.submit(`audio.suno-v6#${scenario}`, input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  pollReplies = [];
  submitReply = () => json(200, { code: 200, msg: "success", data: { taskId: "sn-1" } });
});

describe("Suno V6 音乐生成", () => {
  it("注册零警告；model 固定 V6；simple/custom 固定 customMode；真实固件 sunoData 映射到 tracks", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(sunoV6);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.scenarios, ["simple", "custom"]);
    assert.equal(sunoV6.status, "stable");

    const okFix = load("audio.suno-v6/fixtures/poll-succeeded.json");
    pollReplies = [() => json(200, { code: 200, data: { taskId: "sn-1", status: "FIRST_SUCCESS" } }), () => json(200, okFix)];
    const t = await run("simple", { prompt: "calm piano", instrumental: true, callBackUrl: "https://example.com/cb" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${SUNO_BASE_URL}/generate`);
    assert.equal(calls[0]!.body.model, "V6");
    assert.equal(calls[0]!.body.customMode, false);
    assert.equal(calls[1]!.url, `${SUNO_BASE_URL}/generate/record-info?taskId=sn-1`);
    assert.equal((t.result as any).tracks.length, okFix.data.response.sunoData.length);

    calls.length = 0;
    const t2 = await run("custom", { title: "Morning", style: "acoustic", instrumental: true, callBackUrl: "https://example.com/cb" });
    assert.equal(t2.status, "succeeded");
    assert.equal(calls[0]!.body.customMode, true);
  });

  it("缺少 callBackUrl 本地拒绝；提交返回 HTTP 200 + data=null 安全落为 unknown", async () => {
    const t = await run("simple", { prompt: "x" });
    assert.equal(t.error!.code, "VALIDATION");
    assert.equal(calls.length, 0);

    submitReply = () => json(200, { code: 400, msg: "model error", data: null });
    const t2 = await run("simple", { prompt: "x", callBackUrl: "https://example.com/cb" });
    assert.equal(t2.status, "unknown");
    assert.equal(calls.length, 1);
  });
});
