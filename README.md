# dsh-cache-coach

Prefix-cache coach for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). After every model request it fingerprints the delivered system-prompt sections, tool schemas, and runtime contexts, names the **first contribution that changed**, and correlates that diagnosis with the provider's `cacheReadTokens`.

DeepSeek bills uncached input. Community plugins already show hit *rate*. This one answers **why this step missed**.

Installable with `dsh plugin add`. Independent of the harness source tree: no `@deepseek-ai/*` runtime dependency.

English | [中文](README.zh.md)

## Install

```sh
dsh plugin --profile web add github:LzqSuShi/dsh-cache-coach
```

Or clone and add a local checkout:

```sh
git clone https://github.com/LzqSuShi/dsh-cache-coach.git
cd dsh-cache-coach
npm install
npm test
dsh plugin --profile web add .
```

Restart `dsh web`. Confirm the row is in the composed tree:

```sh
dsh --profile web --dump-config
```

You should see `id: cache-coach` / `name: dsh-cache-coach`.

pnpm ≥10 may ask you to allow the `prepare` (TypeScript) build on first git install.

## Use

1. Talk to the agent as usual (at least two model steps in the same session).
2. Run **`/cache-coach`** in the composer — no model turn, prints the prefix map.
3. Or ask the agent to call **`cache_coach_report`**.

A report looks like:

```
cache-coach · session … · 4 step(s)
prefix bust: system[2] memory:wiki (changed); stable prefix 1840/2600 bytes (70.8%)
provider usage: cache-read 1200 + uncached-input 3100 + cache-write 0 → hit 27.9%

system-prompt section "memory:wiki" changed. Memory that rewrites a block in the prefix busts the whole request. Freeze a session-start snapshot and append new facts after it (or load on demand with a tool).

system sections (request prefix):
  0. harness:identity  412 B  a1b2c3d4e5f60718
  1. deployment:persona  980 B  …
  2. memory:wiki  760 B  …
tools:
  0. bash  …
runtime contexts:
  0. time-context  …
```

## What it measures

| Layer | Source | Why it matters |
|---|---|---|
| System sections | `system-prompt/assemble` | Concatenated system prompt. A rewrite at index 0 uncached almost everything. |
| Tools | same assembly's `tools` | A changing MCP/tool catalog often busts schema prefix. |
| Runtime contexts | assembly `contexts` | Time/cwd/memory injects become user-role snapshots and sit in the request prefix. |
| Provider hit | `assistant/message` `usage.cacheReadTokens` | Ground truth from DeepSeek (or any adapter that reports cache-read). |

The first mismatch is the bust point. Everything after it is treated as uncached. Appending a new section *after* a frozen prefix is reported as `appended` (cheap). Rewriting section 0 is the expensive case.

Repair hints are name-based: `time-context` / `cwd` → refresh interval + late inject; `memory` / `wiki` → freeze a session snapshot; tools → keep the eager catalog identical.

## Config

`cordis.patch.yml` (replace the whole `config` object if you override it from a profile patch):

```yaml
- insert:
    - id: cache-coach
      name: dsh-cache-coach
      config:
        injectAdvice: false
        maxSessions: 32
        maxSteps: 40
```

| Field | Default | Meaning |
|---|---|---|
| `injectAdvice` | `false` | When `true`, inject a **stable** one-line notice for the *next* request after a bust. Off by default: the notice would itself occupy prefix tokens. |
| `maxSessions` | `32` | LRU cap for in-memory traces. |
| `maxSteps` | `40` | Assemblies kept per session. |

Invalid config fails plugin load.

## How it attaches

- `inject: ['tools', 'commands']` — waits for the tool registry and slash-command registry. Cordis forbids reading `ctx.commands` without this declaration.
- Waterfall listener on `system-prompt/assemble` — **must** call `next()`, then fingerprints the returned assembly. It does not rewrite the prompt.
- `session/event` — copies `usage` off `assistant/message`.
- Optional `ctx.commands.register` for `/cache-coach`.

No files, no network, no credentials. Traces live in process memory and drop when the plugin unloads.

## Develop

```sh
npm install
npm run check
```

`prepare` runs `tsc` so a git install produces `lib/`.

## License

MIT
