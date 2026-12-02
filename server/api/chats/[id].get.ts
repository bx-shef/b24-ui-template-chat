import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { asc, eq, sql } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const db = await getChatDatabase()
  const session = await getUserSession(event)

  const id = getRouterParam(event, 'id', { decode: true })!

  const chat = await db.query.chats.findFirst({
    where: () => eq(schema.chats.id, id),
    with: {
      messages: {
        orderBy: () => [asc(schema.messages.createdAt), sql`rowid`]
      }
    }
  })

  if (!chat) {
    throw createError({ status: 404, statusText: 'Chat not found' })
  }

  const userId = session.user?.id || session.id
  const isOwner = chat.userId === userId

  if (chat.visibility === 'private' && !isOwner) {
    throw createError({ status: 404, statusText: 'Chat not found' })
  }

  return { id: chat.id, title: chat.title, visibility: chat.visibility, createdAt: chat.createdAt, messages: chat.messages, isOwner }
})
