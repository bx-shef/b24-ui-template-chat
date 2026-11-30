<script setup lang="ts">
import type { ChatStatus, UIMessage } from 'ai'

const messages = ref<UIMessage[]>([])
const input = ref('')
const status = ref<ChatStatus>('ready')
const failNext = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
const history = useTemplateRef<HTMLElement>('history')
watch(
  () => messages.value.length,
  () => {
    if (history.value) history.value.scrollTop = history.value.scrollHeight
  },
  { flush: 'post' }
)
let nextId = 0

function append(role: 'user' | 'assistant', text: string) {
  messages.value.push({ id: String(++nextId), role, parts: [{ type: 'text', text }] })
}

const scenarios = [
  {
    title: 'Задержка посылки',
    reply:
      'Сверьте последнее сканирование с обещанным сроком. Назначьте ответственного за уточнение у перевозчика.'
  },
  {
    title: 'Перенос доставки',
    reply: 'Запросите номер заказа и удобный интервал. После согласования передайте интервал курьеру.'
  },
  {
    title: 'Повреждение заказа',
    reply:
      'Зафиксируйте состояние упаковки и состав заказа. Передайте обращение специалисту по возвратам.'
  }
]
function respond() {
  const last = messages.value?.at(-1)?.parts.find((part) => part.type === 'text')
  const text = last?.type === 'text' ? last.text.toLowerCase() : ''
  const answer =
    scenarios.find((item) => text.includes(item.title.toLowerCase()))?.reply ??
    'Выберите сценарий: задержка посылки, перенос доставки, повреждение заказа.'

  const fail = failNext.value
  failNext.value = false
  status.value = 'submitted'
  timer = setTimeout(() => {
    timer = undefined
    if (fail) {
      status.value = 'error'
      return
    }
    append('assistant', answer)
    status.value = 'ready'
  }, 650)
}

function send() {
  const text = input.value.trim()
  if (!text || status.value === 'submitted') return
  append('user', text)
  input.value = ''
  respond()
}

function cancel() {
  clearTimeout(timer)
  timer = undefined
  status.value = 'ready'
}

function clear() {
  cancel()
  messages.value = []
  input.value = ''
  failNext.value = false
}

onBeforeUnmount(cancel)
</script>

<template>
  <main class="workspace">
    <aside class="workspace-aside">
      <strong>Стол оператора</strong>
      <details>
        <summary>Настройки демо</summary>
        <div class="flex flex-wrap gap-2">
          <B24Button label="Очистить историю" @click="clear" />
          <label class="self-center"
            ><input v-model="failNext" type="checkbox" > Ошибка следующего ответа</label
          >
        </div>
      </details>
    </aside>
    <div class="workspace-main conversation" :class="{ ongoing: messages.length }">
      <h1>Помощник оператора доставки</h1>
      <p v-if="!messages.length" class="chat-intro">
        Выберите тему или введите вопрос. Ответы воспроизводят локальный учебный сценарий.
      </p>
      <div v-if="!messages.length" class="suggestions">
        <B24Button
          v-for="item in scenarios"
          :key="item.title"
          :label="item.title"
          @click="input = item.title"
        />
      </div>
      <div v-if="messages.length" ref="history" class="chat-history">
        <B24ChatMessages :messages="messages" :status="status" />
      </div>
      <p v-if="status === 'submitted'" role="status">Подготовка ответа…</p>
      <div v-if="status === 'error'" class="grid justify-items-start gap-2">
        <p role="alert">Не удалось получить ответ.</p>
        <B24Button label="Повторить ответ" @click="respond" />
      </div>
      <B24ChatPrompt v-model="input" :status="status" placeholder="Сообщение" @submit="send">
        <B24ChatPromptSubmit
          :status="status"
          color="air-primary"
          :disabled="status === 'ready' && !input.trim()"
          :aria-label="
            status === 'submitted' ? 'Отменить ответ' : status === 'error' ? 'Повторить' : 'Отправить'
          "
          @stop="cancel"
          @reload="respond"
        />
      </B24ChatPrompt>
    </div>
  </main>
</template>
