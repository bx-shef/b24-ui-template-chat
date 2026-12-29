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
        />
        <svg v-if="spark(item)" viewBox="0 0 100 24" width="100%" height="24" preserveAspectRatio="none" class="mt-1 text-(--chat-accent-2)" role="img" aria-label="Динамика">
          <polyline :points="spark(item)" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" />
        </svg>
      </component>
    </div>
  </section>
</template>
