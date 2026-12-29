<script setup lang="ts">
const props = defineProps<{
  data: { amount?: unknown, from?: unknown, to?: unknown, result?: unknown, rate?: string, date?: string, source?: string, words?: string, history?: unknown }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const from = computed(() => currencyOf(props.data.from))
const to = computed(() => currencyOf(props.data.to))
const sum = computed(() => moneyText(props.data.amount))
const result = computed(() => moneyText(props.data.result))
const valid = computed(() => !!(from.value && to.value && sum.value && result.value))
const day = computed(() => (/^\d{4}-\d{2}-\d{2}$/.test(textOf(props.data.date)) ? dateText(props.data.date, 20) : textOf(props.data.date).slice(0, 20)))
const source = computed(() => textOf(props.data.source).slice(0, 30))
const meta = computed(() => [textOf(props.data.rate).slice(0, 120), [source.value, day.value ? `на ${day.value}` : ''].filter(Boolean).join(' ')].filter(Boolean).join(' · '))
const words = computed(() => textOf(props.data.words).slice(0, 400))
const plain = computed(() => plainMoney(props.data.result))
const line = computed(() => `${sum.value} ${from.value} = ${result.value} ${to.value}${day.value ? ` ${source.value} на ${day.value}` : ''}${words.value ? ` (${words.value})` : ''}`)

const spark = computed(() => (Array.isArray(props.data.history) ? props.data.history : []).slice(0, 40)
  .map(v => (typeof v === 'number' ? v : Number(textOf(v).replace(',', '.')))).filter(v => Number.isFinite(v)))
const points = computed(() => {
  const values = spark.value
  if (values.length < 2) {
    return ''
  }
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  return values.map((v, i) => `${Math.round(i / (values.length - 1) * 100)},${26 - Math.round((v - min) / span * 24)}`).join(' ')
})
</script>

<template>
  <B24Card v-if="valid" variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <p class="text-xl font-semibold tabular-nums">
        {{ sum }} {{ from }} <span class="text-(--chat-muted)">=</span> <span class="chat-accent">{{ result }} {{ to }}</span>
      </p>
      <p v-if="meta" class="text-(--chat-muted)">
        {{ meta }}
      </p>
      <p v-if="words">
        {{ words }}
      </p>
      <svg v-if="points" viewBox="0 0 100 28" width="100%" height="28" preserveAspectRatio="none" role="img" aria-label="Курс за период">
        <polyline :points="points" fill="none" stroke="var(--chat-accent-2)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="flex flex-wrap gap-2">
        <DemoCopyButton v-if="plain" :text="plain" label="Копировать" title="Итог числом — для Excel и счёта" />
        <B24Button label="Вставить в сообщение" color="air-secondary-no-accent" size="sm" title="Вставит строку в поле — можно изменить" @click="ask(line)" />
        <B24Button label="Вставить вопрос о курсе на другую дату" color="air-secondary-no-accent" size="sm" @click="ask(`Сколько ${sum} ${from} в ${to} по курсу на другую дату: укажите дату`)" />
      </div>
    </div>
  </B24Card>
</template>
