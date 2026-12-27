import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { getChatDatabase, schema } from '../../utils/chat-database'

function quota(name: string, fallback: number) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isSafeInteger(value) || value < 0) throw createError({ status: 500, message: 'Проверьте настройку размера хранилища.' })
  return value
}

export default defineEventHandler(async (event) => {
  if (chatPublicAccess()) requireChatOperator(event)
  const session = await getUserSession(event)
  const owner = session.user?.id || session.id
  const chatId = getRouterParam(event, 'chatId')!
  const db = await getChatDatabase()
  const chat = await db.query.chats.findFirst({ where: eq(schema.chats.id, chatId) })
  if (chat && chat.userId !== owner) throw createError({ status: 404 })
  const maxSize = 8 * 1024 * 1024
  const body = await readChatBytes(event, maxSize + 65536)
  const form = await new Response(body, { headers: { 'content-type': event.req.headers.get('content-type') || '' } }).formData()
  const file = form.get('files')
  if (!(file instanceof File) || !file.size || file.size > maxSize) throw createError({ status: 400, message: 'Файл должен быть меньше 8 МБ.' })
  if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/csv', 'text/plain'].includes(file.type)) throw createError({ status: 415, message: 'Неподдерживаемый тип файла.' })
  const id = randomUUID()
  // Clean up abandoned uploads when a user leaves before creating the conversation.
  await db.delete(schema.uploads).where(sql`created_at < unixepoch() - 86400 AND chat_id NOT IN (SELECT id FROM chats)`)
  const globalLimit = quota('CHAT_UPLOAD_TOTAL_BYTES', 256 * 1024 * 1024)
  const ownerLimit = quota('CHAT_UPLOAD_OWNER_BYTES', 64 * 1024 * 1024)
  // The size check and write must be one SQLite statement, including when two uploads finish together.
  const inserted = await db.all<{ id: string }>(sql`
    INSERT INTO uploads (id, owner, chat_id, filename, media_type, data, created_at)
    SELECT ${id}, ${owner}, ${chatId}, ${file.name}, ${file.type}, ${Buffer.from(await file.arrayBuffer())}, unixepoch()
    WHERE (SELECT coalesce(sum(length(data)), 0) FROM uploads) <= ${globalLimit - file.size}
      AND (SELECT coalesce(sum(length(data)), 0) FROM uploads WHERE owner = ${owner}) <= ${ownerLimit - file.size}
    RETURNING id
  `)
  if (!inserted.length) throw createError({ status: 413, message: 'Хранилище вложений заполнено. Удалите ненужные файлы или чаты.' })
  return { pathname: id, url: '/api/files/' + id, contentType: file.type, size: file.size }
})
