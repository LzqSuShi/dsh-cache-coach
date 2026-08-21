/**
 * Human-readable reports for the slash command and the model-facing tool.
 *
 * @module dsh-cache-coach/format
 */

import { advise } from './advice.js'
import { stableRatio, type ListBust, type PrefixVerdict } from './diff.js'
import type { AssemblySnapshot, HashedPart } from './fingerprint.js'
import type { CoachStep, SessionTrace } from './coach.js'

function pct(value: number): string {
  return `${Math.round(value * 1000) / 10}%`
}

function hitLine(step: CoachStep): string {
  const usage = step.usage
  if (usage === undefined) return 'provider usage: (not yet reported)'
  const hit = usage.hitRatio === null ? 'n/a' : pct(usage.hitRatio)
  return `provider usage: cache-read ${usage.cacheReadTokens} + uncached-input ${usage.inputTokens} + cache-write ${usage.cacheWriteTokens} → hit ${hit}`
}

function bustLine(bust: ListBust): string {
  const ratio = pct(stableRatio(bust))
  const name = bust.currentName ?? bust.previousName ?? '?'
  return `${bust.layer}[${bust.index}] ${name} (${bust.cause}); stable prefix ${bust.stablePrefixBytes}/${bust.totalBytes} bytes (${ratio})`
}

function mapLayer(title: string, parts: HashedPart[]): string[] {
  if (parts.length === 0) return [`${title}: (none)`]
  const lines = [`${title}:`]
  for (const [index, part] of parts.entries()) {
    lines.push(`  ${index}. ${part.name}  ${part.bytes} B  ${part.hash}`)
  }
  return lines
}

/**
 * One-line status for inject / compact UI.
 * @param step - latest step.
 */
export function formatStatusLine(step: CoachStep): string {
  const verdict = formatVerdict(step.verdict)
  return `${verdict} · ${hitLine(step)}`
}

/**
 * Short verdict.
 * @param verdict - prefix verdict.
 */
export function formatVerdict(verdict: PrefixVerdict): string {
  if (verdict.kind === 'first-turn') return 'first assembly (no prior prefix)'
  if (verdict.kind === 'stable') return 'prefix stable'
  return `prefix bust: ${bustLine(verdict.primary)}`
}

/**
 * Prefix map plus diagnosis for one snapshot.
 * @param snapshot - hashed assembly.
 * @param verdict - comparison against the previous step.
 */
export function formatMap(snapshot: AssemblySnapshot, verdict: PrefixVerdict): string {
  const lines: string[] = []
  lines.push(formatVerdict(verdict))
  if (verdict.kind === 'bust') {
    lines.push(advise(verdict.primary))
    for (const extra of verdict.also) {
      lines.push(`also: ${bustLine(extra)}`)
    }
  }
  lines.push('')
  lines.push(...mapLayer('system sections (request prefix)', snapshot.sections))
  lines.push(...mapLayer('tools', snapshot.tools))
  lines.push(...mapLayer('runtime contexts', snapshot.contexts))
  lines.push(`variables hash: ${snapshot.variablesHash}`)
  return lines.join('\n')
}

/**
 * Full session report.
 * @param trace - session trace.
 * @param limit - max recent steps to print.
 */
export function formatReport(trace: SessionTrace | undefined, limit = 8): string {
  if (trace === undefined || trace.steps.length === 0) {
    return 'cache-coach: no assemblies recorded for this session yet. Send a message so the agent takes a model step, then run /cache-coach again.'
  }
  const latest = trace.steps[trace.steps.length - 1]
  if (latest === undefined) {
    return 'cache-coach: empty trace.'
  }
  const lines: string[] = []
  lines.push(`cache-coach · session ${trace.sessionId} · ${trace.steps.length} step(s)`)
  lines.push(formatStatusLine(latest))
  lines.push('')
  lines.push(formatMap(latest.snapshot, latest.verdict))
  const start = Math.max(0, trace.steps.length - limit)
  if (trace.steps.length > 1) {
    lines.push('')
    lines.push(`recent steps (${start + 1}–${trace.steps.length}):`)
    for (let i = start; i < trace.steps.length; i += 1) {
      const step = trace.steps[i]
      if (step === undefined) continue
      const stamp = step.turn === undefined ? `#${i + 1}` : `turn ${step.turn} step ${step.step ?? '?'}`
      lines.push(`- ${stamp}: ${formatVerdict(step.verdict)} · ${hitLine(step)}`)
    }
  }
  return lines.join('\n')
}
