<script setup lang="ts">
const props = defineProps<{
  title?: string
}>()

const emit = defineEmits<{ close: [string | false] }>()

const value = ref(props.title ?? '')

const trimmed = computed(() => value.value.trim())

function submit() {
  if (!trimmed.value) return
  emit('close', trimmed.value)
}
</script>

<template>
  <B24Modal
    title="Переименовать чат"
    description="Введите новое название чата."
    :b24ui="{
      description: 'mt-2',
      footer: 'flex-col sm:flex-row sm:justify-start'
    }"
    :close="false"
  >
    <template #body>
      <B24Input
        v-model="value"
        autofocus
        size="lg"
        placeholder="Название чата"
        class="w-full"
        :b24ui="{ root: 'w-full' }"
        @keydown.enter.prevent="submit"
      />
    </template>

    <template #footer>
      <B24Button label="Сохранить" color="air-primary" :disabled="!trimmed" @click="submit" />
      <B24Button
        color="air-tertiary-no-accent"
        label="Отмена"
        @click="emit('close', false)"
      />
    </template>
  </B24Modal>
</template>
