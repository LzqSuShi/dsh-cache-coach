/**
 * Compare two assembly snapshots and name the first prefix-breaking change.
 *
 * @module dsh-cache-coach/diff
 */

import type { AssemblySnapshot, HashedPart } from './fingerprint.js'

/** Layer of the model request that changed. */
export type CacheLayer = 'system' | 'tools' | 'context' | 'variables'

/** How the ordered list changed at the first mismatch. */
export type BustCause = 'changed' | 'inserted' | 'removed' | 'reordered' | 'appended'

/** First mismatch in an ordered hashed list. */
export interface ListBust {
  layer: CacheLayer
  cause: BustCause
  index: number
  previousName?: string
  currentName?: string
  previousHash?: string
  currentHash?: string
  stablePrefixBytes: number
  totalBytes: number
}

/** Outcome of comparing two snapshots. */
export type PrefixVerdict =
  | { kind: 'first-turn' }
  | { kind: 'stable' }
  | { kind: 'bust'; primary: ListBust; also: ListBust[] }

function sameParts(left: HashedPart[], right: HashedPart[]): boolean {
  if (left.length !== right.length) return false
  for (let i = 0; i < left.length; i += 1) {
    const a = left[i]
    const b = right[i]
    if (!a || !b || a.name !== b.name || a.hash !== b.hash) return false
  }
  return true
}

function causeAt(previous: HashedPart[], current: HashedPart[], index: number): BustCause {
  const prev = previous[index]
  const curr = current[index]
  if (prev === undefined && curr !== undefined) {
    return index === previous.length ? 'appended' : 'inserted'
  }
  if (prev !== undefined && curr === undefined) return 'removed'
  if (prev && curr && prev.name !== curr.name) {
    const moved = current.findIndex((part, j) => j > index && part.name === prev.name)
    return moved >= 0 ? 'reordered' : 'inserted'
  }
  return 'changed'
}

/**
 * Walk two ordered lists and stop at the first name/hash mismatch.
 * @param layer - which request layer the lists belong to.
 * @param previous - earlier snapshot parts.
 * @param current - later snapshot parts.
 * @returns bust or undefined when identical.
 */
export function diffParts(layer: CacheLayer, previous: HashedPart[], current: HashedPart[]): ListBust | undefined {
  const max = Math.max(previous.length, current.length)
  let stablePrefixBytes = 0
  for (let index = 0; index < max; index += 1) {
    const prev = previous[index]
    const curr = current[index]
    if (prev && curr && prev.name === curr.name && prev.hash === curr.hash) {
      stablePrefixBytes += curr.bytes
      continue
    }
    const totalBytes = current.reduce((sum, part) => sum + part.bytes, 0)
    return {
      layer,
      cause: causeAt(previous, current, index),
      index,
      previousName: prev?.name,
      currentName: curr?.name,
      previousHash: prev?.hash,
      currentHash: curr?.hash,
      stablePrefixBytes,
      totalBytes,
    }
  }
  return undefined
}

/**
 * Compare snapshots. System sections are the primary prefix; tools and
 * contexts are reported as additional busts when they also changed.
 * @param previous - earlier snapshot, or undefined on the first turn.
 * @param current - later snapshot.
 * @returns verdict.
 */
export function diffSnapshots(previous: AssemblySnapshot | undefined, current: AssemblySnapshot): PrefixVerdict {
  if (previous === undefined) return { kind: 'first-turn' }

  const sectionBust = diffParts('system', previous.sections, current.sections)
  const toolBust = diffParts('tools', previous.tools, current.tools)
  const contextBust = diffParts('context', previous.contexts, current.contexts)
  const variableBust = previous.variablesHash === current.variablesHash
    ? undefined
    : {
        layer: 'variables' as const,
        cause: 'changed' as const,
        index: 0,
        stablePrefixBytes: 0,
        totalBytes: 0,
      }

  const found = [sectionBust, toolBust, contextBust, variableBust].filter((item): item is ListBust => item !== undefined)
  if (found.length === 0 && sameParts(previous.sections, current.sections)) {
    return { kind: 'stable' }
  }
  if (found.length === 0) return { kind: 'stable' }
  const [primary, ...also] = found
  if (primary === undefined) return { kind: 'stable' }
  return { kind: 'bust', primary, also }
}

/**
 * Ratio of still-matching prefix bytes in a bust.
 * @param bust - list bust.
 * @returns 0..1, or 1 when the list is empty.
 */
export function stableRatio(bust: ListBust): number {
  if (bust.totalBytes <= 0) return 1
  return bust.stablePrefixBytes / bust.totalBytes
}
