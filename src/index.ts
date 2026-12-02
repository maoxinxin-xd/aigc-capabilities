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
import { seedance25Standard } from "../capabilities/video.seedance-2-5/capability.js";
import { seedance25Flash } from "../capabilities/video.seedance-2-5-flash/capability.js";

export { seedream5Pro, seedance25Standard, seedance25Flash };
export { SEEDREAM_5_PRO_MODEL, IMAGES_PATH } from "../capabilities/image.seedream-5-pro/capability.js";
export { seedance25, SEEDANCE_2_5, SEEDANCE_2_5_FLASH, TASKS_PATH, type SeedanceVariant } from "../capabilities/_shared/seedance-2-5.js";
export { ARK_BASE_URL, ARK_ERRORS_DOC } from "../capabilities/_shared/ark.js";

/** 本包当前维护的全部能力（不含 archive/ 里已归档的定义） */
export const capabilities: readonly CapabilityDef[] = [seedream5Pro, seedance25Standard, seedance25Flash];
