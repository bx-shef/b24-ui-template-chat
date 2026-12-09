<script setup lang="ts">
defineProps<{
  url: string
  favicon: string
  label: string
}>()
</script>

<template>
  <B24Button
    :to="url"
    target="_blank"
    :avatar="{ src: favicon }"
    :label="label"
    trailing-icon="i-bx24-outline-go-to-l"
    size="xs"
    color="air-tertiary-no-accent"
    class="rounded-full align-middle"
  >
    <template #trailing>
      <B24Icon name="i-bx24-outline-go-to-l" class="size-4 shrink-0 text-dimmed" aria-hidden="true" />
    </template>
  </B24Button>
</template>
