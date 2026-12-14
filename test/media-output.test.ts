import assert from "node:assert/strict";
import { it } from "node:test";
import { ajvEngine } from "@miragari/async-exec/core";
import { capabilities } from "../src/index.js";

const url = "https://example.com/result";
const data = "YWJj";
const example = {
  images: { data: [null, { error: "partial" }, { url, size: null, output_format: "new-format", bounding_box: [] }] },
  gemini: { candidates: [{ finishReason: 0, content: { parts: [{ thought: null, inlineData: { data } }] } }], usageMetadata: false },
  dashscope: { output: { choices: [{ finish_reason: 1, message: { content: [{ image: url, type: null }] } }] } },
  video: { video_url: url, last_frame_url: null, generate_audio: 1, framespersecond: "24" },
  kling: { videos: [{}, { url, id: 123, duration: 5 }], final_unit_deduction: 1 },
  speech: { audio_base64: data, alignment: false, normalized_alignment: [], quality_check: "ok" },
  music: { tracks: [{ audio_url: url, duration: "123", tags: [] }] },
  model: { model_url: url, credits_consumed: "1", cost_amount: 1, currency: null },
};

function payload(id: string) {
  if (id.startsWith("image.gemini-")) return example.gemini;
  if (id.startsWith("image.qwen-") || id.startsWith("image.wan-")) return example.dashscope;
  if (id.startsWith("image.")) return example.images;
  if (id.startsWith("video.kling-")) return example.kling;
  if (id.startsWith("video.")) return example.video;
  if (id.startsWith("audio.elevenlabs-")) return example.speech;
  if (id.startsWith("audio.suno-")) return example.music;
  if (id.startsWith("model3d.")) return example.model;
  throw Error("缺少结果样例 " + id);
}

const engine = ajvEngine();
for (const def of capabilities) {
  it(`${def.id}：附带字段未知、为空或类型变化时仍保留结果`, () => {
    const validate = engine.compile(def.output!, "output");
    const result = { ...payload(def.id), model: null, usage: "unknown", quality: 2, created: "today", duration: "5", extra: [1] };
    const copy = structuredClone(result);
    assert.equal(validate(result), true, JSON.stringify(validate.errors));
    assert.deepEqual(result, copy);
    assert.equal(validate({ error: { message: "no result" } }), false);
  });
}
