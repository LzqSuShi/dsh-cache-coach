/**
 * Resolve an opaque session id from duck-typed agent or session objects.
 *
 * @module dsh-cache-coach/session-id
 */

/**
 * Stringify a session identity. Falls back to "unknown" so the first
 * diagnostic still has a bucket.
 * @param value - agent, session, or id.
 */
export function sessionIdOf(value: unknown): string {
  if (typeof value === 'string' && value.trim() !== '') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (value && typeof value === 'object') {
    const record = value as { id?: unknown; session?: { id?: unknown } }
    if (record.session !== undefined) return sessionIdOf(record.session)
    if (record.id !== undefined) return sessionIdOf(record.id)
  }
  return 'unknown'
}
