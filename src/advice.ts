/**
 * Map a prefix bust onto a concrete repair. Names are matched against common
 * Harness and community-plugin contribution ids (time, memory, cwd, …).
 *
 * @module dsh-cache-coach/advice
 */

import type { CacheLayer, ListBust } from './diff.js'

const DYNAMIC_NAME = /(?:^|[:/_-])(time|clock|date|datetime|timezone|cwd|pwd|workspace|weather|battery|location|hostname)(?:$|[:/_-])/iu
const MEMORY_NAME = /(?:^|[:/_-])(memory|mem|recall|wiki|soul|persona|profile|handoff|engram)(?:$|[:/_-])/iu

function layerLabel(layer: CacheLayer): string {
  switch (layer) {
    case 'system': return 'system-prompt section'
    case 'tools': return 'tool catalog'
    case 'context': return 'runtime context (user-role snapshot)'
    case 'variables': return 'prompt variables'
    default: return layer
  }
}

function subject(bust: ListBust): string {
  return bust.currentName ?? bust.previousName ?? `(index ${bust.index})`
}

function causeClause(bust: ListBust): string {
  const name = subject(bust)
  switch (bust.cause) {
    case 'changed': return `"${name}" changed its text`
    case 'inserted': return `"${name}" was inserted at index ${bust.index}`
    case 'removed': return `"${bust.previousName ?? name}" was removed at index ${bust.index}`
    case 'reordered': return `"${bust.previousName ?? name}" moved (list reordered at index ${bust.index})`
    case 'appended': return `"${name}" was appended after a stable prefix`
    default: return `"${name}" changed`
  }
}

/**
 * One-line diagnosis plus a repair the user can apply in cordis.yml or the
 * offending plugin. Appended parts are cheaper than a rewrite at index 0.
 * @param bust - first mismatch.
 * @returns advice.
 */
export function advise(bust: ListBust): string {
  const name = subject(bust)
  const where = layerLabel(bust.layer)
  const what = causeClause(bust)

  if (bust.layer === 'variables') {
    return `${where} changed. Keep {{variable}} values that sit in early system sections stable for the session (model id, persona), or move them out of interpolated prefix text.`
  }

  if (bust.cause === 'appended') {
    return `${where} ${what}. Appending after a frozen prefix is cache-friendly. Leave earlier contributions untouched.`
  }

  if (DYNAMIC_NAME.test(name)) {
    return `${where} ${what}. Clock, cwd, host, and similar facts change every turn — inject them as a late runtime context with a refresh interval, never rewrite an early system-prompt section.`
  }

  if (MEMORY_NAME.test(name)) {
    return `${where} ${what}. Memory that rewrites a block in the prefix busts the whole request. Freeze a session-start snapshot and append new facts after it (or load on demand with a tool).`
  }

  if (bust.layer === 'tools') {
    return `${where} ${what}. A changing tool list (MCP connect/disconnect, progressive disclosure that reorders the catalog) busts cache from that schema onward. Keep the eager core catalog identical across steps; lazy-load long-tail tools behind a stable router.`
  }

  if (bust.index === 0) {
    return `${where} ${what} at the start of the prefix, so almost no previous tokens can be reused. Move volatile text to the end of the system prompt or to a runtime context.`
  }

  return `${where} ${what}. Everything after this contribution is uncached. Keep it byte-identical across steps, or move it behind contributions that stay frozen.`
}

/**
 * Compact inject body. Must stay identical for the same bust fingerprint so
 * the inject itself does not keep breaking later prefixes.
 * @param bust - first mismatch.
 * @returns one paragraph, no timestamps.
 */
export function injectNotice(bust: ListBust): string {
  return `[cache-coach] Prefix likely missed from ${layerLabel(bust.layer)} ${subject(bust)} (${bust.cause}). ${advise(bust)}`
}
