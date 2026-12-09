import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, generateText, isStepCount, smoothStream, streamText, toUIMessageStream } from 'ai'
import { getChatDatabase, schema } from '~~/server/utils/chat-database'
import { and, count, eq } from 'drizzle-orm'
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

  const chat = await db.query.chats.findFirst({
    where: () => and(
      eq(schema.chats.id, id),
      eq(schema.chats.userId, session.user?.id || session.id)
    )
  })
  if (!chat) {
    throw createError({ status: 404, statusText: 'Chat not found' })
  }

  const access = assertChatProviderAccess(event)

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

  const provider = getChatModel(model)
  if (trigger === 'submit-message' && !message) throw createError({ status: 400, message: 'Не указано сообщение.' })

  // Посетитель открытого демо: длина вопроса и разговора, затем число запросов на посетителя и на стенд.
  if (access === 'visitor') {
    if (message) assertPromptFits(message.parts)
    const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(schema.messages).where(eq(schema.messages.chatId, id))
    assertChatLength(total)
    consumeChatQuota(event, session.id)
  }

  if (!chat.title) {
    const first = await db.query.messages.findFirst({
      where: and(eq(schema.messages.chatId, id), eq(schema.messages.role, 'user')),
      orderBy: (message, { asc }) => [asc(message.createdAt), asc(message.id)]
    })
    const initial = userMessageSchema.safeParse({ role: 'user', parts: first?.parts })
    const prompt = (initial.success ? initial.data.parts : []).flatMap(part => part.type === 'text' ? [part.text] : []).join(' ').trim().slice(0, 4096)
    const result = prompt && await generateText({
      model: provider.model,
      instructions: 'Дай заголовок до 30 символов на языке пользователя. Ответь только заголовком без кавычек.',
      prompt,
      maxOutputTokens: 64,
      abortSignal: AbortSignal.timeout(8000),
      maxRetries: 0
    }).catch(() => null)
    const title = ((result && result.text.trim()) || prompt || 'Вложение').slice(0, 30)
    await db.update(schema.chats).set({ title }).where(and(eq(schema.chats.id, id), eq(schema.chats.title, '')))
  }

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

  const errorMessage = describeModelError
  const timeout = AbortSignal.timeout(chatLimits().modelTimeoutMs)
  let finished = false
  const stream = createUIMessageStream({
    onError: errorMessage,
    execute: async ({ writer }) => {
      // Тайм-аут SDK завершает поток частью abort без текста ошибки: сообщаем о нём сами, до остановки потока.
      const onTimeout = () => {
        if (finished) return
        try {
          writer.write({ type: 'error', errorText: describeModelError(timeout.reason) })
        } catch {
          // поток уже закрыт
        }
      }
      timeout.addEventListener('abort', onTimeout, { once: true })
      const result = streamText({
        abortSignal: AbortSignal.any([event.req.signal, timeout]),
        model: provider.model,
        maxOutputTokens: chatLimits().outputTokens,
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
      finished = true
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
