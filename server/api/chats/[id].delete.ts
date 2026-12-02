import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const db = await getChatDatabase()
  const session = await getUserSession(event)
  const id = getRouterParam(event, 'id', { decode: true })!

  const chat = await db.query.chats.findFirst({
    where: () => and(eq(schema.chats.id, id), eq(schema.chats.userId, session.user?.id || session.id))
  })

  if (!chat) {
    throw createError({
      status: 404,
      statusText: 'Chat not found'
    })
  }

  await db.delete(schema.uploads).where(eq(schema.uploads.chatId, id))
  return await db.delete(schema.chats)
    .where(and(eq(schema.chats.id, id), eq(schema.chats.userId, session.user?.id || session.id)))
    .returning()
})
