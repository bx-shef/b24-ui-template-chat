<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()

const emit = defineEmits<{ close: [boolean] }>()
</script>

<template>
  <B24Modal
    :title="title"
    :description="description"
    :b24ui="{ description: 'mt-2' }"
    :confirm="{
      warning: true,
      actions: [
        { key: 'cancel', label: 'Отмена' },
        { key: 'confirm', label: 'Удалить' }
      ]
    }"
    @confirm="emit('close', true)"
    @update:open="!$event && emit('close', false)"
  />
</template>
