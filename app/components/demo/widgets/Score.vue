<script setup lang="ts">
const props = defineProps<{
  data: { title?: string, value?: unknown, max?: unknown, label?: string, summary?: string, criteria?: unknown }
}>()

const value = computed(() => amount(props.data.value))
const max = computed(() => amount(props.data.max) || 100)
const share = computed(() => (value.value === null ? 0 : Math.min(value.value / max.value, 1)))
const zone = computed(() => scoreZone(share.value))
const criteria = computed(() => listOf<{ label?: unknown, passed?: unknown, note?: unknown }>(props.data.criteria, 20))

const TONE = {
  bad: { text: 'text-(--ui-color-design-tinted-alert-content)', fill: 'bg-(--ui-color-accent-main-alert)' },
  mid: { text: 'text-(--ui-color-design-tinted-warning-content)', fill: 'bg-(--ui-color-accent-main-warning)' },
  good: { text: 'text-(--ui-color-design-tinted-success-content)', fill: 'bg-(--ui-color-accent-main-success)' }
} as const
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template v-if="textOf(data.title)" #header>
      <h3 class="text-sm font-medium">
        {{ textOf(data.title) }}
      </h3>
    </template>

    <div class="grid gap-3 text-sm">
      <div v-if="value !== null" class="flex items-center gap-4">
        <div class="text-3xl font-semibold tabular-nums" :class="TONE[zone].text">
          {{ textOf(data.value).slice(0, 10) }}{{ max === 100 ? '%' : ` / ${max}` }}
        </div>
        <div class="min-w-0 flex-1">
          <p v-if="textOf(data.label)" class="mb-1 font-medium">
            {{ textOf(data.label).slice(0, 80) }}
          </p>
          <div class="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
            <div class="h-full rounded-full" :class="TONE[zone].fill" :style="{ width: `${Math.round(share * 100)}%` }" />
          </div>
        </div>
      </div>
      <p v-if="textOf(data.summary)">
        {{ textOf(data.summary).slice(0, 400) }}
      </p>
      <ul v-if="criteria.length" class="grid gap-1.5">
        <li v-for="(item, index) in criteria" :key="index" class="flex items-start gap-2">
          <span class="mt-0.5 shrink-0 font-semibold" :class="item.passed === true ? 'text-(--ui-color-design-tinted-success-content)' : 'text-(--ui-color-design-tinted-alert-content)'" :aria-label="item.passed === true ? 'выполнено' : 'не выполнено'">{{ item.passed === true ? '✓' : '✗' }}</span>
          <div class="min-w-0">
            <span>{{ textOf(item.label).slice(0, 120) }}</span>
            <p v-if="textOf(item.note)" class="text-xs text-(--chat-muted)">
              {{ textOf(item.note).slice(0, 200) }}
            </p>
          </div>
        </li>
      </ul>
    </div>
  </B24Card>
</template>
