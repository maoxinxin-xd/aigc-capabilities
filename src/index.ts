/**
 * @miragari/aigc-capabilities —— AIGC 方向的能力定义（直连各家官方接口），配合 @miragari/async-exec 使用。
 *
 *   import { createExecutor } from "@miragari/async-exec";
 *   import { capabilities } from "@miragari/aigc-capabilities";
 *   const ex = await createExecutor({ store, secrets: envSecrets() }, capabilities);
 *
 * 定义是纯数据；同样的内容也以 JSON 随包发布：@miragari/aigc-capabilities/capabilities/<id>/capability.json。
 * 本入口只依赖 @miragari/async-exec/core，可在浏览器 / 插件沙箱里使用。
 */
import type { CapabilityDef } from "@miragari/async-exec/core";
import { seedream5Pro } from "../capabilities/image.seedream-5-pro/capability.js";
import { seedream55 } from "../capabilities/image.seedream-5-5/capability.js";
import { seedance25Standard } from "../capabilities/video.seedance-2-5/capability.js";
import { seedance25Flash } from "../capabilities/video.seedance-2-5-flash/capability.js";
import { gptImage26Sunburst } from "../capabilities/image.gpt-image-2-6-sunburst/capability.js";
import { gptImage26Flare } from "../capabilities/image.gpt-image-2-6-flare/capability.js";
import { gemini3ProImage } from "../capabilities/image.gemini-3-pro-image/capability.js";
import { gemini31FlashImage } from "../capabilities/image.gemini-3-1-flash-image/capability.js";
import { geminiNanoBanana21 } from "../capabilities/image.gemini-nano-banana-2-1/capability.js";
import { qwenImage3Pro } from "../capabilities/image.qwen-image-3-pro/capability.js";
import { wan27ImagePro } from "../capabilities/image.wan-2-7-image-pro/capability.js";
import { wan27T2v } from "../capabilities/video.wan-2-7-t2v/capability.js";
import { wan27I2v } from "../capabilities/video.wan-2-7-i2v/capability.js";
import { klingV3 } from "../capabilities/video.kling-v3/capability.js";
import { minimaxH3 } from "../capabilities/video.minimax-h3/capability.js";
import { elevenlabsV4 } from "../capabilities/audio.elevenlabs-v4/capability.js";
import { tripoV35 } from "../capabilities/model3d.tripo-v3-5/capability.js";
import { sunoV6 } from "../capabilities/audio.suno-v6/capability.js";

export {
  seedream5Pro,
  seedream55,
  seedance25Standard,
  seedance25Flash,
  gptImage26Sunburst,
  gptImage26Flare,
  gemini3ProImage,
  gemini31FlashImage,
  geminiNanoBanana21,
  qwenImage3Pro,
  wan27ImagePro,
  wan27T2v,
  wan27I2v,
  klingV3,
  minimaxH3,
  elevenlabsV4,
  tripoV35,
  sunoV6,
};
export { SEEDREAM_5_PRO_MODEL, IMAGES_PATH } from "../capabilities/image.seedream-5-pro/capability.js";
export { SEEDREAM_5_5_MODEL } from "../capabilities/image.seedream-5-5/capability.js";
export { seedance25, SEEDANCE_2_5, SEEDANCE_2_5_FLASH, TASKS_PATH, type SeedanceVariant } from "../capabilities/_shared/seedance-2-5.js";
export { openaiImage26, GPT_IMAGE_2_6_SUNBURST, GPT_IMAGE_2_6_FLARE, OPENAI_BASE_URL, type OpenAIImageVariant } from "../capabilities/_shared/openai-image.js";
export { geminiImage, GEMINI_3_PRO_IMAGE, GEMINI_3_1_FLASH_IMAGE, GEMINI_NANO_BANANA_2_1, GEMINI_BASE_URL, type GeminiImageVariant } from "../capabilities/_shared/gemini-image.js";
export { DASHSCOPE_BASE_URL, DASHSCOPE_DOCS } from "../capabilities/_shared/dashscope.js";
export { QWEN_IMAGE_3_PRO_MODEL, DASHSCOPE_MULTIMODAL_PATH } from "../capabilities/image.qwen-image-3-pro/capability.js";
export { WAN_2_7_IMAGE_PRO_MODEL } from "../capabilities/image.wan-2-7-image-pro/capability.js";
export { WAN_2_7_T2V_MODEL, DASHSCOPE_VIDEO_PATH } from "../capabilities/video.wan-2-7-t2v/capability.js";
export { WAN_2_7_I2V_MODEL } from "../capabilities/video.wan-2-7-i2v/capability.js";
export { KLING_BASE_URL, KLING_V3_MODEL } from "../capabilities/video.kling-v3/capability.js";
export { MINIMAX_BASE_URL, MINIMAX_H3_MODEL } from "../capabilities/video.minimax-h3/capability.js";
export { ELEVENLABS_BASE_URL, ELEVENLABS_V4_MODEL } from "../capabilities/audio.elevenlabs-v4/capability.js";
export { TRIPO_BASE_URL, TRIPO_V3_5_MODEL } from "../capabilities/model3d.tripo-v3-5/capability.js";
export { SUNO_BASE_URL, SUNO_V6_MODEL } from "../capabilities/audio.suno-v6/capability.js";
export { ARK_BASE_URL, ARK_ERRORS_DOC } from "../capabilities/_shared/ark.js";

/** 本包当前维护的全部能力（不含 archive/ 里已归档的定义） */
export const capabilities: readonly CapabilityDef[] = [
  seedream5Pro,
  seedream55,
  seedance25Standard,
  seedance25Flash,
  gptImage26Sunburst,
  gptImage26Flare,
  gemini3ProImage,
  gemini31FlashImage,
  geminiNanoBanana21,
  qwenImage3Pro,
  wan27ImagePro,
  wan27T2v,
  wan27I2v,
  klingV3,
  minimaxH3,
  elevenlabsV4,
  tripoV35,
  sunoV6,
];
