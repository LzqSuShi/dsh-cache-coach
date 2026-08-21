/**
 * Model-facing cache_coach_report tool. Read-only; the description is a
 * stable literal so registering the tool does not itself churn the catalog
 * text across steps.
 *
 * @module dsh-cache-coach/tools
 */

import { formatReport } from './format.js'
import type { CacheCoachStore } from './coach.js'
import { sessionIdOf } from './session-id.js'
import type { ContentBlock, ToolDefinition } from './types.js'

function compileParameters(): ToolDefinition['parameters'] {
  return {
    type: 'object',
    properties: {
      sessionId: {
        type: 'string',
        description: 'Session id to inspect. Omit to use the calling agent session.',
      },
    },
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

/**
 * Build the report tool bound to the live store.
 * @param store - session traces.
 * @param currentSession - fallback session id from the execute context.
 */
export function buildReportTool(
  store: CacheCoachStore,
  currentSession: (exec: unknown) => string,
): ToolDefinition {
  return {
    name: 'cache_coach_report',
    description:
      'Read-only prefix-cache diagnosis for this DeepSeek Harness session. '
      + 'Returns the ordered system-prompt / tool / runtime-context fingerprint map, '
      + 'the first contribution that changed since the previous model request, '
      + 'repair advice, and the provider cache-hit tokens when the last assistant '
      + 'message reported usage. Call when asked why a turn was expensive, why '
      + 'prompt cache missed, or what is rewriting the system prompt.',
    parameters: compileParameters(),
    output: {
      schema: { type: 'string' },
      render(_args: unknown, value: unknown): ContentBlock[] {
        return [{ type: 'text', text: typeof value === 'string' ? value : String(value) }]
      },
    },
    async execute(args: unknown, exec: unknown): Promise<string> {
      const record = asRecord(args)
      const rawId = record.sessionId
      const sessionId = typeof rawId === 'string' && rawId.trim() !== ''
        ? rawId.trim()
        : currentSession(exec)
      return formatReport(store.get(sessionId))
    },
  }
}

/**
 * Session id from a tool execution object (`exec.agent.session`).
 * @param exec - tool execution.
 */
export function sessionIdFromExec(exec: unknown): string {
  if (exec && typeof exec === 'object') {
    const agent = (exec as { agent?: unknown }).agent
    return sessionIdOf(agent)
  }
  return 'unknown'
}
