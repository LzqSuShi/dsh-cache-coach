import assert from 'node:assert/strict'
import { test } from 'node:test'
import { snapshotAssembly } from '../lib/fingerprint.js'
import { diffSnapshots } from '../lib/diff.js'

function snap(sections, tools = [], contexts = []) {
  return snapshotAssembly({ sections, tools, contexts })
}

test('first turn has no previous snapshot', () => {
  const current = snap([{ name: 'a', text: 'A' }])
  assert.deepEqual(diffSnapshots(undefined, current), { kind: 'first-turn' })
})

test('identical snapshots are stable', () => {
  const current = snap([{ name: 'a', text: 'A' }, { name: 'b', text: 'B' }])
  assert.equal(diffSnapshots(current, current).kind, 'stable')
})

test('first section rewrite is a system bust at index 0', () => {
  const previous = snap([{ name: 'a', text: 'A' }, { name: 'b', text: 'B' }])
  const current = snap([{ name: 'a', text: 'A!' }, { name: 'b', text: 'B' }])
  const verdict = diffSnapshots(previous, current)
  assert.equal(verdict.kind, 'bust')
  assert.equal(verdict.primary.layer, 'system')
  assert.equal(verdict.primary.index, 0)
  assert.equal(verdict.primary.cause, 'changed')
  assert.equal(verdict.primary.currentName, 'a')
  assert.equal(verdict.primary.stablePrefixBytes, 0)
})

test('later section rewrite keeps earlier bytes as stable prefix', () => {
  const previous = snap([{ name: 'a', text: 'AAAA' }, { name: 'b', text: 'B' }])
  const current = snap([{ name: 'a', text: 'AAAA' }, { name: 'b', text: 'B!' }])
  const verdict = diffSnapshots(previous, current)
  assert.equal(verdict.kind, 'bust')
  assert.equal(verdict.primary.index, 1)
  assert.equal(verdict.primary.stablePrefixBytes, 4)
})

test('appended section is cache-friendlier than a rewrite at 0', () => {
  const previous = snap([{ name: 'a', text: 'A' }])
  const current = snap([{ name: 'a', text: 'A' }, { name: 'b', text: 'B' }])
  const verdict = diffSnapshots(previous, current)
  assert.equal(verdict.kind, 'bust')
  assert.equal(verdict.primary.cause, 'appended')
  assert.equal(verdict.primary.index, 1)
})

test('tool catalog change is reported when system is stable', () => {
  const previous = snap([{ name: 'a', text: 'A' }], [{ name: 'bash', description: 'x' }])
  const current = snap([{ name: 'a', text: 'A' }], [{ name: 'bash', description: 'y' }])
  const verdict = diffSnapshots(previous, current)
  assert.equal(verdict.kind, 'bust')
  assert.equal(verdict.primary.layer, 'tools')
  assert.equal(verdict.primary.currentName, 'bash')
})

test('context change is reported when system and tools are stable', () => {
  const previous = snap([{ name: 'a', text: 'A' }], [], [{ name: 'time-context', text: 't1' }])
  const current = snap([{ name: 'a', text: 'A' }], [], [{ name: 'time-context', text: 't2' }])
  const verdict = diffSnapshots(previous, current)
  assert.equal(verdict.kind, 'bust')
  assert.equal(verdict.primary.layer, 'context')
  assert.equal(verdict.primary.currentName, 'time-context')
})
