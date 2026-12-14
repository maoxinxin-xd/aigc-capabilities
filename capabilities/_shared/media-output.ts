/**
 * 成功响应只检查交付入口。模型、尺寸、用量、质量、对齐信息等由上游扩展，
 * 不在这里列举或改写。数组里有一项可交付即可，其余条目和原始顺序全部保留。
 */
const value = { type: "string", minLength: 1 };
const field = (name: string, schema: Record<string, unknown>) => ({
  type: "object",
  required: [name],
  properties: { [name]: schema },
  additionalProperties: true,
});

const list = (name: string, description: string, ...keys: string[]) =>
  field(name, {
    type: "array",
    minItems: 1,
    description,
    ...(keys.length ? { contains: { anyOf: keys.map((key) => field(key, value)) } } : {}),
  });

export const imageOutput = list("data", "图片列表，至少一项包含 Base64 或下载地址。", "b64_json", "url");
export const geminiOutput = list("candidates", "模型生成的候选内容，保留图像、文字和附加信息。");
export const dashScopeImageOutput = field("output", { type: "object", description: "百炼返回的多模态内容。" });
export const videoOutput = field("video_url", { ...value, description: "生成的视频地址。" });
export const klingOutput = list("videos", "生成的视频列表。", "url");
export const speechOutput = field("audio_base64", { ...value, description: "合成语音的 Base64 编码。" });
export const musicOutput = list("tracks", "上游返回的歌曲列表，保留所有音轨字段。");
export const modelOutput = field("model_url", { ...value, description: "生成的 3D 模型地址。" });
