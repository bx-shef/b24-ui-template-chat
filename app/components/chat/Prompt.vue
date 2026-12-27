<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import type { ChatStatus } from 'ai'
import type { ChatPromptQueueItem } from '@bxshefby/b24ui-nuxt/components/ChatPrompt.vue'

const props = withDefaults(defineProps<{
  status?: ChatStatus
  error?: Error
  /** The upload state of the files, in the same order as `v-model:files`. */
  uploads?: FileWithStatus[]
  uploading?: boolean
  disabled?: boolean
}>(), {
  status: 'ready',
  error: undefined,
  uploads: () => []
})

const emit = defineEmits<{
  submit: [event: Event]
  send: []
  stop: []
  reload: []
}>()

const input = defineModel<string>({ default: '' })
const files = defineModel<File[]>('files', { default: () => [] })
// Messages sent during a response wait in a queue where the parent binds `v-model:queue`
const queue = defineModel<ChatPromptQueueItem[]>('queue')

const { provider, token } = useModels()
const route = useRoute()
// Public chat creation accepts only text. Existing chats also accept an operator code.
const textOnly = computed(() => !provider.value || (provider.value.publicAccess && (!route.params.id || !token.value.trim())))

// Without a file model ChatPrompt ignores files, but the browser could still open a dropped file.
useEventListener(['dragover', 'drop'], (event: DragEvent) => {
  if (textOnly.value && event.dataTransfer?.types.includes('Files')) event.preventDefault()
})

const dictation = ref<'idle' | 'recording' | 'transcribing'>('idle')
const dictationPreview = ref('')
const placeholder = computed(() => {
  if (dictation.value !== 'idle') {
    return dictationPreview.value || (dictation.value === 'recording' ? 'Слушаю…' : 'Распознаю речь…')
  }
  if (queue.value && (props.status === 'submitted' || props.status === 'streaming')) {
    return 'Добавить в очередь…'
  }
  return 'Напишите сообщение…'
})

const canDictate = computed(() => dictation.value !== 'idle' || (props.status === 'ready' && !input.value.trim() && !files.value.length))

function appendTranscript(text: string) {
  input.value = input.value.trim() ? `${input.value.trimEnd()} ${text}` : text
}
</script>

<template>
  <B24ChatPrompt
    v-model="input"
    v-model:queue="queue"
    :files="textOnly ? undefined : files"
    :accept="FILE_UPLOAD_CONFIG.acceptPattern"
    :status="status"
    :error="error"
    :disabled="disabled"
    :placeholder="placeholder"
    variant="outline"
    :b24ui="{ base: ['px-1.5', dictation !== 'idle' && 'placeholder:italic'] }"
    @update:files="files = $event ?? []"
    @submit="emit('submit', $event)"
    @send="emit('send')"
  >
    <template #files="{ remove }">
      <B24ChatAttachment
        v-for="(upload, index) in uploads"
        :key="upload.id"
        :file="upload.file"
        :status="upload.status === 'uploaded' ? 'idle' : upload.status"
        :description="upload.error"
        size="sm"
        removable
        @remove="remove(index)"
      />
    </template>

    <template #footer="{ open }">
      <ChatPromptMenu :text-only="textOnly" :open="open" />

      <div class="flex items-center gap-1">
        <ModelSelect />

        <ChatDictateButton
          v-if="provider?.dictation && canDictate"
          v-model:state="dictation"
          v-model:preview="dictationPreview"
          :disabled="uploading || disabled"
          @transcript="appendTranscript"
        />
        <B24ChatPromptSubmit
          v-else
          :status="status"
          :disabled="uploading || disabled"
          color="air-primary"
          size="sm"
          @stop="emit('stop')"
          @reload="emit('reload')"
        />
      </div>
    </template>
  </B24ChatPrompt>
</template>
