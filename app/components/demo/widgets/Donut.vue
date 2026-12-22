<script setup lang="ts">
const props = defineProps<{ data: { title?: string, unit?: string, items?: unknown } }>()

const COLORS = ['#4f7be8', '#1e9e9a', '#e88a00', '#d14b5f', '#7c88a8', '#2f86e0']

const model = computed(() => donutModel(props.data))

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

    <div v-if="model.rows.length" class="grid items-center gap-4 sm:grid-cols-[14rem_1fr]">
      <B24Chart
        type="donut"
        :data="model.rows"
        index="label"
        :categories="['value']"
        :colors="COLORS"
        :height="200"
        :thickness="28"
        :format="format"
        :legend="false"
        :aria-label="textOf(data.title) || 'Диаграмма'"
      />
      <ul class="grid gap-1.5 text-sm">
        <li v-for="(row, index) in model.rows" :key="index" class="flex items-center justify-between gap-3">
          <span class="flex min-w-0 items-center gap-2">
            <span class="size-2.5 shrink-0 rounded-full" :style="{ background: COLORS[index % COLORS.length] }" />
            <span class="truncate">{{ row.label }}</span>
          </span>
          <span class="shrink-0 tabular-nums">{{ amountText(row.value, data.unit) }} · {{ row.share }}%</span>
        </li>
      </ul>
    </div>
    <p v-else class="text-sm text-(--chat-muted)">
      Нет данных для диаграммы.
    </p>
  </B24Card>
</template>
