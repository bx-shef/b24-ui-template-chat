<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { DefaultChatTransport, type ChatTransport, type UIMessage } from 'ai'
import { localTransport, messageText, presets } from '../utils/dispatch'
import type { Dialog } from '../utils/dialogs'

const props = defineProps<{
  dialog?: Dialog
  initial?: string
  gatewayModel?: string | null
  failNext: boolean
}>()
const emit = defineEmits<{
  start: [text: string]
  save: [id: string, messages: UIMessage[]]
  started: []
  simulatedError: []
}>()
const mode = defineModel<'local' | 'gateway'>('mode', { required: true })
const token = defineModel<string>('token', { required: true })
const remote = new DefaultChatTransport({
  api: '/api/respond',
  headers: () => ({ authorization: 'Bearer ' + token.value })
})
const transport: ChatTransport<UIMessage> = {
  async sendMessages(request) {
    if (props.failNext) {
      emit('simulatedError')
      throw new Error('Проверка повторной отправки')
    }
    return (mode.value === 'gateway' ? remote : localTransport).sendMessages(request)
  },
  async reconnectToStream() {
    return null
  }
}
const { messages, status, sendMessage, regenerate, stop, clearError } = useChat({
  id: props.dialog?.id,
  messages: props.dialog?.messages ?? [],
  transport,
  throttle: 35
})
const busy = computed(() => status.value === 'submitted' || status.value === 'streaming')
const input = ref('')
const files = ref<File[]>([])
const editing = ref('')
const feedback = ref('')
const queue = ref<{ text: string; files?: File[] }[]>([])
const reading = ref(false)
const last = computed(() => messages.value.at(-1))
const draft = computed(() => {
  const value = last.value?.metadata as { draft?: unknown } | undefined
  return last.value?.role === 'assistant' && typeof value?.draft === 'string' && !busy.value
    ? value.draft
    : ''
})
const models = computed(() => [
  { value: 'local', label: 'Памятка оператора' },
  ...(props.gatewayModel ? [{ value: 'gateway', label: props.gatewayModel }] : [])
])
function track(name: string) {
  document.dispatchEvent(new CustomEvent('template-action', { detail: { name } }))
}
const threadId = props.dialog?.id
watch(messages, list => { if (threadId) emit('save', threadId, list) }, { flush: 'sync' })
onMounted(() => {
  if (!props.initial) return
  const text = props.initial
  emit('started')
  void sendMessage({ text })
})
onBeforeUnmount(() => {
  void stop()
})

async function submit(text = input.value, attachments = files.value, preset = false) {
  if (reading.value || busy.value) return
  feedback.value = ''
  if (!text.trim() && !attachments.length) return
  if (mode.value === 'gateway' && !token.value.trim()) {
    feedback.value = 'Введите код доступа к модели.'
    return
  }
  reading.value = true
  try {
    let content = text.trim()
    if (attachments.length) {
      const file = attachments[0]!
      if (file.size > 16_384 || !/\.(txt|md|csv)$/i.test(file.name)) {
        feedback.value = 'Выберите текстовый файл TXT, MD или CSV размером до 16 КБ.'
        return
      }
      const body = await file.text()
      if (!body.trim() || body.includes('\u0000')) {
        feedback.value = 'Файл должен содержать текст.'
        return
      }
      content += '\n\nВложение «' + file.name + '»:\n' + body
    }
    if (content.length > 20_000) {
      feedback.value = 'Одно сообщение может содержать до 20 000 символов.'
      return
    }
    if (preset) track('prompt_preset_selected')
    if (!props.dialog) {
      emit('start', content.trim())
      return
    }
    const messageId = editing.value || undefined
    input.value = ''
    files.value = []
    editing.value = ''
    clearError()
    void sendMessage({ text: content.trim(), messageId })
  } catch {
    feedback.value = 'Не удалось прочитать вложение. Прикрепите файл ещё раз.'
  } finally {
    reading.value = false
  }
}
async function sendQueued() {
  if (busy.value) {
    await stop()
    return
  }
  const item = queue.value.shift()
  if (item) await submit(item.text, item.files ?? [])
}
watch(status, (state) => {
  if (state === 'ready' && queue.value.length) void sendQueued()
})
function edit(message: UIMessage) {
  input.value = messageText(message)
  editing.value = message.id
  document.querySelector<HTMLTextAreaElement>('textarea')?.focus()
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    feedback.value = 'Ответ клиенту скопирован.'
    track('response_copied')
  } catch {
    feedback.value = 'Скопируйте текст ответа вручную.'
  }
}
function cancelEdit() {
  editing.value = ''
  input.value = ''
}
function clear() {
  queue.value = []
  void stop()
  messages.value = []
  editing.value = ''
  files.value = []
  input.value = ''
  feedback.value = ''
  clearError()
}
defineExpose({ clear })
</script>

