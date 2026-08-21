/**
 * Plugin row config. Invalid values fail load.
 *
 * @module dsh-cache-coach/config
 */

/** Raw cordis.patch.yml config. */
export interface CacheCoachConfig {
  injectAdvice?: boolean
  maxSessions?: number
  maxSteps?: number
}

/** Fully resolved config. */
export interface ResolvedCacheCoachConfig {
  injectAdvice: boolean
  maxSessions: number
  maxSteps: number
}

const DEFAULTS: ResolvedCacheCoachConfig = {
  injectAdvice: false,
  maxSessions: 32,
  maxSteps: 40,
}

function requirePositiveInt(name: string, value: unknown, fallback: number): number {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be an integer >= 1, got ${String(value)}`)
  }
  return value
}

/**
 * Validate plugin config.
 * @param config - row config, possibly absent.
 * @returns resolved config.
 */
export function resolveConfig(config: CacheCoachConfig | undefined | null): ResolvedCacheCoachConfig {
  const cfg = config ?? {}
  if (cfg.injectAdvice !== undefined && typeof cfg.injectAdvice !== 'boolean') {
    throw new Error(`injectAdvice must be a boolean, got ${String(cfg.injectAdvice)}`)
  }
  return {
    injectAdvice: cfg.injectAdvice === true,
    maxSessions: Math.min(256, requirePositiveInt('maxSessions', cfg.maxSessions, DEFAULTS.maxSessions)),
    maxSteps: Math.min(400, requirePositiveInt('maxSteps', cfg.maxSteps, DEFAULTS.maxSteps)),
  }
}
