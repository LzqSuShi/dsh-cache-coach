/**
 * Snapshot one prompt assembly as ordered hashes. Comparison of two snapshots
 * finds the first layer that would break a prefix cache.
 *
 * @module dsh-cache-coach/fingerprint
 */

import { fingerprint, stableJson, utf8Bytes } from './hash.js'
import type { PromptAssembly } from './types.js'

/** One hashed contribution. */
export interface HashedPart {
  name: string
  bytes: number
  hash: string
}

/** Prefix-relevant snapshot of one assembly. */
export interface AssemblySnapshot {
  sections: HashedPart[]
  tools: HashedPart[]
  contexts: HashedPart[]
  variablesHash: string
  sectionBytes: number
  toolBytes: number
  contextBytes: number
}

function hashPart(name: string, text: string): HashedPart {
  return { name, bytes: utf8Bytes(text), hash: fingerprint(text) }
}

function hashTool(tool: { name: string; description?: string; parameters?: unknown }): HashedPart {
  const body = `${tool.name}\n${tool.description ?? ''}\n${stableJson(tool.parameters ?? null)}`
  return hashPart(tool.name, body)
}

/**
 * Fingerprint an assembly. Empty or missing arrays become empty lists.
 * @param assembly - waterfall result.
 * @returns snapshot.
 */
export function snapshotAssembly(assembly: PromptAssembly | null | undefined): AssemblySnapshot {
  const source: PromptAssembly = assembly ?? { sections: [], contexts: [], tools: [] }
  const sections = (source.sections ?? []).map((section) => hashPart(section.name, section.text ?? ''))
  const tools = (source.tools ?? []).map((tool) => hashTool(tool))
  const contexts = (source.contexts ?? []).map((context) => hashPart(context.name, context.text ?? ''))
  const variables = source.variables ?? {}
  const variablePairs = Object.keys(variables).sort().map((key) => `${key}=${variables[key] ?? ''}`)
  return {
    sections,
    tools,
    contexts,
    variablesHash: fingerprint(variablePairs.join('\n')),
    sectionBytes: sections.reduce((sum, part) => sum + part.bytes, 0),
    toolBytes: tools.reduce((sum, part) => sum + part.bytes, 0),
    contextBytes: contexts.reduce((sum, part) => sum + part.bytes, 0),
  }
}
