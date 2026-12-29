import { setTimeout as delay } from 'node:timers/promises'
import { createError, defineEventHandler } from 'nuxt/server'
import { createUIMessageStream, createUIMessageStreamResponse } from 'ai'
import { z } from 'zod'
import { demoCatalog, demoChanges, isDemoScenario, isWidgetKind } from '#shared/demo/catalog'
import { createWriteQuota } from '../../utils/writeQuota'

const takeStream = createWriteQuota(240, 1800)

const request = z.object({
  scenario: z.string().trim().refine(isDemoScenario),
  decision: z.enum(['answer', 'skip', 'expire', 'approve', 'decline']).optional(),
  empty: z.boolean().optional(),
  note: z.string().max(160).optional(),
  period: z.enum(['Ноябрь', 'Декабрь']).optional(),
  dimensions: z.array(z.enum(['Сделки', 'Задачи', 'Звонки'])).max(3).optional()
})

export default defineEventHandler(async (event) => {
  const ip = (event.req.headers.get('x-forwarded-for') || '').split(',').at(-1)?.trim() || 'unknown'
  const wait = takeStream([ip])
  if (wait) {
    event.res.headers.set('retry-after', String(wait))
    throw createError({ status: 429, message: 'Лимит учебных ответов исчерпан. Повторите позже.' })
  }
  const { scenario, decision, empty, period, dimensions, note } = await readChatPayload(event, request, 2048)
  if (decision && (['approve', 'decline'].includes(decision) ? scenario !== 'approval' : scenario !== 'question')) {
    throw createError({ status: 400, message: 'Действие недоступно для этого сценария.' })
  }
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
      const step = (key: string, title: string, status: string) => {
        writer.write({ type: 'data-demo-step', id: key, data: { title, status } })
      }
      if (scenario === 'progress') {
        step('prepare', 'Подготовка учебных данных', 'Выполняется')
        await delay(180, undefined, { signal: event.req.signal })
        step('prepare', 'Подготовка учебных данных', 'Готово')
        step('portal', 'Чтение внешнего портала', 'Пропущено')
        step('calculation', 'Первый расчёт', 'Учебная ошибка')
        step('retry', 'Повторный расчёт', 'Выполняется')
        await delay(180, undefined, { signal: event.req.signal })
        step('retry', 'Повторный расчёт', 'Завершено')
      }
      if (scenario === 'approval' && decision) {
        const records = demoChanges.map(change => change.title)
        for (const [index, title] of records.entries()) {
          if (decision === 'approve') {
            step('record-' + index, title, 'Выполняется')
            await delay(180, undefined, { signal: event.req.signal })
          }
          step('record-' + index, title, decision === 'approve' ? 'Выполнено' : 'Отменено')
        }
      }
      writer.write({ type: 'text-start', id })
      const month = period ?? 'Декабрь'
      const counts = month === 'Ноябрь'
        ? { Сделки: 18, Задачи: 12, Звонки: 32 }
        : { Сделки: 26, Задачи: 16, Звонки: 38 }
      const selected = dimensions?.length ? [...new Set(dimensions)] : ['Сделки', 'Задачи', 'Звонки'] as const
      const summary = selected.map(key => `${key} — ${counts[key]}`).join(', ')
      const result = {
        answer: 'Ответ принят. Учебный отчёт за ' + month.toLocaleLowerCase('ru') + ': ' + summary + '.',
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
          : scenario === 'voice'
            ? ['Это учебный голосовой ответ. ', 'График выручки доступен в соседнем примере.']
            : ['Демонстрационный ответ. ', demoCatalog[scenario] + '.']) {
        writer.write({ type: 'text-delta', id, delta })
        await delay(180, undefined, { signal: event.req.signal })
      }
      writer.write({ type: 'text-end', id })
      if (decision === 'answer' && note?.trim()) {
        writer.write({ type: 'data-demo-note', data: { text: note.trim() } })
      }
      if (!decision && (scenario === 'question' || scenario === 'approval')) {
        const toolCallId = crypto.randomUUID()
        writer.write({
          type: 'tool-input-available', toolCallId, toolName: scenario,
          input: scenario === 'approval' ? { changes: demoChanges } : { periods: ['Ноябрь', 'Декабрь'] }
        })
        if (scenario === 'approval') {
          writer.write({ type: 'tool-approval-request', toolCallId, approvalId: crypto.randomUUID() })
        }
      }
      if (isWidgetKind(scenario)) {
        writer.write({ type: 'data-demo-widget', data: { kind: scenario, empty: !!empty } })
      }
      writer.write({ type: 'finish' })
    }
  })
  return createUIMessageStreamResponse({ stream, headers: { 'cache-control': 'no-store' } })
})
