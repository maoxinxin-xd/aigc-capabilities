/**
 * ElevenLabs V4 语音合成（with-timestamps JSON 端点）：注册、请求头/路径/query、真实固件回放与参数边界。
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createExecutor, Executor, MemoryStore, type Task } from "@miragari/async-exec";
import { ELEVENLABS_BASE_URL, elevenlabsV4 } from "../capabilities/audio.elevenlabs-v4/capability.js";

const KEY = "fake-elevenlabs-key-for-tests";
const load = (p: string) => JSON.parse(readFileSync(new URL(`../capabilities/${p}`, import.meta.url), "utf8"));

type Call = { url: string; headers: Record<string, string>; body?: any };
const calls: Call[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
let reply: () => Response = () => json(200, load("audio.elevenlabs-v4/fixtures/tts.json"));
const fakeFetch: typeof fetch = async (url, init = {}) => {
  calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined });
  return reply();
};

const live: Executor[] = [];
async function run(input: unknown): Promise<Task> {
  const ex = await createExecutor({ store: new MemoryStore(), fetch: fakeFetch, secrets: (n) => (n === "ELEVENLABS_API_KEY" ? KEY : undefined) }, [elevenlabsV4]);
  live.push(ex);
  const { taskId } = await ex.submit("audio.elevenlabs-v4", input);
  return (await ex.wait(taskId, { timeoutMs: 3000 }))!;
}
afterEach(() => {
  while (live.length) live.pop()!.stop();
  calls.length = 0;
  reply = () => json(200, load("audio.elevenlabs-v4/fixtures/tts.json"));
});

describe("ElevenLabs V4 TTS", () => {
  it("注册零警告；xi-api-key 鉴权；voice_id 拼入路径且带可选 output_format query；真实固件回放成功", async () => {
    const r = new Executor({ store: new MemoryStore() }).register(elevenlabsV4);
    assert.deepEqual(r.warnings, []);
    assert.equal(elevenlabsV4.status, "stable");

    const t = await run({ voice_id: "CwhRBWXzGAHq8TQ4Fs17", text: "Hello.", output_format: "mp3_44100_128" });
    assert.equal(t.status, "succeeded", JSON.stringify(t.error));
    assert.equal(calls[0]!.url, `${ELEVENLABS_BASE_URL}/v1/text-to-speech/CwhRBWXzGAHq8TQ4Fs17/with-timestamps?output_format=mp3_44100_128`);
    assert.equal(calls[0]!.headers["xi-api-key"], KEY);
    assert.deepEqual(calls[0]!.body, { text: "Hello.", model_id: "eleven_v4" });
    assert.equal((t.result as any).quality_check, null);
  });

  it("voice_id 防止路径注入；未知字段与非法 output_format 本地拒绝", async () => {
    let t = await run({ voice_id: "../admin", text: "hi" });
    assert.equal(t.error!.code, "VALIDATION");
    t = await run({ voice_id: "abc", text: "hi", output_format: "ogg" });
    assert.equal(t.error!.code, "VALIDATION");
    assert.equal(calls.length, 0);
  });
});
