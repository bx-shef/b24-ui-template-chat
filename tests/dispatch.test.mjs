import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareDispatch } from '../app/utils/dispatch.ts'

const requests = (...texts) => texts.map((text, index) => ({
  id: String(index), role: 'user', parts: [{ type: 'text', text }]
}))

test('free text and subsequent floor correction survive a request for a short reply', () => {
  const messages = requests('Курьер у подъезда, как изменить этаж?', 'Поднимитесь на 7 этаж', 'Уточнение: 8 этаж', 'Сформулируй короткий ответ клиенту')
  assert.match(prepareDispatch(messages).draft, /8 этаж/)
  assert.doesNotMatch(prepareDispatch(messages).draft, /7 этаж/)
})

test('an unrecognised issue can be collected and summarised across turns', () => {
  const { answer } = prepareDispatch(requests('Заказ на выставку в павильон', 'Встречает дежурный', 'Сделай сводку'))
  assert.match(answer, /в павильон/)
  assert.match(answer, /Встречает дежурный/)
})

test('text attachment contributes facts to the response', () => {
  const { draft } = prepareDispatch(requests('Курьер приехал к дому', 'Вложение «note.txt»:\nПодъезд 3, этаж 12'))
  assert.match(draft, /этаж 12/)
})
