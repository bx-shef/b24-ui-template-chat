import { setTimeout as delay } from 'node:timers/promises'
import { defineEventHandler } from 'nuxt/server'
import { createUIMessageStream, createUIMessageStreamResponse } from 'ai'
import { z } from 'zod'
import { demoCatalog, isDemoScenario } from '#shared/demo/catalog'
import fixtures from '#shared/demo/widgets.json'

const request = z.object({
  scenario: z.string().trim().refine(isDemoScenario),
  decision: z.enum(['answer', 'skip', 'expire', 'approve', 'decline']).optional(),
  empty: z.boolean().optional()
})

export default defineEventHandler(async (event) => {
  const { scenario, decision, empty } = await readChatPayload(event, request)
  const stream = createUIMessageStream({
    onError: () => 'Не удалось завершить демонстрационный ответ.',
    execute: async ({ writer }) => {
      if (!isDemoScenario(scenario)) return
      const id = 'demo'
      writer.write({ type: 'start' })
      writer.write({ type: 'reasoning-start', id })
      writer.write({ type: 'reasoning-delta', id, delta: 'Выбираю синтетические данные для примера.' })
      await delay(180, undefined, { signal: event.req.signal })
      writer.write({ type: 'reasoning-end', id })
      writer.write({ type: 'text-start', id })
      const result = {
        answer: 'Ответ принят. Продолжаю подготовку отчёта.',
        skip: 'Пропустил уточнение. Использую текущий месяц.',
        expire: 'Время истекло. Изменений нет.',
        approve: 'Подтверждение принято. Две демонстрационные задачи обработаны.',
        decline: 'Действие отменено. Записи сохранены без изменений.'
      }
      const markdown = '| Стадия | Сделки |\n| --- | ---: |\n| Новая | 12 |\n| В работе | 8 |\n\n```js\nconst total = 12 + 8\n```\n\n[Описание демо](/demo)'
      for (const delta of decision
        ? [result[decision]]
        : scenario === 'markdown'
          ? ['Результат по сделкам.\n\n', markdown]
          : ['Демонстрационный ответ. ', demoCatalog[scenario] + '.']) {
        writer.write({ type: 'text-delta', id, delta })
        await delay(180, undefined, { signal: event.req.signal })
      }
      writer.write({ type: 'text-end', id })
      if (Object.hasOwn(fixtures, scenario)) {
        writer.write({ type: 'data-demo-widget', data: { kind: scenario, value: empty ? null : fixtures[scenario as keyof typeof fixtures] } })
      }
      writer.write({ type: 'finish' })
    }
  })
  return createUIMessageStreamResponse({ stream, headers: { 'cache-control': 'no-store' } })
})
