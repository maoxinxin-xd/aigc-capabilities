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
| `image.seedream-5-pro` | Volcengine Ark Seedream 5.0 pro (synchronous) | `generate` text/image-to-image, multi-image fusion · `layers` layer decomposition · `rgba` transparent output | 🧪 written from the official docs, not yet verified with a real call |
| `video.seedance-2-5` | Volcengine Ark Seedance 2.5 (async jobs) | `text` · `first_frame` · `first_last_frame` · `reference` · `edit` · `extend` | 🧪 same |
| `video.seedance-2-5-flash` | Volcengine Ark Seedance 2.5 flash | same, with lower reference limits and resolutions | 🧪 same |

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
