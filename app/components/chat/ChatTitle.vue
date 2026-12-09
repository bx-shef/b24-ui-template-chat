<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt/components/DropdownMenu.vue'

const props = defineProps<{
  chatId: string
  title?: string | null
  isOwner: boolean
}>()

const emit = defineEmits<{
  'update:title': [title: string]
}>()

const { renameChat, deleteChat } = useChatActions()

const displayTitle = computed(() => props.title || 'Без названия')

async function rename() {
  const newTitle = await renameChat(props.chatId, props.title)
  if (newTitle) emit('update:title', newTitle)
}

const items = computed<DropdownMenuItem[][]>(() => [[
  {
    label: 'Переименовать',
    icon: 'i-bx24-outline-edit-l',
    onSelect: rename
  }
], [
  {
    label: 'Удалить',
    icon: 'i-bx24-outline-trashcan',
    color: 'danger' as const,
    onSelect: () => deleteChat(props.chatId)
  }
]])
</script>

<template>
  <span v-if="!isOwner" class="text-sm font-medium text-highlighted truncate min-w-0 max-w-3xs">
    {{ displayTitle }}
  </span>

  <B24DropdownMenu
    v-else
    :items="items"
    :content="{ align: 'end' }"
    :b24ui="{ content: 'min-w-44' }"
  >
    <B24Button
      color="air-tertiary-no-accent"
      :use-dropdown="true"
      :label="displayTitle"
      trailing-icon="i-bx24-outline-chevron-down-l"
      :class="['group min-w-0 max-w-3xs data-[state=open]:bg-elevated', { 'text-muted': !title }]"
      :b24ui="{
        trailingIcon: 'text-dimmed shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200'
      }"
    />
  </B24DropdownMenu>
</template>
