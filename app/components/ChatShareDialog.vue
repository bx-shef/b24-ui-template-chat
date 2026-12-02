<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { messageText } from '../utils/dispatch'
import type { Dialog } from '../utils/dialogs'
import { encodeSnapshot, type SnapshotMessage } from '../utils/sharedSnapshot'

const props = defineProps<{ dialog?: Dialog }>()
const open = defineModel<boolean>('open', { required: true })
const link = ref('')
const status = ref('')
const failed = ref(false)
const canShare = computed(() => !!props.dialog?.messages.length)
watch(open, () => {
  link.value = ''
  status.value = ''
  failed.value = false
})

function createLink() {
  const dialog = props.dialog
  if (!dialog) return
  const transcript = dialog.messages.flatMap((message): SnapshotMessage[] => {
    if (message.role !== 'user' && message.role !== 'assistant') return []
    const text = messageText(message)
    return text.trim() ? [{ role: message.role, text }] : []
  })
  const fragment = encodeSnapshot(dialog.title, transcript)
  failed.value = !fragment
  if (fragment) {
    const url = new URL('/share', window.location.origin)
    url.hash = fragment
    link.value = url.href
    status.value = 'Ссылка на снимок готова.'
  }
}

async function copyLink() {
  const current = link.value
  if (!current) return
  try {
    await navigator.clipboard.writeText(current)
    if (link.value === current) status.value = 'Ссылка скопирована.'
  } catch {
    if (link.value === current) status.value = 'Выделите ссылку в поле и скопируйте её.'
  }
}
</script>

<template>
  <B24Modal v-model:open="open" title="Поделиться снимком">
    <template #body>
      <div class="grid gap-3">
        <p>
          Снимок содержит название диалога, видимые сообщения и текст вложений на момент создания.
          Любой, у кого есть полная ссылка, сможет прочитать снимок.
        </p>
        <B24Button
          v-if="!link"
          label="Создать ссылку"
          color="air-primary"
          class="justify-self-start"
          :disabled="!canShare"
          @click="createLink"
        />
        <template v-else>
          <B24FormField label="Ссылка на снимок">
            <B24Input class="w-full" :model-value="link" readonly spellcheck="false" autocomplete="off" />
          </B24FormField>
          <B24Button
            label="Скопировать ссылку"
            color="air-primary"
            class="justify-self-start"
            @click="copyLink"
          />
        </template>
        <p v-if="failed" role="alert">
          Переписку нельзя поместить в ссылку. Для снимка подходит диалог с текстом до 32 коротких
          сообщений.
        </p>
        <p v-if="status" role="status">{{ status }}</p>
      </div>
    </template>
  </B24Modal>
</template>
