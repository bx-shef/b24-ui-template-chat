import type { UIMessage } from 'ai'

export type MessageVote = 'up' | 'down'

export interface Dialog {
  id: string
  title: string
  messages: UIMessage[]
  votes?: Record<string, MessageVote>
}

export function keepMessageVotes(messages: UIMessage[], value: unknown): Record<string, MessageVote> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const votes = value as Record<string, unknown>
  return Object.fromEntries(
    messages.flatMap(({ id, role }) => {
      if (role !== 'assistant' || !Object.hasOwn(votes, id)) return []
      const vote = votes[id]
      return vote === 'up' || vote === 'down' ? [[id, vote]] : []
    })
  )
}

export function updateMessageVote(dialog: Dialog, id: string, choice: MessageVote | null) {
  if (!dialog.messages.some((message) => message.id === id && message.role === 'assistant')) return
  const votes = keepMessageVotes(dialog.messages, dialog.votes)
  if (choice && votes[id] !== choice) {
    dialog.votes = { ...votes, [id]: choice }
    return
  }
  dialog.votes = Object.fromEntries(Object.entries(votes).filter(([messageId]) => messageId !== id))
}

export const key = 'b24-delivery-chat-v1'
export function readDialogs(): Dialog[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved))
      return saved
        .filter(
          (item): item is Dialog =>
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
        .map((dialog) =>
          dialog.votes ? { ...dialog, votes: keepMessageVotes(dialog.messages, dialog.votes) } : dialog
        )
  } catch {
    /* The tab can still be used when storage is unavailable. */
  }
  return []
}
