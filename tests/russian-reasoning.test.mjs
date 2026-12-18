import assert from 'node:assert/strict'
import test from 'node:test'
import { russianReasoning } from '../server/utils/russian-reasoning.ts'

async function run(text, translate) {
  const input = ReadableStream.from([
    { type: 'reasoning-start', id: 'thinking' },
    { type: 'reasoning-delta', id: 'thinking', delta: text },
    { type: 'reasoning-end', id: 'thinking' },
    { type: 'text-delta', id: 'answer', delta: 'Ответ модели' }
  ])
  return Array.fromAsync(input.pipeThrough(russianReasoning(translate)))
}

test('печатает перевод перед ответом и сохраняет идентификаторы частей', async () => {
  const russian = 'Нужно сравнить возможные варианты.'
  const chunks = await run('I should compare the available options.', async source => {
    assert.equal(source, 'I should compare the available options.')
    return russian
  })
  assert.deepEqual(chunks.map(chunk => chunk.type), ['reasoning-start', 'reasoning-delta', 'reasoning-end', 'text-delta'])
  assert.deepEqual(chunks[1], { type: 'reasoning-delta', id: 'thinking', delta: russian })
  assert.equal(chunks[3].delta, 'Ответ модели')
})

test('сохраняет русский текст и не прерывает ответ при сбое перевода', async () => {
  const russian = 'Нужно сравнить возможные варианты.'
  let calls = 0
  const translate = async () => {
    calls++
    throw new Error('Внешний провайдер недоступен')
  }
  assert.equal((await run(russian, translate))[1].delta, russian)
  assert.equal(calls, 0)
  const chunks = await run('I should compare the available options.', translate)
  assert.equal(calls, 1)
  assert.equal(chunks[1].delta, 'Не удалось получить размышление на русском языке.')
  assert.equal(chunks[3].delta, 'Ответ модели')
})

test('ограничивает количество запросов перевода за один ответ', async () => {
  let calls = 0
  const input = ReadableStream.from(['a', 'b', 'c'].flatMap(id => [
    { type: 'reasoning-start', id },
    { type: 'reasoning-delta', id, delta: 'I should compare the options.' },
    { type: 'reasoning-end', id }
  ]))
  const output = await Array.fromAsync(input.pipeThrough(russianReasoning(async () => {
    calls++
    return 'Нужно сравнить варианты.'
  })))
  assert.equal(calls, 2)
  assert.equal(output.find(chunk => chunk.id === 'c' && chunk.type === 'reasoning-delta').delta, 'Не удалось получить размышление на русском языке.')
})