<template>
  <h1 :class="messages.length ? 'sr-only' : 'text-3xl sm:text-4xl font-bold'">
    {{ dialog?.title || 'Помощник оператора доставки' }}
  </h1>
  <p v-if="!messages.length" class="max-w-xl">
    Опишите вопрос своими словами. Памятка соберёт карточку обращения и предложит следующий шаг для
    оператора.
  </p>
  <div v-if="messages.length" class="flex-1 min-h-0 overflow-y-auto">
    <B24ChatMessages :messages="messages" :status="status">
      <template #actions="{ message }">
        <B24Button
          v-if="message.role === 'user'"
          :disabled="busy"
          size="xs"
          label="Изменить"
          @click="edit(message)"
        />
        <template v-else>
          <B24Button size="xs" label="Копировать" @click="copy(messageText(message))" />
          <B24Button
            :disabled="busy"
            size="xs"
            label="Повторить ответ"
            @click="regenerate({ messageId: message.id })"
          />
        </template>
      </template>
    </B24ChatMessages>
    <B24PageCard v-if="draft" title="Ответ клиенту" class="chat-result mt-4">
      <p>{{ draft }}</p>
      <B24Button label="Скопировать ответ клиенту" size="sm" @click="copy(draft)" />
    </B24PageCard>
  </div>
  <p v-if="feedback" role="status">{{ feedback }}</p>
  <p v-if="status === 'error'" role="alert">
    Не удалось получить ответ. Проверьте доступ к модели или повторите отправку.
  </p>
  <p v-if="status === 'submitted'" role="status">Подготовка ответа…</p>
  <div v-if="editing" class="flex items-center gap-2">
    <span>Новая версия заменит продолжение с этого сообщения.</span>
    <B24Button
      size="xs"
      label="Отменить правку"
      @click="cancelEdit"
    />
  </div>
  <B24ChatPrompt
    v-model="input"
    v-model:files="files"
    v-model:queue="queue"
    :multiple="false"
    accept=".txt,.md,.csv"
    :status="status"
    placeholder="Сообщение"
    @submit="submit()"
    @send="sendQueued"
  >
    <template #footer="{ open }">
      <div class="flex flex-wrap items-center gap-1">
        <B24Button size="xs" color="air-tertiary-no-accent" label="Вложить текст" @click="open" />
        <B24Select
          v-if="gatewayModel"
          v-model="mode"
          :items="models"
          :disabled="busy"
          aria-label="Модель ответа"
          size="xs"
        />
        <span v-else class="text-xs">Локальная памятка</span>
      </div>
    </template>
    <B24ChatPromptSubmit
      :status="status"
      color="air-primary"
      :disabled="reading || (status === 'ready' && !input.trim() && !files.length)"
      :aria-label="busy ? 'Отменить ответ' : status === 'error' ? 'Повторить ответ' : 'Отправить'"
      @stop="stop"
      @reload="regenerate()"
    />
  </B24ChatPrompt>
  <label v-if="mode === 'gateway'" class="grid gap-1 text-sm"
    >Код доступа к модели
    <B24Input v-model="token" type="password" autocomplete="off" />
    <span>При отправке история этой переписки и текст вложения поступят в AI Gateway.</span>
  </label>
  <div v-if="!messages.length" class="flex flex-wrap gap-2">
    <B24Button
      v-for="topic in presets"
      :key="topic"
      :label="topic"
      rounded
      size="sm"
      color="air-secondary"
      @click="submit(topic, [], true)"
    />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .chat-result {
    animation: reveal-reply 180ms ease-out;
  }

  @keyframes reveal-reply {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}
</style>
