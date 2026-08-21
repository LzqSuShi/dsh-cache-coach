import assert from 'node:assert/strict'
import { test } from 'node:test'
import { snapshotAssembly } from '../lib/fingerprint.js'
import { fingerprint } from '../lib/hash.js'

test('empty assembly', () => {
  const snap = snapshotAssembly({ sections: [], contexts: [], tools: [] })
  assert.equal(snap.sections.length, 0)
  assert.equal(snap.tools.length, 0)
  assert.equal(snap.contexts.length, 0)
  assert.equal(snap.variablesHash, fingerprint(''))
})

test('section hash changes when text changes', () => {
  const a = snapshotAssembly({
    sections: [{ name: 'harness:identity', text: 'You are dsh.' }],
    contexts: [],
    tools: [],
  })
  const b = snapshotAssembly({
    sections: [{ name: 'harness:identity', text: 'You are dsh.\nToday is Tuesday.' }],
    contexts: [],
    tools: [],
  })
  assert.equal(a.sections[0].name, b.sections[0].name)
  assert.notEqual(a.sections[0].hash, b.sections[0].hash)
  assert.ok(b.sections[0].bytes > a.sections[0].bytes)
})

test('identical text yields identical hashes', () => {
  const assembly = {
    sections: [{ name: 'persona', text: 'Be precise.' }],
    contexts: [{ name: 'time-context', text: '2026-08-21T06:00:00Z' }],
    tools: [{ name: 'bash', description: 'Run a command.', parameters: { type: 'object' } }],
    variables: { model: 'deepseek-v4-flash' },
  }
  const a = snapshotAssembly(assembly)
  const b = snapshotAssembly(assembly)
  assert.deepEqual(a, b)
})

test('tool fingerprint includes description and parameters', () => {
  const base = { name: 'web_search', description: 'Search.', parameters: { type: 'object', properties: {} } }
  const a = snapshotAssembly({ sections: [], contexts: [], tools: [base] })
  const b = snapshotAssembly({
    sections: [],
    contexts: [],
    tools: [{ ...base, description: 'Search the public web.' }],
  })
  assert.notEqual(a.tools[0].hash, b.tools[0].hash)
})
