import { createError, defineEventHandler } from 'nuxt/server'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { z } from 'zod'
import { consumeChatCreationQuota } from '../utils/chat-limits'

export default defineEventHandler(async (event) => {
  const db = await getChatDatabase()
  const session = await getUserSession(event)
  const { id, message } = await readChatPayload(event, z.object({
    id: z.string(),
    message: userMessageSchema
  }))

  if (chatPublicAccess()) {
    assertPromptFits(message.parts)
    consumeChatCreationQuota(event, session.id)
  }

  return db.transaction(async tx => {
    const [chat] = await tx.insert(schema.chats).values({
      id,
      title: '',
      userId: session.user?.id || session.id
    }).returning()

    if (!chat) {
      throw createError({ status: 500, statusText: 'Failed to create chat' })
    }

    await tx.insert(schema.messages).values({
      id: message.id,
      chatId: chat.id,
      role: 'user',
      parts: message.parts
    })

    return chat
  })
})
