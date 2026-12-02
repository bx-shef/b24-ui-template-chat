import { createHash, timingSafeEqual } from 'node:crypto'
import { createDeepSeek } from '@ai-sdk/deepseek'
import { createOpenAI } from '@ai-sdk/openai'
import { createError, type EventHandler } from 'nuxt/server'

type ChatEvent = Parameters<EventHandler>[0]

export function chatProviderSettings() {
  const provider = process.env.CHAT_PROVIDER || 'openai'
  const key = process.env.CHAT_API_KEY || (provider === 'openai' ? process.env.OPENAI_API_KEY : provider === 'deepseek' ? process.env.DEEPSEEK_API_KEY : '')
  const model = process.env.CHAT_MODEL || ({ openai: 'gpt-4.1-mini', deepseek: 'deepseek-chat' }[provider] ?? '')
  const base = process.env.CHAT_BASE_URL || ({ openai: 'https://api.openai.com/v1', deepseek: 'https://api.deepseek.com/v1' }[provider] ?? '')
  const token = process.env.CHAT_OPERATOR_TOKEN || process.env.NUXT_OPERATOR_TOKEN
  return { provider, key, model, base, token }
}

export function publicProviderSettings() {
  const { provider, key, model, base, token } = chatProviderSettings()
  return {
    configured: Boolean(key && model && base && token),
    requiresToken: true,
    github: Boolean(process.env.NUXT_OAUTH_GITHUB_CLIENT_ID && process.env.NUXT_OAUTH_GITHUB_CLIENT_SECRET),
    dictation: Boolean(process.env.AI_GATEWAY_API_KEY && token),
    models: model ? [{ value: model, label: model, webSearch: provider === 'openai', reasoning: provider === 'deepseek' || (provider === 'openai' && /^(gpt-5|o[1-9])/.test(model)) }] : []
  }
}

export function requireChatOperator(event: ChatEvent) {
  const { token } = chatProviderSettings()
  const hash = (value: string) => createHash('sha256').update(value).digest()
  if (!token || !timingSafeEqual(hash('Bearer ' + token), hash(event.req.headers.get('authorization') || '')))
    throw createError({ status: 401, message: 'Введите код доступа к серверной модели.' })
}

export function getChatModel(event: ChatEvent, requested: string) {
  const { provider, key, model, base } = chatProviderSettings()
  if (!publicProviderSettings().configured) throw createError({ status: 503, message: 'Серверная модель ещё не настроена.' })
  requireChatOperator(event)
  if (requested !== model) throw createError({ status: 400, message: 'Модель недоступна.' })
  const client = createOpenAI({ baseURL: base, apiKey: key })
  const languageModel = provider === 'deepseek'
    ? createDeepSeek({ baseURL: base, apiKey: key })(model)
    : provider === 'openai' ? client.responses(model) : client.chat(model)
  return { model: languageModel, client, provider }
}
