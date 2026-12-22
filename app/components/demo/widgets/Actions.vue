<script setup lang="ts">
const props = defineProps<{
  data: { items?: unknown }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const items = computed(() => listOf<{ label?: unknown, prompt?: unknown }>(props.data.items, 6)
  .map(item => ({ label: textOf(item.label), prompt: textOf(item.prompt) }))
  .filter(item => item.label)
  .map(({ label, prompt }) => ({ label, prompt: prompt || label, icon: actionIcon(label) })))
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <B24Button
      v-for="(item, index) in items"
      :key="index"
      :label="item.label"
      size="sm"
      color="air-secondary-no-accent"
      class="min-h-11 max-w-full"
      :b24ui="{ baseLine: 'min-w-0', label: 'min-w-0', labelInner: 'whitespace-normal wrap-anywhere text-start' }"
      :title="'Вставить в поле ввода: ' + item.prompt"
      @click="ask(item.prompt)"
    >
      <template v-if="item.icon" #leading>
        <B24Icon :name="item.icon" class="text-[18px] shrink-0" aria-hidden="true" />
      </template>
    </B24Button>
  </div>
</template>
