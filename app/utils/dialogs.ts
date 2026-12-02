import type { UIMessage } from 'ai'

export interface Dialog {
  id: string
  title: string
  messages: UIMessage[]
}

export const key = 'b24-delivery-chat-v1'
export function readDialogs(): Dialog[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved))
      return saved.filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Array.isArray(item.messages) &&
          item.messages.every(
            (message: UIMessage) =>
              message &&
              ['user', 'assistant'].includes(message.role) &&
              typeof message.id === 'string' &&
              Array.isArray(message.parts) &&
              message.parts.every(
                (part) =>
                  part?.type === 'step-start' || (part?.type === 'text' && typeof part.text === 'string')
              )
          )
      )
  } catch {
    /* The tab can still be used when storage is unavailable. */
  }
  return []
}
