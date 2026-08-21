import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply, name, inject } from '../lib/index.js'

test('plugin metadata', () => {
  assert.equal(name, 'cache-coach')
  assert.deepEqual(inject, ['tools', 'commands'])
})

test('apply registers tool, command, and records assemble then usage', async () => {
  const tools = []
  const commands = []
  const listeners = new Map()
  const ctx = {
    tools: { register(def) { tools.push(def); return () => {} } },
    commands: { register(def) { commands.push(def); return () => {} } },
    on(event, listener) {
      listeners.set(event, listener)
      return () => {}
    },
  }
  apply(ctx)

  assert.equal(tools[0].name, 'cache_coach_report')
  assert.equal(commands[0].name, 'cache-coach')

  const assemble = listeners.get('system-prompt/assemble')
  const assembly = {
    sections: [{ name: 'persona', text: 'Be precise.' }],
    contexts: [],
    tools: [{ name: 'bash', description: 'run', parameters: {} }],
  }
  const agent = { session: { id: 'sess-apply' } }
  const first = await assemble(assembly, { agent }, async () => assembly)
  assert.equal(first, assembly)
  const changed = {
    ...assembly,
    sections: [{ name: 'persona', text: 'Be precise. Now with extra.' }],
  }
  await assemble(changed, { agent }, async () => changed)

  const sessionEvent = listeners.get('session/event')
  sessionEvent({ id: 'sess-apply' }, {
    type: 'assistant/message',
    data: { usage: { inputTokens: 80, cacheReadTokens: 20, outputTokens: 5 } },
  })

  const result = await commands[0].handler({ agent, rawInput: '' })
  assert.equal(result.kind, 'success')
  assert.match(result.text, /prefix bust/)
  assert.match(result.text, /persona/)
  assert.match(result.text, /cache-read 20/)

  const report = await tools[0].execute({}, { agent })
  assert.match(report, /sess-apply/)
})

test('invalid config fails load', () => {
  const ctx = {
    tools: { register() { return () => {} } },
    commands: { register() { return () => {} } },
    on() { return () => {} },
  }
  assert.throws(() => apply(ctx, { maxSessions: 0 }), /maxSessions/)
})