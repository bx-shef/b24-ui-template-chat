interface Message {
  id: string
  role: 'user' | 'assistant'
  parts: { type: 'text', text: string }[]
}

export interface Dialog {
  id: string
  title: string
  messages: Message[]
}

export const key = 'b24-delivery-chat-v1'
export function readDialogs(): Dialog[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved) && saved.every(item =>
      item && typeof item.id === 'string' && typeof item.title === 'string' && Array.isArray(item.messages)
      && item.messages.every((message: Message) => message && ['user', 'assistant'].includes(message.role)
        && Array.isArray(message.parts) && message.parts.every(part => part?.type === 'text' && typeof part.text === 'string')))
    ) return saved
  } catch {
    // Start with a local conversation when storage is unavailable.
  }
  return []
}
