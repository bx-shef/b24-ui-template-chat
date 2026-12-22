<script setup lang="ts">
const props = defineProps<{
  data: { title?: string, kind?: string, unit?: string, labels?: unknown, series?: unknown }
}>()

const COLORS = ['#4f7be8', '#1e9e9a', '#e88a00', '#d14b5f', '#7c88a8', '#2f86e0']

const model = computed(() => chartModel(props.data))
const type = computed(() => (props.data.kind === 'column' ? 'bar' : props.data.kind === 'area' ? 'area' : 'line'))

function format(value: number | Date): string {
  return amountText(String(value), props.data.unit)
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template v-if="textOf(data.title)" #header>
      <h3 class="text-sm font-medium">
        {{ textOf(data.title) }}
      </h3>
    </template>

    <B24Chart
      v-if="model.rows.length"
      :type="type"
      :data="model.rows"
      index="label"
      :categories="model.categories"
      :colors="COLORS"
      :height="220"
      :format="format"
      :legend="model.categories.length > 1"
      :aria-label="textOf(data.title) || 'График'"
    />
    <p v-else class="text-sm text-(--chat-muted)">
      Нет данных для графика.
    </p>
  </B24Card>
</template>
