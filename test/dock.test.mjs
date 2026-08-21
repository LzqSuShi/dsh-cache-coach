import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CacheCoachStore } from '../lib/coach.js'
import { dockStatus } from '../lib/dock.js'
import { snapshotAssembly } from '../lib/fingerprint.js'

function snap(text) {
  return snapshotAssembly({
    sections: [{ name: 'persona', text }],
    contexts: [],
    tools: [],
  })
}

test('empty dock waits for first request', () => {
  const status = dockStatus(undefined)
  assert.equal(status.kind, 'empty')
  assert.match(status.label, /缓存/)
})

test('bust dock names the changed section', () => {
  const store = new CacheCoachStore(4, 8)
  store.record('s', snap('one'))
  store.record('s', snap('two'))
  const status = dockStatus(store.get('s'))
  assert.equal(status.kind, 'bust')
  assert.equal(status.tone, 'warn')
  assert.match(status.label, /persona/)
})
