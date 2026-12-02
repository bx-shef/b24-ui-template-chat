import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { getChatDatabase, schema } from '../../utils/chat-database'

export default defineEventHandler(async (event) => {
  const session = await getUserSession(event)
  const owner = session.user?.id || session.id
  const chatId = getRouterParam(event, 'chatId')!
  const db = await getChatDatabase()
  const chat = await db.query.chats.findFirst({ where: eq(schema.chats.id, chatId) })
  if (chat && chat.userId !== owner) throw createError({ status: 404 })
  const maxSize = 8 * 1024 * 1024
  const limit = maxSize + 65536
  const chunks: Uint8Array[] = []
  let size = 0
  const reader = event.req.body?.getReader()
  if (!reader) throw createError({ status: 400 })
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        throw createError({ status: 413 })
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const form = await new Response(Buffer.concat(chunks), { headers: { 'content-type': event.req.headers.get('content-type') || '' } }).formData()
  const file = form.get('files')
  if (!(file instanceof File) || !file.size || file.size > maxSize) throw createError({ status: 400, message: 'Файл должен быть меньше 8 МБ.' })
  if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/csv', 'text/plain'].includes(file.type)) throw createError({ status: 415, message: 'Неподдерживаемый тип файла.' })
  const id = randomUUID()
  // Clean up abandoned uploads when a user leaves before creating the conversation.
  await db.delete(schema.uploads).where(sql`created_at < unixepoch() - 86400 AND chat_id NOT IN (SELECT id FROM chats)`)
  await db.insert(schema.uploads).values({ id, owner, chatId, filename: file.name, mediaType: file.type, data: Buffer.from(await file.arrayBuffer()) })
  return { pathname: id, url: '/api/files/' + id, contentType: file.type, size: file.size }
})
