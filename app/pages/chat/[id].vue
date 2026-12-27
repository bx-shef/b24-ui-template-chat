<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { APICallError, DefaultChatTransport } from 'ai'
import type { UIMessage } from 'ai'
import type { ChatPromptQueueItem } from '@bxshefby/b24ui-nuxt/components/ChatPrompt.vue'

definePageMeta({ key: route => route.path })
const route = useRoute()
const toast = useToast()
const { model, models, operatorHeaders, canSend } = useModels()
const selected = computed(() => models.value.find(entry => entry.value === model.value))
const { webSearch, reasoning } = useChatSettings()
const { csrf, headerName } = useCsrf()

const { data } = await useFetch(`/api/chats/${route.params.id}`, {
  key: `chat-${route.params.id}`,
  cache: 'no-store'
})

const isOwner = computed(() => data.value?.isOwner ?? false)
const visibility = ref<'public' | 'private'>(data.value?.visibility ?? 'private')
const title = ref<string | null>(data.value?.title ?? null)

watch(() => data.value?.title, (next) => {
  title.value = next ?? null
})

// Messages sent while a response streams wait here, `UChatPrompt` queues a submit while the chat is busy
const queue = ref<ChatPromptQueueItem[]>([])

const {
  files,
  promptFiles,
  uploading,
  uploadedFiles,
  isQueuedUploading,
  takeQueuedFiles,
  clearFiles
} = useFileUploadWithStatus(route.params.id as string, queue)

const { data: votes } = await useLazyFetch(`/api/chats/${route.params.id}/votes`, {
  immediate: isOwner.value
})

const input = ref('')

// Последний вид запроса: отказ сервера до сохранения нового вопроса нужно отличать от сбоя повтора
let lastTrigger = ''
let pendingRetry: { id: string, saved: boolean } | undefined
let pendingEdit: { history: typeof messages.value, id: string, text: string } | undefined
const editDraft = ref<string>()

const { messages, status, error, sendMessage, regenerate, stop, clearError } = useChat({
  id: data.value?.id,
  messages: data.value?.messages,
  transport: new DefaultChatTransport({
    api: `/api/chats/${data.value?.id}`,
    headers: () => ({ [headerName]: csrf, ...operatorHeaders() }),
    prepareSendMessagesRequest({ body, messages, trigger }) {
      lastTrigger = trigger
      const last = messages.at(-1)
      return { body: { ...body, trigger, message: trigger === 'submit-message' ? last : undefined } }
    },
    body: () => ({
      model: model.value,
      webSearch: !!selected.value?.webSearch && webSearch.value,
      reasoning: !!selected.value?.reasoning && reasoning.value
    })
  }),
  onData: async (dataPart) => {
    if (dataPart.type === 'data-replaced' && pendingRetry && dataPart.data === pendingRetry.id) pendingRetry.saved = true
    if (dataPart.type === 'data-chat-title') {
      await refreshNuxtData('chats')
      const chatsCache = useNuxtData<{ id: string, label: string }[]>('chats')
      const updated = chatsCache.data.value?.find(c => c.id === data.value!.id)
      if (updated && updated.label !== 'Без названия') {
        title.value = updated.label
      }
    }
  }
})

// AI SDK устанавливает статус error только после вызова onError.
// В этот момент clearError уже может вернуть поле в состояние ready.
let queuePaused = false
const failure = ref<{ description: string, restore: string, retry: 'draft' | 'answer' | null }>()
function restoreQuestion() {
  if (!failure.value?.restore) return
  input.value = [input.value, failure.value.restore].filter(Boolean).join('\n')
  failure.value = undefined
}

watch(error, (cause) => {
  if (!cause) return
  const http = APICallError.isInstance(cause) ? cause : undefined
  let description = cause.message
  if (http?.responseBody) {
    try {
      const body = JSON.parse(http.responseBody)
      if (typeof body?.message === 'string') description = body.message
    } catch {
      // Ответ прокси может быть обычным текстом.
    }
  }

  const last = messages.value.at(-1) as UIMessage | undefined
  let restore = ''
  let retry: 'draft' | 'answer' | null = pendingRetry || pendingEdit ? null : 'answer'
  if (pendingEdit && http) {
    messages.value = pendingEdit.history
    editDraft.value = pendingEdit.text
    editingMessageId.value = pendingEdit.id
    pendingEdit = undefined
    queuePaused = true
    clearError()
  } else if (http?.statusCode && http.statusCode >= 400 && http.statusCode < 500
    && lastTrigger === 'submit-message' && last?.role === 'user') {
    const text = last.parts.flatMap(part => part.type === 'text' ? [part.text] : []).join('\n')
    if (input.value || files.value.length) restore = text
    else {
      input.value = text
      retry = 'draft'
    }
    messages.value = messages.value.slice(0, -1)
    queuePaused = true
    clearError()
  }

  failure.value = {
    description: /[а-яё]/i.test(description) ? description : 'Не удалось получить ответ. Попробуйте ещё раз.',
    restore,
    retry: restore ? null : retry
  }
})

