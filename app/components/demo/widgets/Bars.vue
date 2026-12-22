<script setup lang="ts">
const props = defineProps<{
  data: { title?: string, unit?: string, items?: unknown }
}>()

const items = computed(() => listOf<{ label?: unknown, value?: unknown }>(props.data.items, 12).map(item => ({
  label: textOf(item.label),
  value: Number(item.value) || 0
})))
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template v-if="textOf(data.title)" #header>
      <h3 class="text-sm font-medium">
        {{ textOf(data.title) }}
      </h3>
    </template>
    <B24BarList :items="items" :unit="textOf(data.unit)" size="md" :b24ui="{ bar: '!bg-[linear-gradient(90deg,var(--chat-cornflower-1),var(--chat-cornflower-2))]' }" />
  </B24Card>
</template>
