/**
 * Host HTTP face for the composer dock.
 *
 * @module dsh-cache-coach/http
 */

import type { CacheCoachStore } from './coach.js'
import { dockStatus } from './dock.js'
import type { PluginContext } from './types.js'

function sendJson(
  res: { writeHead(status: number, headers?: Record<string, string>): void; end(body?: string): void },
  status: number,
  body: unknown,
): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

function sessionIdFromUrl(url: string | undefined): string | undefined {
  if (url === undefined) return undefined
  try {
    const parsed = new URL(url, 'http://127.0.0.1')
    const value = parsed.searchParams.get('sessionId') ?? parsed.searchParams.get('session')
    return value !== null && value.trim() !== '' ? value.trim() : undefined
  } catch {
    return undefined
  }
}

/**
 * Register GET /api/dsh-cache-coach/status
 * @param ctx - host context with webServer.
 * @param store - session traces.
 */
export function registerCacheCoachHttp(ctx: PluginContext, store: CacheCoachStore): void {
  ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-cache-coach/status',
    handler(req, res) {
      const id = sessionIdFromUrl(req.url)
      const trace = id !== undefined ? store.get(id) : store.lastTouched()
      sendJson(res, 200, dockStatus(trace))
    },
  })
}
