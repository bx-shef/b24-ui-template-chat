import type { UIMessageChunk } from 'ai'

const maxSourceLength = 4000
const unavailable = 'Не удалось получить размышление на русском языке.'
const isRussian = (text: string) => {
  const russian = text.match(/[а-яё]/gi)?.length ?? 0
  const latin = text.match(/[a-z]/gi)?.length ?? 0
  return russian > 0 && russian >= 2 * latin
}

export function russianReasoning(translate: (text: string) => Promise<string>) {
  const parts = new Map<string, string>()
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    async transform(chunk, controller) {
      if (chunk.type === 'reasoning-start') {
        parts.set(chunk.id, '')
      } else if (chunk.type === 'reasoning-delta') {
        const text = parts.get(chunk.id) ?? ''
        parts.set(chunk.id, text + chunk.delta.slice(0, Math.max(0, maxSourceLength - text.length)))
        return
      } else if (chunk.type === 'reasoning-end') {
        const source = parts.get(chunk.id)?.trim()
        parts.delete(chunk.id)
        if (source) {
          let delta = source
          if (!isRussian(source)) {
            const translated = await translate(source).catch(() => '')
            delta = isRussian(translated) ? translated : unavailable
          }
          controller.enqueue({ type: 'reasoning-delta', id: chunk.id, delta })
        }
      }
      controller.enqueue(chunk)
    }
  })
}
