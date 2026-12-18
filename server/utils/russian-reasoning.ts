import type { UIMessageChunk } from 'ai'

const maxSourceLength = 4000
const maxTranslationsPerTurn = 2
const unavailable = 'Не удалось получить размышление на русском языке.'
const isRussian = (text: string) => {
  const russian = text.match(/[а-яё]/gi)?.length ?? 0
  const letters = text.match(/\p{L}/gu)?.length ?? 0
  return russian > 0 && russian >= 2 * (letters - russian)
}

export function russianReasoning(translate: (text: string) => Promise<string>) {
  const parts = new Map<string, string>()
  let remainingTranslations = maxTranslationsPerTurn
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    async transform(chunk, controller) {
      if (chunk.type === 'reasoning-start') {
        parts.set(chunk.id, '')
      } else if (chunk.type === 'reasoning-delta') {
        const text = parts.get(chunk.id) ?? ''
        parts.set(chunk.id, text + chunk.delta)
        return
      } else if (chunk.type === 'reasoning-end') {
        const source = parts.get(chunk.id)?.trim()
        parts.delete(chunk.id)
        if (source) {
          let delta = source
          if (!isRussian(source)) {
            delta = unavailable
            if (remainingTranslations > 0) {
              remainingTranslations--
              const translated = await translate(source.slice(0, maxSourceLength)).catch(() => '')
              if (isRussian(translated)) {
                delta = source.length > maxSourceLength ? translated + '\n\nПоказан перевод начала размышления.' : translated
              }
            }
          }
          controller.enqueue({ type: 'reasoning-delta', id: chunk.id, delta })
        }
      }
      controller.enqueue(chunk)
    }
  })
}
