<script setup lang="ts">
interface KpiItem {
  label?: string
  value?: string | number
  hint?: string
  trend?: 'up' | 'down'
  /** Мини-график: ряд чисел. */
  spark?: unknown
  /** Путь своего портала: плитка открывает список. */
  url?: string
  /** Название списка: без пути плитка кладёт «Покажи …» в поле ввода. */
  name?: string
}

const props = defineProps<{
  data: { title?: string, items?: unknown }
}>()

const items = computed(() => listOf<KpiItem>(props.data.items, 8))

const ask = inject<(prompt: string) => void>('chatAsk', () => {})

// Плитка со ссылкой открывает список портала; без ссылки, но с названием — «Покажи …» в поле ввода; нулевая — приглушена и не нажимается.
function href(item: KpiItem): string {
  return safeUrl(item.url) && !zero(item) ? portalHref(safeUrl(item.url)) : ''
}

function zero(item: KpiItem): boolean {
  return (!!safeUrl(item.url) || !!textOf(item.name)) && Number(textOf(item.value).replace(/[\s\u00a0]/g, '').replace(',', '.')) === 0
}

function showAsk(item: KpiItem): boolean {
  return !safeUrl(item.url) && !!textOf(item.name) && !zero(item)
}

// Мини-график плитки: линия по ряду чисел (до 30 значений).
function spark(item: KpiItem): string {
  const values = (Array.isArray(item.spark) ? item.spark : []).slice(0, 30).map(Number).filter(Number.isFinite)
  if (values.length < 2) {
    return ''
  }
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  return values.map((v, i) => `${Math.round(i / (values.length - 1) * 100)},${22 - Math.round((v - min) / span * 20)}`).join(' ')
}

// Плитки по кругу в цветах «Василька»: василёк, светлый василёк, бирюзовая, серо-голубая. Классы целиком — Tailwind собирает только такие.
const TONES = [
  { root: '!bg-[#e9effd] dark:!bg-[#1f2c52] !border-l-[#4f7be8]', value: '!text-[#2a4fb8] dark:!text-[#aebfff]' },
  { root: '!bg-[#e8f2fe] dark:!bg-[#1f3354] !border-l-[#6fa8f4]', value: '!text-[#1a5fae] dark:!text-[#9cc9ff]' },
  { root: '!bg-[#e5f6f5] dark:!bg-[#173a3b] !border-l-[#1e9e9a]', value: '!text-[#136e6b] dark:!text-[#8ef0e6]' },
  { root: '!bg-[#eef0f6] dark:!bg-[#2a3042] !border-l-[#7c88a8]', value: '!text-[#3e4a68] dark:!text-[#c3cce2]' }
]

function tone(index: number) {
  const item = TONES[index % TONES.length]!
  return { root: `${item.root} !border-y-0 !border-r-0 !border-l-4 shadow-none`, value: `${item.value} !text-[22px]` }
}
</script>

<template>
  <section class="@container grid gap-2">
    <h3 v-if="textOf(data.title)" class="text-sm font-medium text-(--ui-color-design-plain-na-content-secondary)">
      {{ textOf(data.title) }}
    </h3>
    <div class="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
      <component
        :is="href(item) ? 'a' : showAsk(item) ? 'button' : 'div'"
        v-for="(item, index) in items"
        :key="index"
        :href="href(item) || undefined"
        :target="href(item) ? '_top' : undefined"
        :type="showAsk(item) ? 'button' : undefined"
        :class="['block min-w-0 text-start', zero(item) ? 'opacity-60' : '', href(item) || showAsk(item) ? 'cursor-pointer hover:opacity-90' : '']"
        :aria-label="href(item) || showAsk(item) ? `${href(item) ? 'Открыть' : 'Спросить'}: ${textOf(item.name) || textOf(item.label)} (${textOf(item.value)})` : undefined"
        @click="showAsk(item) ? ask(`Покажи ${textOf(item.name).slice(0, 200)}`) : undefined"
      >
        <B24Stat
          :label="textOf(item.label)"
          :value="textOf(item.value)"
          :hint="textOf(item.hint)"
          :trend="item.trend === 'up' || item.trend === 'down' ? item.trend : undefined"
          size="md"
          :b24ui="tone(index)"
        />
        <svg v-if="spark(item)" viewBox="0 0 100 24" width="100%" height="24" preserveAspectRatio="none" class="mt-1 text-(--chat-accent-2)" role="img" aria-label="Динамика">
          <polyline :points="spark(item)" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" />
        </svg>
      </component>
    </div>
  </section>
</template>
