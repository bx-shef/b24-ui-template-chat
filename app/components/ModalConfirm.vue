<script setup lang="ts">
defineProps<{
  title: string
  description: string
  color?: 'danger' | 'warning' | 'primary' | 'success'
}>()

const emit = defineEmits<{ close: [boolean] }>()
</script>

<template>
  <B24Modal
    :title="title"
    :description="description"
    :b24ui="{
      footer: 'flex-row-reverse justify-start'
    }"
    :close="false"
    :dismissible="false"
  >
    <template #footer>
      <B24Button :color="color" label="Удалить" @click="emit('close', true)" />
      <B24Button
        color="air-tertiary-no-accent"
        label="Отмена"
        @click="emit('close', false)"
      />
    </template>
  </B24Modal>
</template>
