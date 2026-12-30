import { createError, type EventHandler } from 'nuxt/server'
import type { z } from 'zod'

type ChatEvent = Parameters<EventHandler>[0]

export async function readChatBytes(event: ChatEvent, limit: number) {
  if (Number(event.req.headers.get('content-length')) > limit)
    throw createError({ status: 413, message: 'Запрос слишком большой.' })
  const reader = event.req.body?.getReader()
  if (!reader) throw createError({ status: 400, message: 'Пустой запрос.' })
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        throw createError({ status: 413, message: 'Запрос слишком большой.' })
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks)
}

export async function readChatPayload<T extends z.ZodType>(event: ChatEvent, schema: T, limit = 1024 * 1024): Promise<z.output<T>> {
  const content = await readChatBytes(event, limit)
  try {
    return schema.parse(JSON.parse(content.toString('utf8')))
  } catch {
    throw createError({ status: 400, message: 'Некорректный формат сообщения.' })
  }
}
