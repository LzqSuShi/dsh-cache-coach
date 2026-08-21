import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sessionIdOf } from '../lib/session-id.js'

test('reads nested agent.session.id', () => {
  assert.equal(sessionIdOf({ session: { id: 'abc' } }), 'abc')
})

test('reads a bare string', () => {
  assert.equal(sessionIdOf('sess-1'), 'sess-1')
})

test('unknown for empty values', () => {
  assert.equal(sessionIdOf(undefined), 'unknown')
  assert.equal(sessionIdOf({}), 'unknown')
})
