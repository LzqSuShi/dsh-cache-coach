/**
 * dsh-cache-coach — prefix-cache diagnosis for DeepSeek Harness.
 *
 * Listens to system-prompt/assemble, fingerprints the delivered sections,
 * tools, and runtime contexts, then names the first contribution that would
 * bust KV-cache reuse. Correlates with assistant/message usage.cacheReadTokens
 * when the provider reports it. Optional inject is off by default so the
 * plugin does not write into the prefix it is measuring.
 *
 * @module dsh-cache-coach
 */

import { injectNotice } from './advice.js'
import { handleCacheCoachCommand } from './commands.js'
import { CacheCoachStore } from './coach.js'
import { resolveConfig, type CacheCoachConfig } from './config.js'
import { snapshotAssembly } from './fingerprint.js'
import { sessionIdOf } from './session-id.js'
import { buildReportTool, sessionIdFromExec } from './tools.js'
import { registerCacheCoachHttp } from './http.js'
import type {
  AssembleContext,
  PluginContext,
  PromptAssembly,
  SessionEvent,
  TokenUsage,
} from './types.js'

export const name = 'cache-coach'
export const inject = ['tools', 'commands', 'webServer']

export type { CacheCoachConfig, ResolvedCacheCoachConfig } from './config.js'

/**
 * Plugin entry.
 * @param ctx - host context.
 * @param config - row config.
 */
export function apply(ctx: PluginContext, config?: CacheCoachConfig | null): void {
  const cfg = resolveConfig(config)
  const store = new CacheCoachStore(cfg.maxSessions, cfg.maxSteps)
  const lastInject = new Map<string, string>()

  ctx.tools.register(buildReportTool(store, sessionIdFromExec))

  ctx.commands.register({
    name: 'cache-coach',
    description: 'Show the prefix-cache map and the first contribution that changed since the last model request.',
    input: { hint: 'optional session id' },
    handler: (invocation) => handleCacheCoachCommand(store, invocation),
  })

  registerCacheCoachHttp(ctx, store)

  ctx.on(
    'system-prompt/assemble',
    (async (
      _assembly: PromptAssembly,
      context: AssembleContext,
      next: () => Promise<PromptAssembly>,
    ): Promise<PromptAssembly> => {
      const result = await next()
      const sessionId = sessionIdOf(context.agent ?? context.scope)
      const snapshot = snapshotAssembly(result)
      const recorded = store.record(sessionId, snapshot)
      if (cfg.injectAdvice && recorded.verdict.kind === 'bust') {
        const notice = injectNotice(recorded.verdict.primary)
        if (lastInject.get(sessionId) !== notice) {
          lastInject.set(sessionId, notice)
          try {
            context.agent?.inject?.({
              content: [{ type: 'text', text: notice }],
              source: { kind: 'plugin', plugin: name },
            })
          } catch {
            // Agent already disposed; the next live session starts empty.
          }
        }
      }
      return result
    }) as (...args: never[]) => unknown,
  )

  ctx.on(
    'session/event',
    ((session: { id?: unknown }, event: SessionEvent) => {
      if (event?.type !== 'assistant/message') return
      const usage = event.data?.usage as TokenUsage | undefined
      store.attachUsage(sessionIdOf(session), usage)
    }) as (...args: never[]) => unknown,
  )
}

export { resolveConfig } from './config.js'
export { snapshotAssembly } from './fingerprint.js'
export { diffSnapshots } from './diff.js'
export { advise } from './advice.js'
export { CacheCoachStore } from './coach.js'
export { formatReport } from './format.js'
