/**
 * Stable short fingerprints. SHA-256 is truncated so reports stay readable
 * while collisions stay implausible for prompt text.
 *
 * @module dsh-cache-coach/hash
 */

import { createHash } from 'node:crypto'

/** Truncated hex length. 16 hex chars = 64 bits. */
export const FINGERPRINT_HEX_LENGTH = 16

/**
 * SHA-256 fingerprint of UTF-8 bytes, truncated.
 * @param text - input text.
 * @returns lowercase hex prefix.
 */
export function fingerprint(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, FINGERPRINT_HEX_LENGTH)
}

/**
 * UTF-8 byte length.
 * @param text - input text.
 * @returns byte count.
 */
export function utf8Bytes(text: string): number {
  return Buffer.byteLength(text, 'utf8')
}

/**
 * Canonical JSON for tool schemas. Key order follows JSON.stringify, which is
 * insertion order; the harness emits schemas deterministically per assembly.
 * @param value - JSON-compatible value.
 * @returns canonical JSON string.
 */
export function stableJson(value: unknown): string {
  return JSON.stringify(value) ?? 'null'
}
