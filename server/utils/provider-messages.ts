import type { UIMessage } from 'ai'
import { and, asc, eq, sql } from 'drizzle-orm'
import { createError } from 'nuxt/server'
import { getChatDatabase, schema } from './chat-database'

/** Resolve files directly from the private volume. Never fetch client-supplied URLs. */
export async function messagesForProvider(chatId: string, owner: string, limit?: number) {
  const db = await getChatDatabase()
  const rows = await db.query.messages.findMany({
    limit,
    where: eq(schema.messages.chatId, chatId),
    orderBy: [asc(schema.messages.createdAt), sql`rowid`]
  })
  const messages: UIMessage[] = []
  for (const row of rows) {
    const message: UIMessage = { id: row.id, role: row.role, parts: [] }
    for (const part of row.parts as UIMessage['parts']) {
      if (part.type !== 'file') {
        message.parts.push(part)
        continue
      }
      const id = /^\/api\/files\/([a-f0-9-]{36})$/.exec(part.url)?.[1]
      if (!id) throw createError({ status: 400, message: 'Выберите загруженный файл.' })
      const file = await db.query.uploads.findFirst({ where: and(eq(schema.uploads.chatId, chatId), eq(schema.uploads.owner, owner), eq(schema.uploads.id, id)) })
      if (!file) throw createError({ status: 404, message: 'Вложение отсутствует.' })
      if (file.mediaType === 'text/csv' || file.mediaType === 'text/plain') {
        message.parts.push({ type: 'text', text: file.filename + '\n' + file.data.toString('utf8') })
      } else {
        message.parts.push({ type: 'file', filename: file.filename, mediaType: file.mediaType, url: 'data:' + file.mediaType + ';base64,' + file.data.toString('base64') })
      }
    }
    messages.push(message)
  }
  return messages
}
