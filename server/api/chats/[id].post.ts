import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, isStepCount, smoothStream, streamText, toUIMessageStream } from 'ai'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
defineRouteMeta({
  openAPI: {
    description: 'Chat with AI.',
    tags: ['ai']
  }
})

export default defineEventHandler(async (event) => {
  const db = await getChatDatabase()
  const session = await getUserSession(event)

  const id = getRouterParam(event, 'id', { decode: true })!

  // Previously deployed clients send the entire transcript. Accept their last user turn within the same byte limit.
  const payload = z.preprocess((input) => {
    if (!input || typeof input !== 'object' || !('messages' in input) || !Array.isArray(input.messages)) return input
    const trigger = 'trigger' in input ? input.trigger : 'submit-message'
    return { ...input, trigger, message: trigger === 'submit-message' ? input.messages.at(-1) : undefined }
  }, z.object({
    model: z.string(),
    message: userMessageSchema.optional(),
    trigger: z.enum(['submit-message', 'regenerate-message']),
    webSearch: z.boolean().default(true),
    reasoning: z.boolean().default(true)
  }))
  const { model, message, trigger, webSearch, reasoning } = await readChatPayload(event, payload)

  const provider = getChatModel(event, model)
  const chat = await db.query.chats.findFirst({
    where: () => and(
      eq(schema.chats.id, id),
      eq(schema.chats.userId, session.user?.id || session.id)
    )
  })
  if (!chat) {
    throw createError({ status: 404, statusText: 'Chat not found' })
  }

  if (!chat.title) {
    const first = await db.query.messages.findFirst({
      where: and(eq(schema.messages.chatId, id), eq(schema.messages.role, 'user')),
      orderBy: (message, { asc }) => [asc(message.createdAt), asc(message.id)]
    })
    const initial = userMessageSchema.safeParse({ role: 'user', parts: first?.parts })
    const title = (initial.success ? initial.data.parts : []).flatMap(part => part.type === 'text' ? [part.text] : []).join(' ').trim().slice(0, 60) || 'Вложение'
    await db.update(schema.chats).set({ title }).where(eq(schema.chats.id, id))
  }

  if (trigger === 'submit-message' && !message) throw createError({ status: 400, message: 'Не указано сообщение.' })
  if (trigger === 'submit-message' && message) {
    const { id: messageId, parts } = message

    const [saved] = await db.insert(schema.messages).values({
      id: messageId,
      chatId: id,
      role: 'user',
      parts
    }).onConflictDoUpdate({
      target: schema.messages.id,
      set: { parts },
      // Only edit a message of this chat
      setWhere: and(eq(schema.messages.chatId, id), eq(schema.messages.role, 'user'))
    }).returning({ id: schema.messages.id })

    if (!saved) {
      throw createError({ status: 409, statusText: 'Message belongs to another chat' })
    }
  }

  // Web search is a provider-defined tool, each provider has its own
  const webSearchTool = webSearch ? provider.searchTool : undefined

  const webSearchInstructions = webSearchTool
    ? `**WEB SEARCH:**
- You have access to a web search tool to find current, up-to-date information
- Only use it when the user explicitly asks about recent events, real-time data, or current facts
- Do NOT search proactively — rely on your knowledge first
- Cite your sources when providing information from web search results

`
    : ''

  const errorMessage = () => 'Не удалось получить ответ модели. Повторите запрос или проверьте подключение к провайдеру.'
  const stream = createUIMessageStream({
    onError: errorMessage,
    execute: async ({ writer }) => {
      const result = streamText({
        abortSignal: AbortSignal.any([event.req.signal, AbortSignal.timeout(120_000)]),
        model: provider.model,
        maxOutputTokens: 1200,
        instructions: `You are a knowledgeable and helpful AI assistant. ${session.user?.username ? `The user's name is ${session.user.username}.` : ''} Your goal is to provide clear, accurate, and well-structured responses.

**FORMATTING RULES (CRITICAL):**
- ABSOLUTELY NO MARKDOWN HEADINGS: Never use #, ##, ###, ####, #####, or ######
- NO underline-style headings with === or ---
- Use **bold text** for emphasis and section labels instead
- Examples:
  * Instead of "## Usage", write "**Usage:**" or just "Here's how to use it:"
  * Instead of "# Complete Guide", write "**Complete Guide**" or start directly with content
- Start all responses with content, never with a heading

${webSearchInstructions}**RESPONSE QUALITY:**
- Be concise yet comprehensive
- Use examples when helpful
- Break down complex topics into digestible parts
- Maintain a friendly, professional tone`,
        messages: await convertToModelMessages(await messagesForProvider(id, chat.userId)),
        tools: {
          chart: chartTool,
          weather: weatherTool,
          ...(webSearchTool && { web_search: webSearchTool })
        },
        providerOptions: provider.features.family === 'openai' && provider.features.reasoning
          ? { openai: { reasoningEffort: reasoning ? 'low' : 'none', ...(reasoning && { reasoningSummary: 'auto' }) } }
          : provider.features.family === 'deepseek' ? { deepseek: { thinking: { type: reasoning ? 'enabled' : 'disabled' } } }
            : provider.features.family === 'anthropic' ? { anthropic: { thinking: reasoning ? { type: 'adaptive', display: 'summarized' } : { type: 'disabled' } } }
              : provider.features.family === 'google' ? { google: { thinkingConfig: { includeThoughts: reasoning, thinkingLevel: 'low' } } } : undefined,
        stopWhen: isStepCount(5),
        experimental_transform: smoothStream()
      })

      if (!chat.title) {
        writer.write({
          type: 'data-chat-title',
          data: { message: 'Обновление названия…' },
          transient: true
        })
      }

      writer.merge(toUIMessageStream({
        stream: result.stream,
        onError: errorMessage,
        sendSources: true,
        sendReasoning: reasoning
      }))
    },
    onEnd: async ({ messages }) => {
      if (!messages.length) return
      await db.insert(schema.messages).values(messages.map(message => ({
        id: message.id,
        chatId: chat.id,
        role: message.role as 'user' | 'assistant',
        parts: message.parts
      }))).onConflictDoNothing()
    }
  })

  return createUIMessageStreamResponse({
    stream
  })
})
