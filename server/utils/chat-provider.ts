import { createHash, timingSafeEqual } from 'node:crypto'
import { anthropic } from '@ai-sdk/anthropic'
import { createGateway } from '@ai-sdk/gateway'
import { google } from '@ai-sdk/google'
import { createDeepSeek } from '@ai-sdk/deepseek'
import { createOpenAI } from '@ai-sdk/openai'
import { createError, type EventHandler } from 'nuxt/server'
import { chatPublicAccess } from './chat-limits'

type ChatEvent = Parameters<EventHandler>[0]

export function chatProviderSettings() {
  const provider = process.env.CHAT_PROVIDER || 'openai'
  const defaults: Record<string, { key?: string, base?: string, models: string[] }> = {
    openai: { key: process.env.OPENAI_API_KEY, base: 'https://api.openai.com/v1', models: ['gpt-4.1-mini'] },
    deepseek: { key: process.env.DEEPSEEK_API_KEY, base: 'https://api.deepseek.com/v1', models: ['deepseek-flash'] },
    compatible: { models: [] },
    gateway: {
      key: process.env.AI_GATEWAY_API_KEY,
      base: 'https://ai-gateway.vercel.sh/v4/ai',
      models: ['anthropic/claude-haiku-5.5', 'google/gemini-3-flash', 'openai/gpt-5.6-luna']
    }
  }
  const settings = defaults[provider]
  const key = process.env.CHAT_API_KEY || settings?.key
  const base = process.env.CHAT_BASE_URL || settings?.base
  const token = process.env.CHAT_OPERATOR_TOKEN || process.env.NUXT_OPERATOR_TOKEN
  const allowed = [process.env.CHAT_MODEL, ...(process.env.CHAT_MODELS || '').split(',')]
    .map(value => value?.trim()).filter((value): value is string => !!value)
  const models = allowed.length ? [...new Set(allowed)] : settings?.models ?? []
  // Без кода оператора модель доступна только в открытом демо-режиме (CHAT_PUBLIC_ACCESS=1), где работают лимиты.
  const open = chatPublicAccess()
  return { provider, key, base, token, open, models, configured: Boolean(settings && key && base && (token || open) && models.length) }
}

function modelFeatures(provider: string, model: string) {
  const family = provider === 'gateway' ? model.split('/')[0] : provider
  const openaiModel = model.replace(/^openai\//, '')
  return {
    family,
    webSearch: family === 'openai' || family === 'anthropic' || family === 'google',
    reasoning: family === 'deepseek' || family === 'anthropic' || family === 'google' || (family === 'openai' && /^(gpt-5|o[1-9])/.test(openaiModel))
  }
}

export function publicProviderSettings() {
  const { provider, configured, models, token, open } = chatProviderSettings()
  return {
    configured,
    requiresToken: !open,
    publicAccess: open,
    github: Boolean(process.env.NUXT_OAUTH_GITHUB_CLIENT_ID && process.env.NUXT_OAUTH_GITHUB_CLIENT_SECRET),
    dictation: Boolean(process.env.AI_GATEWAY_API_KEY && token),
    models: models.map(value => {
      const { webSearch, reasoning } = modelFeatures(provider, value)
      return { value, label: value, webSearch, reasoning }
    })
  }
}

function hasOperatorCode(event: ChatEvent) {
  const { token } = chatProviderSettings()
  const hash = (value: string) => createHash('sha256').update(value).digest()
  return Boolean(token) && timingSafeEqual(hash('Bearer ' + token), hash(event.req.headers.get('authorization') || ''))
}

export function requireChatOperator(event: ChatEvent) {
  if (!hasOperatorCode(event)) throw createError({ status: 401, message: 'Введите код доступа к серверной модели.' })
}

/** Действия над собственным чатом, которые сами не обращаются к модели: код нужен, только если демо не открыто. */
export function requireChatVisitor(event: ChatEvent) {
  if (hasOperatorCode(event)) return 'operator' as const
  if (!chatPublicAccess()) return requireChatOperator(event)
  return 'visitor' as const
}

/** Ответ модели. Оператор с кодом идёт без лимитов, посетитель открытого демо — в пределах лимитов. */
export function assertChatProviderAccess(event: ChatEvent) {
  const { configured } = chatProviderSettings()
  if (!configured) throw createError({ status: 503, message: 'Серверная модель ещё не настроена.' })
  if (hasOperatorCode(event)) return 'operator' as const
  if (!chatPublicAccess()) return requireChatOperator(event)
  return 'visitor' as const
}

export function getChatModel(requested: string) {
  const { provider, key, base, models } = chatProviderSettings()
  if (!models.includes(requested)) throw createError({ status: 400, message: 'Модель недоступна.' })
  const options = { baseURL: base, apiKey: key }
  const client = createOpenAI(options)
  const languageModel = provider === 'gateway' ? createGateway(options)(requested)
    : provider === 'deepseek' ? createDeepSeek(options)(requested)
      : provider === 'openai' ? client.responses(requested) : client.chat(requested)
  const features = modelFeatures(provider, requested)
  const searchTool = features.family === 'openai' ? client.tools.webSearch()
    : features.family === 'google' ? google.tools.googleSearch({})
      : features.family === 'anthropic' ? anthropic.tools.webSearch_20250305() : undefined
  return { model: languageModel, features, searchTool }
}
