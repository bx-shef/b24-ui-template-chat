import { createError, type EventHandler } from 'nuxt/server'
import { createWriteQuota } from './writeQuota'

type ChatEvent = Parameters<EventHandler>[0]

function number(name: string, fallback: number) {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback
}

/** Открытое демо: ответ модели без кода доступа, но в пределах лимитов ниже. */
export function chatPublicAccess() {
  return /^(1|true|yes)$/i.test(process.env.CHAT_PUBLIC_ACCESS || '')
}

export function chatLimits() {
  return {
    visitorPerHour: number('CHAT_LIMIT_VISITOR_PER_HOUR', 20),
    standPerDay: number('CHAT_LIMIT_STAND_PER_DAY', 400),
    promptChars: number('CHAT_LIMIT_PROMPT_CHARS', 2000),
    chatMessages: number('CHAT_LIMIT_CHAT_MESSAGES', 40),
    // Рассуждения DeepSeek входят в этот предел: меньшее значение может оборвать ответ до текста.
    outputTokens: number('CHAT_LIMIT_OUTPUT_TOKENS', 4000),
    modelTimeoutMs: number('CHAT_LIMIT_MODEL_TIMEOUT_MS', 120_000)
  }
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
// Счётчики живут в памяти процесса: перезапуск контейнера обнуляет окна, суточный потолок стенда начинается заново.
const hits = new Map<string, number[]>()

function recent(key: string, window: number, now: number) {
  const list = (hits.get(key) ?? []).filter(time => now - time < window)
  hits.set(key, list)
  return list
}

/** Посетитель определяется адресом за прокси (X-Forwarded-For ставит прокси стенда) и сеансом. */
function visitorKeys(event: ChatEvent, sessionId?: string) {
  const forwarded = (event.req.headers.get('x-forwarded-for') || '').split(',').at(-1)?.trim()
  return [forwarded && 'ip:' + forwarded, sessionId && 'session:' + sessionId].filter((key): key is string => Boolean(key))
}

function tooMany(event: ChatEvent, message: string, wait: number) {
  event.res.headers.set('retry-after', String(Math.max(1, Math.ceil(wait / 1000))))
  return createError({ status: 429, message })
}

const takeChatCreation = createWriteQuota(40, 600)

export function consumeChatCreationQuota(event: ChatEvent, sessionId: string | undefined) {
  const wait = takeChatCreation(visitorKeys(event, sessionId))
  if (wait) throw tooMany(event, 'Лимит создания диалогов исчерпан. Повторите позже.', wait * 1000)
}

function checkQuota(event: ChatEvent, sessionId: string | undefined, now: number) {
  const { visitorPerHour, standPerDay } = chatLimits()
  const stand = recent('stand', DAY, now)
  if (stand.length >= standPerDay) {
    throw tooMany(event, 'Дневной лимит демо исчерпан: на всех посетителей приходится ' + standPerDay + ' ответов в сутки. Попробуйте завтра.', stand[0]! + DAY - now)
  }
  const keys = visitorKeys(event, sessionId)
  for (const key of keys) {
    const list = recent(key, HOUR, now)
    if (list.length >= visitorPerHour) {
      throw tooMany(event, 'Вы задали ' + visitorPerHour + ' вопросов за час — это предел демо. Продолжить можно через ' + Math.ceil((list[0]! + HOUR - now) / 60_000) + ' мин.', list[0]! + HOUR - now)
    }
  }
  return { keys, stand }
}

/** Проверяет лимит, ничего не списывая: нужен перед действиями, которые стирают ответ до повторного запроса к модели. */
export function peekChatQuota(event: ChatEvent, sessionId?: string, now = Date.now()) {
  checkQuota(event, sessionId, now)
}

/** Учитывает один запрос к модели. Бросает 429 с понятным текстом, если лимит исчерпан. */
export function consumeChatQuota(event: ChatEvent, sessionId?: string, now = Date.now()) {
  const { keys, stand } = checkQuota(event, sessionId, now)
  for (const key of keys) hits.get(key)!.push(now)
  stand.push(now)
  if (hits.size > 10_000) for (const key of hits.keys()) if (!recent(key, DAY, now).length) hits.delete(key)
}

export function assertPromptFits(parts: { type: string, text?: string }[]) {
  const { promptChars } = chatLimits()
  if (parts.some(part => part.type !== 'text')) throw createError({ status: 400, message: 'В открытом демо вложения не принимаются — отправьте текстовый вопрос.' })
  if (parts.reduce((total, part) => total + (part.text?.length ?? 0), 0) > promptChars) throw createError({ status: 413, message: 'Вопрос длиннее ' + promptChars + ' символов — сократите его.' })
}

export function assertChatLength(count: number) {
  const { chatMessages } = chatLimits()
  if (count >= chatMessages) throw createError({ status: 409, message: 'В демо-чате не больше ' + chatMessages + ' сообщений. Начните новый разговор.' })
}

/** Понятный посетителю текст сбоя модели. Подробности провайдера и ключ в ответ не попадают. */
export function describeModelError(error: unknown) {
  // После повторных попыток SDK отдаёт RetryError: статус и имя ошибки лежат в lastError.
  const cause = (error as { lastError?: unknown } | null)?.lastError ?? error
  const { statusCode, name } = (cause ?? {}) as { statusCode?: number, name?: string }
  if (statusCode === 402) return 'Баланс ключа провайдера исчерпан. Сообщите администратору демо и повторите позже.'
  if (statusCode === 401 || statusCode === 403) return 'Провайдер отклонил ключ доступа. Сообщите администратору демо.'
  if (statusCode === 429) return 'Провайдер сейчас перегружен запросами. Повторите через минуту.'
  if (name === 'TimeoutError' || name === 'AbortError') return 'Модель не ответила вовремя. Повторите запрос.'
  return 'Не удалось получить ответ модели. Повторите запрос или проверьте подключение к провайдеру.'
}

export function resetChatQuota() {
  hits.clear()
}