async function retryAnswer() {
  if (status.value === 'submitted' || status.value === 'streaming' || pendingRetry || pendingEdit) return
  if (!canSend()) return
  const last = messages.value.at(-1)
  if (!last) return
  // A transport error can occur before the server has stored this question.
  // Reuse its ID and parts instead of regenerating the previous exchange.
  if (lastTrigger === 'submit-message' && last.role === 'user') {
    await sendMessage({ messageId: last.id, parts: last.parts })
  } else {
    await regenerate()
  }
}

async function handleSubmit(e?: Event) {
  e?.preventDefault()
  if (!canSend()) return
  if ((input.value.trim() || uploadedFiles.value.length) && !uploading.value) {
    const files = uploadedFiles.value.length > 0 ? uploadedFiles.value : undefined
    queuePaused = false
    sendMessage(input.value.trim() ? { text: input.value, files } : { files: files! })
    input.value = ''
    clearFiles()
  }
}

function sendNext() {
  // A queued message waits for its files to finish uploading
  if (!queue.value[0] || isQueuedUploading(queue.value[0].files)) return

  const next = queue.value.shift()!

  const parts = takeQueuedFiles(next.files)
  // Nothing left to send when its only file failed to upload
  if (!next.text.trim() && !parts.length) return sendNext()

  // An array, even empty, starts the request right away: `undefined` is read as a `FileList` first while `status` stays `ready`
  sendMessage(next.text.trim() ? { text: next.text, files: parts } : { files: parts })
}

// Also runs when the files of the next queued message finish uploading
watch([status, () => isQueuedUploading(queue.value[0]?.files)], () => {
  if (status.value === 'submitted' || status.value === 'streaming') failure.value = undefined
  if (status.value === 'ready' && !queuePaused) {
    sendNext()
  }
})

// A queued message picked to be sent now is at the front of the queue, it goes out once the current response stops
function onSend() {
  if (status.value === 'submitted' || status.value === 'streaming') {
    stop()
  } else {
    queuePaused = false
    sendNext()
  }
}

const editingMessageId = ref<string | null>(null)

function startEdit(message: UIMessage) {
  if (editingMessageId.value) return

  editDraft.value = undefined
  editingMessageId.value = message.id
}

async function saveEdit(message: UIMessage, text: string) {
  if (!canSend()) return
  if (status.value === 'submitted' || status.value === 'streaming' || pendingEdit) return
  if (status.value === 'error') clearError()
  pendingEdit = { history: messages.value.slice(), id: message.id, text }
  editingMessageId.value = null
  try {
    await sendMessage({ text, messageId: message.id }, { body: { edit: true } })
  } finally {
    pendingEdit = undefined
  }
}

async function regenerateMessage(message: UIMessage) {
  if (!canSend()) return
  if (pendingRetry || status.value === 'submitted' || status.value === 'streaming') return
  const history = messages.value.slice()
  const last = history[history.length - 1]
  if (!last) return
  pendingRetry = { id: message.id, saved: false }
  queuePaused = true
  try {
    await regenerate({ messageId: message.id, body: { retry: { answer: message.id, last: last.id } } })
  } finally {
    const saved = pendingRetry.saved
    pendingRetry = undefined
    if (saved) {
      queuePaused = false
      sendNext()
    } else {
      messages.value = history
      clearError()
    }
  }
}

function getVote(messageId: string) {
  const vote = votes.value?.find(v => v.messageId === messageId)
  if (!vote) return null
  return !!vote.isUpvoted
}

async function vote(message: UIMessage, isUpvoted: boolean) {
  const snapshot = (votes.value ?? []).map(v => ({ ...v }))
  const toggling = getVote(message.id) === isUpvoted
  const next = toggling ? null : isUpvoted

  votes.value = next === null
    ? (votes.value ?? []).filter(v => v.messageId !== message.id)
    : [
        ...(votes.value ?? []).filter(v => v.messageId !== message.id),
        { chatId: data.value!.id, messageId: message.id, isUpvoted: next }
      ]

  try {
    await $fetch(`/api/chats/${data.value!.id}/votes`, {
      method: 'POST',
      headers: { [headerName]: csrf },
      body: next === null ? { messageId: message.id } : { messageId: message.id, isUpvoted: next }
    })
  } catch {
    votes.value = snapshot
    toast.add({
      description: 'Не удалось сохранить оценку',
      icon: 'i-bx24-outline-alert',
      color: 'danger'
    })
  }
}

