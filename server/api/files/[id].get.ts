import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { eq } from 'drizzle-orm'
import { getChatDatabase, schema } from '../../utils/chat-database'

export default defineEventHandler(async (event) => {
  const session = await getUserSession(event)
  const db = await getChatDatabase()
  const file = await db.query.uploads.findFirst({ where: eq(schema.uploads.id, getRouterParam(event, 'id')!) })
  if (!file) throw createError({ status: 404 })
  if (file.owner !== (session.user?.id || session.id)) {
    const chat = await db.query.chats.findFirst({ where: eq(schema.chats.id, file.chatId) })
    if (!chat || chat.visibility !== 'public' || chat.userId !== file.owner) throw createError({ status: 404 })
  }
  return new Response(new Uint8Array(file.data), { headers: {
    'Content-Type': file.mediaType, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'private, no-store'
  } })
})
