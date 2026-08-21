import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveConfig } from '../lib/config.js'

test('defaults', () => {
  assert.deepEqual(resolveConfig(null), {
    injectAdvice: false,
    maxSessions: 32,
    maxSteps: 40,
  })
})

test('accepts explicit values', () => {
  assert.deepEqual(resolveConfig({ injectAdvice: true, maxSessions: 8, maxSteps: 5 }), {
    injectAdvice: true,
    maxSessions: 8,
    maxSteps: 5,
  })
})

test('rejects non-boolean injectAdvice', () => {
  assert.throws(() => resolveConfig({ injectAdvice: 'yes' }), /injectAdvice must be a boolean/)
})

test('rejects non-positive maxSessions', () => {
  assert.throws(() => resolveConfig({ maxSessions: 0 }), /maxSessions must be an integer >= 1/)
  assert.throws(() => resolveConfig({ maxSessions: 1.5 }), /maxSessions must be an integer >= 1/)
})
