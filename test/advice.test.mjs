import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advise, injectNotice } from '../lib/advice.js'

test('time-like names get a refresh-interval repair', () => {
  const text = advise({
    layer: 'context',
    cause: 'changed',
    index: 0,
    currentName: 'time-context',
    stablePrefixBytes: 0,
    totalBytes: 40,
  })
  assert.match(text, /Clock, cwd/)
  assert.match(text, /refresh interval/)
})

test('memory-like names get a freeze-and-append repair', () => {
  const text = advise({
    layer: 'system',
    cause: 'changed',
    index: 2,
    currentName: 'memory:wiki',
    stablePrefixBytes: 800,
    totalBytes: 1200,
  })
  assert.match(text, /Freeze a session-start snapshot/)
})

test('appended parts are called cache-friendly', () => {
  const text = advise({
    layer: 'system',
    cause: 'appended',
    index: 4,
    currentName: 'tool:extra',
    stablePrefixBytes: 100,
    totalBytes: 140,
  })
  assert.match(text, /cache-friendly/)
})

test('inject notice is stable for the same bust', () => {
  const bust = {
    layer: 'system',
    cause: 'changed',
    index: 0,
    currentName: 'cwd',
    stablePrefixBytes: 0,
    totalBytes: 20,
  }
  assert.equal(injectNotice(bust), injectNotice(bust))
  assert.match(injectNotice(bust), /^\[cache-coach\]/)
})
