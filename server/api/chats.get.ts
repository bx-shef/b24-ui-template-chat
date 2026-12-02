import { defineEventHandler } from 'nuxt/server'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { eq, desc } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const db = await getChatDatabase()
  const session = await getUserSession(event)

  return await db.query.chats.findMany({
    where: () => eq(schema.chats.userId, session.user?.id || session.id),
    orderBy: () => desc(schema.chats.createdAt)
  })
})
