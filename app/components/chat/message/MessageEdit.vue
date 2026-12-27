<script setup lang="ts">
import type { UIMessage } from 'ai'

const props = defineProps<{
  message: UIMessage
  text: string
  draft?: string
  busy: boolean
}>()

const emit = defineEmits<{
  save: [message: UIMessage, text: string]
  cancel: []
}>()

const editingText = ref(props.draft ?? props.text)
</script>

<template>
  <div class="flex flex-col gap-2 w-full">
    <B24Textarea
      v-model="editingText"
      autofocus
      autoresize
      :rows="1"
      size="xl"
      variant="no-border"
      :b24ui="{ base: 'p-0' }"
    />

    <div class="flex gap-1.5 justify-end">
      <B24Button
        size="sm"
        color="air-tertiary-no-accent"
        label="Отмена"
        @click="emit('cancel')"
      />
      <B24Button
        size="sm"
        label="Сохранить"
        :disabled="busy || !editingText.trim() || editingText === text"
        @click="emit('save', message, editingText)"
      />
    </div>
  </div>
</template>
