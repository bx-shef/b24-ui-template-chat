<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt/components/DropdownMenu.vue'

const props = defineProps<{
  open: () => void
}>()

const { model, models } = useModels()
const active = computed(() => models.value.find(entry => entry.value === model.value))
const { webSearch, reasoning } = useChatSettings()

defineShortcuts({
  meta_u: {
    usingInput: true,
    handler: () => {
      props.open()
    }
  }
})

const items = computed<DropdownMenuItem[][]>(() => [[{
  label: 'Добавить файлы или фото',
  icon: 'i-bx24-outline-attach',
  kbds: ['meta', 'U'],
  onSelect: () => props.open()
}], [{
  label: 'Поиск в интернете',
  icon: 'i-bx24-outline-earth',
  type: 'checkbox',
  disabled: !active.value?.webSearch,
  checked: !!active.value?.webSearch && webSearch.value,
  onUpdateChecked: (checked: boolean) => {
    webSearch.value = checked
  },
  onSelect: (e: Event) => e.preventDefault()
}, {
  label: 'Режим рассуждения',
  icon: 'i-bx24-outline-ai-reflection',
  type: 'checkbox',
  disabled: !active.value?.reasoning,
  checked: !!active.value?.reasoning && reasoning.value,
  onUpdateChecked: (checked: boolean) => {
    reasoning.value = checked
  },
  onSelect: (e: Event) => e.preventDefault()
}]])
</script>

<template>
  <B24DropdownMenu
    :items="items"
    :content="{ side: 'top', align: 'start', alignOffset: -4 }"
    :b24ui="{ content: 'w-52' }"
    size="sm"
  >
    <B24Button
      icon="i-bx24-outline-plus-m"
      color="air-tertiary-no-accent"
      size="sm"
      aria-label="Открыть меню сообщения"
      class="data-[state=open]:bg-elevated"
    />
  </B24DropdownMenu>
</template>
