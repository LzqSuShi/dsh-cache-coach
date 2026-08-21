import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CacheCoachStore } from '../lib/coach.js'
import { snapshotAssembly } from '../lib/fingerprint.js'
import { formatReport } from '../lib/format.js'

function snap(text) {
  return snapshotAssembly({
    sections: [{ name: 'persona', text }],
    contexts: [],
    tools: [],
  })
}

test('records first-turn then a bust then usage', () => {
  const store = new CacheCoachStore(4, 8)
  const first = store.record('s1', snap('hello'))
  assert.equal(first.verdict.kind, 'first-turn')
  const second = store.record('s1', snap('hello world'))
  assert.equal(second.verdict.kind, 'bust')
  store.attachUsage('s1', { inputTokens: 200, cacheReadTokens: 50, outputTokens: 10 })
  const latest = store.latest('s1')
  assert.equal(latest.usage.cacheReadTokens, 50)
  assert.equal(latest.usage.inputTokens, 200)
  assert.ok(Math.abs(latest.usage.hitRatio - 50 / 250) < 1e-9)
})

test('usage arriving before an assembly is applied to the next record', () => {
  const store = new CacheCoachStore(4, 8)
  store.attachUsage('s2', { inputTokens: 10, cacheReadTokens: 90, outputTokens: 1 })
  const step = store.record('s2', snap('x'))
  assert.equal(step.usage.cacheReadTokens, 90)
})

test('drops oldest sessions past the cap', () => {
  const store = new CacheCoachStore(2, 4)
  store.record('a', snap('a'))
  store.record('b', snap('b'))
  store.record('c', snap('c'))
  assert.equal(store.get('a'), undefined)
  assert.ok(store.get('b'))
  assert.ok(store.get('c'))
})

test('caps steps per session', () => {
  const store = new CacheCoachStore(2, 3)
  store.record('s', snap('1'))
  store.record('s', snap('2'))
  store.record('s', snap('3'))
  store.record('s', snap('4'))
  assert.equal(store.get('s').steps.length, 3)
  assert.equal(store.get('s').steps[0].snapshot.sections[0].bytes, Buffer.byteLength('2'))
})

test('report mentions empty state', () => {
  assert.match(formatReport(undefined), /no assemblies recorded/)
})

test('report includes the bust and the prefix map', () => {
  const store = new CacheCoachStore(4, 8)
  store.record('s', snap('one'))
  store.record('s', snap('two'))
  const text = formatReport(store.get('s'))
  assert.match(text, /prefix bust/)
  assert.match(text, /persona/)
  assert.match(text, /system sections/)
})

test('lastTouched returns the LRU tail', () => {
  const store = new CacheCoachStore(4, 8)
  assert.equal(store.lastTouched(), undefined)
  store.record('a', snap('one'))
  store.record('b', snap('two'))
  assert.equal(store.lastTouched().sessionId, 'b')
})
