# aigc-capabilities

[![npm](https://img.shields.io/npm/v/@miragari/aigc-capabilities.svg)](https://www.npmjs.com/package/@miragari/aigc-capabilities)
[![license](https://img.shields.io/npm/l/@miragari/aigc-capabilities.svg)](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/LICENSE)

**AIGC capability definitions** for [@miragari/async-exec](https://github.com/maoxinxin-xd/async-exec), the schema-driven async task executor.
Every definition **calls the vendor's official API directly** and carries scenarios, rules (who enforces them, with evidence), an error catalog
and its verification status. Submit, get a taskId at once, and let the executor drive the task to completion.

[中文](https://github.com/maoxinxin-xd/aigc-capabilities/blob/main/README.md)

## Capabilities

| Capability id | What | Scenarios | Status |
|---|---|---|---|
| `image.seedream-5-pro` | Volcengine Ark Seedream 5.0 pro (synchronous) | `generate` text/image-to-image, multi-image fusion · `layers` layer decomposition · `rgba` transparent output | ✅ live-verified (`stable`) |
| `image.seedream-5-5` | Volcengine Ark Seedream 5.5 (synchronous, latest flagship) | `generate` text/image-to-image, 4K · `layers` layer decomposition with options · `rgba` transparent output | ✅ live-verified (`stable`) |
| `video.seedance-2-5` | Volcengine Ark Seedance 2.5 (async jobs) | `text` · `first_frame` · `first_last_frame` · `reference` · `edit` · `extend` | ✅ live-verified (`stable`) |
| `video.seedance-2-5-flash` | Volcengine Ark Seedance 2.5 flash (async jobs) | same, with lower reference limits and resolutions | ✅ live-verified (`stable`) |
| `image.gpt-image-2-6-sunburst` | OpenAI GPT Image 2.6 Sunburst (synchronous, high precision) | `generate` text-to-image · `edit` JSON image/mask editing | ✅ live-verified (`stable`) |
| `image.gpt-image-2-6-flare` | OpenAI GPT Image 2.6 Flare (synchronous, fast) | `generate` text-to-image · `edit` JSON image/mask editing | ✅ live-verified (`stable`) |
| `image.gemini-3-pro-image` | Google Gemini 3 Pro Image (synchronous, supports compatible proxies via `BASE_URL`) | single schema (`contents` for text/image-to-image) | ✅ live-verified (`stable`) |
| `image.gemini-3-1-flash-image` | Google Gemini 3.1 Flash Image (synchronous, supports compatible proxies via `BASE_URL`) | same, with 512–4K and ultrawide/ultratall ratios | ✅ live-verified (`stable`) |
| `image.gemini-nano-banana-2-1` | Google Gemini Nano Banana 2.1 (synchronous, supports compatible proxies via `BASE_URL`) | same, 1K–4K and ultrawide/ultratall ratios | 🧪 not live-verified (`experimental`) |
| `image.qwen-image-3-pro` | Alibaba DashScope Qwen Image 3.0 Pro (synchronous) | single schema (`messages` for text/image-to-image) | ✅ live-verified (`stable`) |
| `image.wan-2-7-image-pro` | Alibaba DashScope Wan 2.7 Image Pro (synchronous) | single schema (`messages` with `1K`/`2K`/`4K` and `thinking_mode`) | ✅ live-verified (`stable`) |
| `video.wan-2-7-t2v` | Alibaba DashScope Wan 2.7 Text-to-Video (async jobs) | single schema (720P/1080P, `ratio`, 2–15s, optional audio) | ✅ live-verified (`stable`) |
| `video.wan-2-7-i2v` | Alibaba DashScope Wan 2.7 Image-to-Video (async jobs) | `first_frame` · `first_last_frame` (optional driving audio, 720P/1080P, 2–15s) | ✅ live-verified (`stable`) |
| `video.kling-v3` | Kling V3 Video Generation (async jobs, HS256 JWT) | `text` text-to-video · `image` image/first-last-frame video (3–15s) | ✅ live-verified (`stable`) |
| `video.minimax-h3` | MiniMax H3 / Hailuo 3 Video Generation (async jobs, v2 API) | `text` · `first_frame` · `first_last_frame` · `reference` (480P/768P/2K, 4–15s) | ✅ live-verified (`stable`) |
| `audio.elevenlabs-v4` | ElevenLabs V4 Text-to-Speech (sync JSON + timestamps) | single schema (Base64 audio + character-level alignment) | ✅ live-verified (`stable`) |
| `model3d.tripo-v3-5` | Tripo3D v3.5 3D Generation (async jobs with progress) | `text` text-to-model · `image` image-to-model (PBR GLB) | ✅ live-verified (`stable`) |
| `audio.suno-v6` | Suno V6 Music Generation (async jobs via SunoAPI.org) | `simple` prompt mode · `custom` style/title/lyrics mode | ✅ live-verified (`stable`) |

Fields, rules and error catalogs are in each directory's generated `CAPABILITY.md`. 🧪 means `status: experimental`; it becomes `stable` with a `verified` record after real calls pass.

## Install and use

```bash
npm install @miragari/async-exec @miragari/aigc-capabilities
```

```ts
import { createExecutor, envSecrets, MemoryStore } from "@miragari/async-exec";
import { capabilities } from "@miragari/aigc-capabilities";

// Secrets come from environment variables only (e.g. ARK_API_KEY), never from files
const executor = await createExecutor({ store: new MemoryStore(), secrets: envSecrets() }, capabilities);

const { taskId } = await executor.submit("image.seedream-5-pro#generate", { prompt: "an orange cat in a red scarf", size: "2K" });
const task = await executor.wait(taskId);
```

- Just one capability: `import { seedream5Pro } from "@miragari/aigc-capabilities"`.
- No TypeScript / another language: the JSON definitions ship with the package at `@miragari/aigc-capabilities/capabilities/<id>/capability.json` (register with `registerFile` in Node).
- Through a gateway or another region: override the `BASE_URL` deployment config, e.g. `createExecutor({ config: { BASE_URL: "https://…/api/v3" }, … })`.
- The entry depends only on `@miragari/async-exec/core`, so it works in browsers and plugin sandboxes.

## Principles

- **Direct to each vendor's official API.** Gateways, proxies and host channels are other ways to execute and get their own capability ids (the definition via the Cindy plugin host lives in [async-exec-cindy](https://github.com/maoxinxin-xd/async-exec-cindy)).
- **Model versions are different capability ids**; scenarios split one model's uses only when their field rules differ.
- **Rules need evidence**: official docs, tests in this repo, or sanitized real responses; `npm run validate` checks every evidence path exists.
- **Paid real calls need consent first**; secrets are passed via environment variables only.

`archive/` keeps retired definitions (such as the Seedream 5.0 pro definition used through the Cindy LLM gateway while validating the SDK) for their real-call fixtures; it is not published to npm.

## Development

```bash
npm test                     # tests (local mock upstream, no network)
npm run validate             # validate every definition: meta-schema, templates, scenarios, examples, evidence paths
npm run capabilities:build   # capability.ts → capability.json / CAPABILITY.md
npm run capabilities:check   # are generated files up to date?
npm run cap -- dry-run capabilities/image.seedream-5-pro --scenario layers   # show the exact request without sending it
ARK_API_KEY=… npm run live:seedream-pro   # real calls (costs money)
```

Agents working in this repository: start with [AGENTS.md](AGENTS.md).

## License

MIT