onMounted(() => {
  if (isOwner.value && data.value?.messages.length === 1 && canSend()) {
    regenerate()
  }
})
</script>

<template>
  <B24DashboardPanel
    v-if="data?.id"
    id="chat"
    :key="data.id"
    class="relative min-h-0!"
    :b24ui="{ body: 'p-0 sm:p-0 overscroll-none scroll-pt-(--b24ui-header-height)' }"
  >
    <template #header>
      <ChatNavbar>
        <template #title>
          <ChatTitle
            :chat-id="data!.id"
            :title="title"
            :is-owner="isOwner"
            @update:title="title = $event"
          />
        </template>

        <ChatVisibility
          v-if="isOwner"
          :chat-id="data!.id"
          :visibility="visibility"
          @update:visibility="visibility = $event"
        />
      </ChatNavbar>
    </template>

    <template #body>
      <div class="flex flex-1">
        <B24Container class="flex-1 flex flex-col gap-4 sm:gap-6">
          <B24ChatMessages
            should-auto-scroll
            :messages="messages"
            :status="status"
            :class="['pt-(--b24ui-header-height)', !isOwner && 'pb-4 sm:pb-6']"
            :b24ui="{ footer: 'pt-4 sm:pt-6' }"
          >
            <template #indicator>
              <div class="flex items-center gap-1.5">
                <ChatIndicator />

                <B24ChatShimmer text="Думаю…" class="text-sm" />
              </div>
            </template>

            <template #files="{ message, parts }">
              <B24ChatAttachment
                v-for="(part, index) in parts"
                :key="`${message.id}-${index}`"
                :name="part.filename || removeRandomSuffix(getFileName(part.url))"
                :type="part.mediaType"
                :url="part.url"
              />
            </template>

            <template #content="{ message, streaming }">
              <ChatMessageContent
                :message="message"
                :streaming="streaming"
                :editing="isOwner && editingMessageId === message.id"
                :edit-draft="editingMessageId === message.id ? editDraft : undefined"
                :edit-busy="status === 'submitted' || status === 'streaming'"
                @save="saveEdit"
                @cancel-edit="editingMessageId = null"
              />
            </template>

            <template v-if="isOwner" #actions="{ message }">
              <ChatMessageActions
                :message="message"
                :streaming="status === 'streaming' && message.id === messages[messages.length - 1]?.id"
                :editing="editingMessageId === message.id"
                :vote="getVote(message.id)"
                @vote="(_message, isUpvoted) => vote(_message, isUpvoted)"
                @edit="startEdit"
                @regenerate="regenerateMessage"
              />
            </template>

            <template v-if="isOwner" #footer>
              <div v-if="failure" role="alert" class="flex flex-wrap items-center gap-2 rounded-lg bg-default p-3 text-sm text-highlighted">
                <span class="min-w-0 break-words">{{ failure.description }}</span>
                <B24Button v-if="failure.restore" label="Добавить отклонённый вопрос в поле" @click="restoreQuestion" />
                <B24Button
                  v-else-if="failure.retry === 'draft'"
                  label="Повторить"
                  :disabled="uploading || (!input.trim() && !uploadedFiles.length)"
                  @click="handleSubmit()"
                />
                <B24Button v-else-if="failure.retry === 'answer'" label="Повторить" @click="retryAnswer" />
              </div>
              <ChatPrompt
                v-model="input"
                v-model:files="promptFiles"
                v-model:queue="queue"
                :status="status"
                :error="error"
                :uploads="files"
                :uploading="uploading"
                class="[view-transition-name:chat-prompt] rounded-b-none backdrop-blur-sm"
                @submit="handleSubmit"
                @send="onSend"
                @stop="stop()"
                @reload="retryAnswer"
              />
            </template>
          </B24ChatMessages>
        </B24Container>
      </div>
    </template>
  </B24DashboardPanel>

  <B24Container v-else class="flex-1 flex flex-col gap-4 sm:gap-6">
    <B24Error :error="{ statusMessage: 'Чат не найден', statusCode: 404 }" class="min-h-full" />
  </B24Container>
</template>
