/**
 * /cache-coach slash command. Dispatches without a model turn.
 *
 * @module dsh-cache-coach/commands
 */

import { formatReport } from './format.js'
import type { CacheCoachStore } from './coach.js'
import { sessionIdOf } from './session-id.js'
import type { CommandInvocation, CommandResult } from './types.js'

/**
 * Handle /cache-coach [sessionId].
 * @param store - session traces.
 * @param invocation - command invocation.
 */
export function handleCacheCoachCommand(store: CacheCoachStore, invocation: CommandInvocation): CommandResult {
  const raw = invocation.rawInput.trim()
  const sessionId = raw !== '' ? raw : sessionIdOf(invocation.agent)
  return { kind: 'success', text: formatReport(store.get(sessionId)) }
}
