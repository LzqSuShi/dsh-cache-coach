/**
 * Per-session LRU of assembly snapshots, verdicts, and later cache-hit usage.
 *
 * @module dsh-cache-coach/coach
 */

import { advise } from './advice.js'
import { diffSnapshots, type PrefixVerdict } from './diff.js'
import type { AssemblySnapshot } from './fingerprint.js'
import type { TokenUsage } from './types.js'

/** One recorded model request. */
export interface CoachStep {
  at: string
  turn?: number
  step?: number
  snapshot: AssemblySnapshot
  verdict: PrefixVerdict
  advice?: string
  usage?: {
    inputTokens: number
    cacheReadTokens: number
    cacheWriteTokens: number
    outputTokens: number
    hitRatio: number | null
  }
}

/** In-memory session trace. */
export interface SessionTrace {
  sessionId: string
  steps: CoachStep[]
}

function usageView(usage: TokenUsage | undefined): CoachStep['usage'] | undefined {
  if (usage === undefined) return undefined
  const inputTokens = Number.isFinite(usage.inputTokens) ? Math.max(0, usage.inputTokens ?? 0) : 0
  const cacheReadTokens = Number.isFinite(usage.cacheReadTokens) ? Math.max(0, usage.cacheReadTokens ?? 0) : 0
  const cacheWriteTokens = Number.isFinite(usage.cacheWriteTokens) ? Math.max(0, usage.cacheWriteTokens ?? 0) : 0
  const outputTokens = Number.isFinite(usage.outputTokens) ? Math.max(0, usage.outputTokens ?? 0) : 0
  const billedInput = inputTokens + cacheReadTokens + cacheWriteTokens
  return {
    inputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens,
    hitRatio: billedInput > 0 ? cacheReadTokens / billedInput : null,
  }
}

function adviceFor(verdict: PrefixVerdict): string | undefined {
  return verdict.kind === 'bust' ? advise(verdict.primary) : undefined
}

/**
 * Bounded per-session store.
 */
export class CacheCoachStore {
  private readonly traces = new Map<string, SessionTrace>()
  private readonly pendingUsage = new Map<string, TokenUsage>()

  /**
   * @param maxSessions - LRU session cap.
   * @param maxSteps - steps retained per session.
   */
  constructor(
    private readonly maxSessions: number,
    private readonly maxSteps: number,
  ) {}

  /**
   * Record an assembly for one session.
   * @param sessionId - opaque session id.
   * @param snapshot - current fingerprint.
   * @param meta - optional turn/step from the caller.
   * @returns the new step.
   */
  record(sessionId: string, snapshot: AssemblySnapshot, meta?: { turn?: number; step?: number }): CoachStep {
    const trace = this.touch(sessionId)
    const previous = trace.steps[trace.steps.length - 1]?.snapshot
    const verdict = diffSnapshots(previous, snapshot)
    const queued = this.pendingUsage.get(sessionId)
    this.pendingUsage.delete(sessionId)
    const step: CoachStep = {
      at: new Date().toISOString(),
      turn: meta?.turn,
      step: meta?.step,
      snapshot,
      verdict,
      advice: adviceFor(verdict),
      usage: usageView(queued),
    }
    trace.steps.push(step)
    if (trace.steps.length > this.maxSteps) {
      trace.steps.splice(0, trace.steps.length - this.maxSteps)
    }
    return step
  }

  /**
   * Attach provider usage to the latest step of a session. If no step exists
   * yet, the usage is queued for the next record().
   * @param sessionId - opaque session id.
   * @param usage - assistant/message usage.
   */
  attachUsage(sessionId: string, usage: TokenUsage | undefined): void {
    if (usage === undefined) return
    const trace = this.traces.get(sessionId)
    const last = trace?.steps[trace.steps.length - 1]
    if (last === undefined) {
      this.pendingUsage.set(sessionId, usage)
      return
    }
    last.usage = usageView(usage)
  }

  /**
   * Latest step for a session.
   * @param sessionId - opaque session id.
   */
  latest(sessionId: string): CoachStep | undefined {
    const trace = this.traces.get(sessionId)
    return trace?.steps[trace.steps.length - 1]
  }

  /**
   * Full trace, or undefined.
   * @param sessionId - opaque session id.
   */
  get(sessionId: string): SessionTrace | undefined {
    return this.traces.get(sessionId)
  }

  /**
   * Most recently recorded session (LRU tail).
   */
  lastTouched(): SessionTrace | undefined {
    let last: SessionTrace | undefined
    for (const trace of this.traces.values()) last = trace
    return last
  }

  private touch(sessionId: string): SessionTrace {
    const existing = this.traces.get(sessionId)
    if (existing) {
      this.traces.delete(sessionId)
      this.traces.set(sessionId, existing)
      return existing
    }
    const created: SessionTrace = { sessionId, steps: [] }
    this.traces.set(sessionId, created)
    while (this.traces.size > this.maxSessions) {
      const oldest = this.traces.keys().next().value
      if (oldest === undefined) break
      this.traces.delete(oldest)
      this.pendingUsage.delete(oldest)
    }
    return created
  }
}
