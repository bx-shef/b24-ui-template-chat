<script setup lang="ts">
// Свободное время ресурса: окна кнопками. Нажатие — заготовка записи в поле ввода, без отправки.
const props = defineProps<{
  data: { resource?: string, resourceId?: unknown, date?: string, timezone?: string, note?: string, items?: unknown }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const resource = computed(() => textOf(props.data.resource).slice(0, 60))
const date = computed(() => textOf(props.data.date).slice(0, 20))
const tz = computed(() => textOf(props.data.timezone).slice(0, 40))
const head = computed(() => [resource.value, dateText(date.value, 20), tz.value].filter(Boolean).join(' · '))

const slots = computed(() => listOf<{ from?: unknown, to?: unknown, timezone?: unknown }>(props.data.items, 48)
  .map((item) => {
    const from = clockOf(item.from)
    const to = clockOf(item.to)
    const own = textOf(item.timezone).slice(0, 40)
    const zone = own && own !== tz.value ? own : ''
    const time = to ? `${from}–${to}` : from
    return { from, label: time + (zone ? ` (${zone})` : ''), time, zone: zone || tz.value }
  })
  .filter(slot => slot.from))

function prompt(slot: { time: string, zone: string }): string {
  const target = resource.value || `ресурс #${intId(props.data.resourceId) || '[ресурс]'}`
  return `Запиши [клиент] на ${date.value || '[дата]'} ${slot.time} — ${target}${slot.zone ? ` (${slot.zone})` : ''}`
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <p v-if="head" class="font-medium">
        {{ head }}
      </p>
      <div v-if="slots.length" class="flex flex-wrap gap-2">
        <B24Button v-for="(slot, index) in slots" :key="index" :label="slot.label" color="air-secondary-no-accent" size="sm" :aria-label="`Записать на ${slot.label}`" @click="ask(prompt(slot))" />
      </div>
      <p v-else class="text-(--chat-muted)">
        {{ textOf(data.note).slice(0, 200) || 'Свободного времени нет' }}
      </p>
    </div>
  </B24Card>
</template>
