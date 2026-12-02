import { createUIMessageStream, type ChatTransport, type UIMessage } from 'ai'

export const presets = ['Задержка посылки', 'Перенос доставки', 'Повреждение заказа']
export function messageText(message?: UIMessage) {
  return message?.parts.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('\n') ?? ''
}

const procedures = [
  {
    match: /этаж|подъезд|домофон|адрес|квартир|вход|подъехал|у двери/i,
    action:
      'Передайте уточнение курьеру в комментарии к текущей доставке. Попросите подтвердить, что он увидел изменения.',
    draft: 'Передадим курьеру уточнение о месте встречи. Напишите нужный подъезд, этаж и ориентир.'
  },
  {
    match: /опозд|задерж|не приш|не приех|где.{0,12}(посыл|заказ)|статус/i,
    action: 'Сверьте последнее сканирование с обещанным сроком и уточните статус у перевозчика.',
    draft: 'Проверим последнее сканирование посылки и уточним срок у перевозчика.'
  },
  {
    match: /перен[ое]с|перенести|врем|интервал|завтра|вечер|другой день/i,
    action: 'Согласуйте новый интервал с клиентом и проверьте доступность курьера до подтверждения.',
    draft:
      'Подскажите удобный день и интервал доставки. Проверим их с курьером и вернёмся с подтверждением.'
  },
  {
    match: /поврежд|разбит|слом|помял|брак|порван/i,
    action:
      'Сохраните фото упаковки и повреждённого товара, передайте описание специалисту по возвратам.',
    draft:
      'Пожалуйста, сохраните упаковку и приложите фото повреждения. По ним сможем оформить обращение.'
  },
  {
    match: /возврат|вернуть|обмен|не тот|перепут|другой товар|не подош/i,
    action:
      'Сверьте позиции заказа, причину обращения и состояние товара. Уточните условия возврата у продавца.',
    draft:
      'Уточните, какой товар вы получили и какую позицию ожидали. Проверим варианты обмена или возврата.'
  },
  {
    match: /оплат|чек|сумм|сдач|списал/i,
    action:
      'Сверьте сумму заказа и статус платежа в учётной системе. Для проверки достаточно номера заказа и даты.',
    draft: 'Уточните номер заказа и дату платежа. Мы проверим сумму и статус операции.'
  }
]

export function prepareDispatch(messages: UIMessage[]) {
  const requests = messages.filter((message) => message.role === 'user').map(messageText)
  const first = requests[0] ?? ''
  const current = requests.at(-1) ?? ''
  const summary = requests
    .slice(-4)
    .map((line) => '• ' + line.slice(0, 400))
    .join('\n')
  const procedure = requests
    .toReversed()
    .map((line) => procedures.find((item) => item.match.test(line)))
    .find(Boolean)
  const floor = requests
    .join('\n')
    .match(/(?:этаж[ае]?\s*[:№]?\s*(\d{1,2})|(\d{1,2})[ -]?(?:й|ый|ом)?\s*этаж)/gi)
    ?.at(-1)
  const details = floor && procedure === procedures[0] ? ' Ориентир из переписки: ' + floor + '.' : ''
  let draft =
    procedure?.draft ??
    'Уточните номер заказа и какой результат нужен. По этим данным оператор подберёт следующее действие.'
  if (details)
    draft = 'Передадим курьеру уточнение: ' + floor + '. Попросим его подтвердить место встречи.'
  if (/кратко|короче|ответ клиенту|что написать|сформулируй/i.test(current)) {
    return { answer: 'Текст для клиента по текущему обращению:\n' + draft, draft }
  }
  if (/резюме|итог|сводк|суммируй/i.test(current) && requests.length > 1)
    return {
      answer:
        'Карточка обращения:\n' +
        requests
          .slice(0, -1)
          .map((q) => '• ' + q.slice(0, 400))
          .join('\n') +
        '\nСледующий шаг: ' +
        (procedure?.action ?? 'Передать вопрос профильному специалисту.'),
      draft
    }
  const action =
    procedure?.action ??
    'Уточните ожидаемый результат и передайте описание ответственному специалисту. Локальная памятка собирает карточку обращения; для вопросов вне доставки выберите подключённую языковую модель.'
  const answer =
    requests.length === 1
      ? action + details + '\n\nОбращение:\n' + first.slice(0, 800)
      : action + details + '\n\nОбращение с уточнениями:\n' + summary
  return { answer, draft }
}

// Feed the same AI SDK message lifecycle as a provider stream, entirely in the browser.
export const localTransport: ChatTransport<UIMessage> = {
  async sendMessages({ messages, abortSignal }) {
    const { answer, draft } = prepareDispatch(messages)
    return createUIMessageStream({
      execute: async ({ writer }) => {
        writer.write({ type: 'start', messageMetadata: { draft } })
        writer.write({ type: 'text-start', id: 'reply' })
        for (const delta of answer.match(/[\s\S]{1,20}/g) ?? []) {
          if (abortSignal?.aborted) break
          writer.write({ type: 'text-delta', id: 'reply', delta })
          await new Promise((resolve) => setTimeout(resolve, 18))
        }
        writer.write({ type: 'text-end', id: 'reply' })
        writer.write({ type: 'finish' })
      }
    })
  },
  async reconnectToStream() {
    return null
  }
}
