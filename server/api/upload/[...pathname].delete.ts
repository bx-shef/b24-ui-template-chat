import { defineEventHandler, getRouterParam } from 'nuxt/server'
import { and, eq } from 'drizzle-orm'
import { getChatDatabase, schema } from '../../utils/chat-database'

export default defineEventHandler(async (event) => {
  const session = await getUserSession(event)
  const db = await getChatDatabase()
  await db.delete(schema.uploads).where(and(eq(schema.uploads.id, getRouterParam(event, 'pathname')!), eq(schema.uploads.owner, session.user?.id || session.id)))
  return new Response(null, { status: 204 })
})
