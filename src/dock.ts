/**
 * Compact JSON the composer dock polls. Chinese labels are product copy.
 *
 * @module dsh-cache-coach/dock
 */

import { advise } from './advice.js'
import type { SessionTrace } from './coach.js'
import { formatStatusLine, formatVerdict } from './format.js'

/** Payload fetched by the Web dock. */
export interface CacheCoachDockStatus {
  ok: true
  sessionId: string | null
  kind: 'empty' | 'first-turn' | 'stable' | 'bust'
  tone: 'muted' | 'ok' | 'warn'
  label: string
  hint: string
  report: string | null
}

function pct(value: number): string {
  return `${Math.round(value * 1000) / 10}%`
}

function emptyStatus(sessionId: string | null): CacheCoachDockStatus {
  return {
    ok: true,
    sessionId,
    kind: 'empty',
    tone: 'muted',
    label: '缓存 · 等待首次',
    hint: '说一句话后，这里会显示前缀是否可复用。点此可开关显示。',
    report: null,
  }
}

/**
 * Build the dock payload for one session (or the most recently touched).
 * @param trace - session trace.
 */
export function dockStatus(trace: SessionTrace | undefined): CacheCoachDockStatus {
  if (trace === undefined || trace.steps.length === 0) {
    return emptyStatus(trace?.sessionId ?? null)
  }
  const step = trace.steps[trace.steps.length - 1]
  if (step === undefined) return emptyStatus(trace.sessionId)
  const hit = step.usage?.hitRatio
  const hitText = hit === null || hit === undefined ? '' : ` · 命中 ${pct(hit)}`
  if (step.verdict.kind === 'first-turn') {
    return {
      ok: true,
      sessionId: trace.sessionId,
      kind: 'first-turn',
      tone: 'muted',
      label: `缓存 · 冷启动${hitText}`,
      hint: '第一次组装没有可复用前缀，这是正常现象。',
      report: formatStatusLine(step),
    }
  }
  if (step.verdict.kind === 'stable') {
    return {
      ok: true,
      sessionId: trace.sessionId,
      kind: 'stable',
      tone: 'ok',
      label: `缓存 · 前缀稳定${hitText}`,
      hint: '系统提示与工具目录相对上一拍没有改写。',
      report: formatStatusLine(step),
    }
  }
  const advice = advise(step.verdict.primary)
  const name = step.verdict.primary.currentName ?? step.verdict.primary.previousName ?? '?'
  return {
    ok: true,
    sessionId: trace.sessionId,
    kind: 'bust',
    tone: 'warn',
    label: `缓存 miss · ${step.verdict.primary.layer} ${name}${hitText}`,
    hint: advice,
    report: `${formatVerdict(step.verdict)}\n${advice}`,
  }
}
