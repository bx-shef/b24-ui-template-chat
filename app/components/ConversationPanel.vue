<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import LikeIcon from '@bitrix24/b24icons-vue/outline/LikeIcon'
import DislikeIcon from '@bitrix24/b24icons-vue/outline/DislikeIcon'
import { DefaultChatTransport, type ChatTransport, type UIMessage } from 'ai'
import { localTransport, messageText, presets } from '../utils/dispatch'
import type { Dialog, MessageVote } from '../utils/dialogs'

const props = defineProps<{
  dialog?: Dialog
  initial?: string
  gatewayModel?: string | null
  failNext: boolean
}>()
const emit = defineEmits<{
  start: [text: string]
  save: [id: string, messages: UIMessage[]]
  vote: [id: string, choice: MessageVote | null]
  started: []
  simulatedError: []
}>()
const mode = defineModel<'local' | 'device' | 'gateway'>('mode', { required: true })
const token = defineModel<string>('token', { required: true })
const remote = new DefaultChatTransport({
  api: '/api/respond',
  headers: () => ({ authorization: 'Bearer ' + token.value })
})
const deviceProgress = ref('')
let releaseDevice: (() => void) | undefined
watch(mode, (next, previous) => {
  if (previous === 'device' && next !== 'device') releaseDevice?.()
})
const transport: ChatTransport<UIMessage> = {
  async sendMessages(request) {
    if (props.failNext) {
      emit('simulatedError')
      throw new Error('Проверка повторной отправки')
    }
    if (mode.value === 'device') {
      deviceProgress.value = 'Загружаем среду модели…'
      const { deviceTransport, releaseDeviceModel } = await import('../utils/deviceChat')
      releaseDevice = releaseDeviceModel
      return deviceTransport((text) => {
        deviceProgress.value = text
      }).sendMessages(request)
    }
    return (mode.value === 'gateway' ? remote : localTransport).sendMessages(request)
  },
  async reconnectToStream() {
    return null
  }
}
const { messages, status, error, sendMessage, regenerate, stop, clearError } = useChat({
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
  { value: 'device', label: 'Qwen на устройстве · 429 МБ' },
  ...(props.gatewayModel ? [{ value: 'gateway', label: props.gatewayModel }] : [])
])
function track(name: string) {
  document.dispatchEvent(new CustomEvent('template-action', { detail: { name } }))
}
const threadId = props.dialog?.id
watch(
  messages,
  (list) => {
    if (threadId) emit('save', threadId, list)
  },
  { flush: 'sync' }
)
onMounted(() => {
  if (!props.initial) return
  const text = props.initial
  emit('started')
  void sendMessage({ text })
})
onBeforeUnmount(() => {
  void stop()
  releaseDevice?.()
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
function retry(message?: UIMessage) {
  const target = message ?? last.value
  if (target?.role === 'assistant') emit('vote', target.id, null)
  void regenerate(message ? { messageId: message.id } : undefined)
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
    {{ mode === 'local'
      ? 'Опишите вопрос своими словами. Памятка соберёт карточку обращения и предложит следующий шаг для оператора.'
      : 'Задайте вопрос модели. В следующих сообщениях можно уточнять детали и дополнять вопрос текстовым файлом.' }}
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
            @click="retry(message)"
          />
          <B24Button
            size="xs"
            :icon="LikeIcon"
            title="Полезный ответ"
            aria-label="Полезный ответ"
            :aria-pressed="dialog?.votes?.[message.id] === 'up'"
            :color="dialog?.votes?.[message.id] === 'up' ? 'air-selection' : 'air-tertiary-no-accent'"
            :disabled="busy"
            @click="emit('vote', message.id, 'up')"
          />
          <B24Button
            size="xs"
            :icon="DislikeIcon"
            title="Неполезный ответ"
            aria-label="Неполезный ответ"
            :aria-pressed="dialog?.votes?.[message.id] === 'down'"
            :color="dialog?.votes?.[message.id] === 'down' ? 'air-selection' : 'air-tertiary-no-accent'"
            :disabled="busy"
            @click="emit('vote', message.id, 'down')"
          />
        </template>
      </template>
    </B24ChatMessages>
    <B24PageCard v-if="draft" title="Ответ клиенту" class="chat-result mt-4">
      <p>{{ draft }}</p>
      <B24Button label="Скопировать ответ клиенту" size="sm" @click="copy(draft)" />
    </B24PageCard>
  </div>
  <B24Button
    v-if="status === 'ready' && last?.role === 'user'"
    label="Повторить ответ"
    size="sm"
    class="self-start"
    @click="retry()"
  />
  <p v-if="feedback" role="status">{{ feedback }}</p>
  <p v-if="status === 'error'" role="alert">
    {{
      mode === 'device'
        ? error?.message || 'Не удалось получить ответ на устройстве.'
        : 'Не удалось получить ответ. Проверьте доступ к модели или повторите отправку.'
    }}
  </p>
  <p v-if="status === 'submitted'" role="status">
    {{ mode === 'device' ? deviceProgress : 'Подготовка ответа…' }}
  </p>
  <div v-if="editing" class="flex items-center gap-2">
    <span>Новая версия заменит продолжение с этого сообщения.</span>
    <B24Button size="xs" label="Отменить правку" @click="cancelEdit" />
  </div>
  <B24ChatPrompt
    v-model="input"
    v-model:files="files"
    v-model:queue="queue"
    :multiple="false"
    accept=".txt,.md,.csv"
    :status="status"
    variant="outline"
    :b24ui="{
      root: 'shadow-sm border border-(--ui-color-design-outline-stroke) focus-within:ring-2 focus-within:ring-(--ui-color-design-outline-focused-stroke)',
      footer: 'justify-between'
    }"
    placeholder="Сообщение"
    @submit="submit()"
    @send="sendQueued"
  >
    <template #footer="{ open }">
      <div class="flex flex-wrap items-center gap-1">
        <B24Button size="xs" color="air-tertiary-no-accent" label="Вложить текст" @click="open" />
        <B24Select
          v-model="mode"
          :items="models"
          :disabled="busy"
          aria-label="Модель ответа"
          size="xs"
        />
      </div>
    </template>
    <B24ChatPromptSubmit
      :status="status"
      color="air-primary"
      :disabled="reading || (status === 'ready' && !input.trim() && !files.length)"
      :aria-label="busy ? 'Отменить ответ' : status === 'error' ? 'Повторить ответ' : 'Отправить'"
      @stop="stop"
      @reload="retry()"
    />
  </B24ChatPrompt>
  <p v-if="mode === 'device'" class="text-sm">
    При первой отправке браузер скачает Qwen2.5 0.5B с Hugging Face (около 429 МБ) и сохранит её на
    устройстве. Вопрос, вложение и ответ обрабатываются здесь. Модель использует последние сообщения,
    которые помещаются в контекст.
  </p>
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
