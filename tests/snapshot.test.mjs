import assert from 'node:assert/strict'
import test from 'node:test'
import {
  decodeSnapshot,
  encodeSnapshot,
  maxSnapshotFragment
} from '../app/utils/sharedSnapshot.ts'

test('round-trips text without interpreting markup or discarding Unicode', () => {
  const title = 'Доставка \u{1F69A}'
  const messages = [
    { role: 'user', text: 'Первый этаж\n<img src="https://example.com/">' },
    { role: 'assistant', text: 'Принято.' }
  ]
  const fragment = encodeSnapshot(title, messages)
  assert.match(fragment, /^#snapshot=[A-Za-z0-9_-]+$/)
  assert.deepEqual(decodeSnapshot(fragment), { version: 1, title, messages })
})

test('rejects unsupported roles, metadata, excessive content and malformed fragments', () => {
  const wrap = (data) =>
    '#snapshot=' + Buffer.from(JSON.stringify(data)).toString('base64url')
  const valid = { version: 1, title: 'Пример', messages: [{ role: 'user', text: 'Текст' }] }
  for (const value of [
    { ...valid, version: 2 },
    { ...valid, id: 'local-only' },
    { ...valid, messages: [{ role: 'system', text: 'Текст' }] },
    { ...valid, messages: [{ role: 'user', text: 'Текст', token: 'local-only' }] },
    { ...valid, messages: [] },
    { ...valid, messages: Array.from({ length: 33 }, () => valid.messages[0]) }
  ]) assert.equal(decodeSnapshot(wrap(value)), null)
  assert.equal(decodeSnapshot('#snapshot=%'), null)
  assert.equal(decodeSnapshot('#snapshot=_w'), null)
  assert.equal(decodeSnapshot('#snapshot=' + 'A'.repeat(maxSnapshotFragment)), null)
  assert.equal(encodeSnapshot('Пример', [{ role: 'user', text: 'Я'.repeat(7_000) }]), null)
})
