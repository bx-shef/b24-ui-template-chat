<script setup lang="ts">
interface EventItem extends Record<string, unknown> {
  title?: string, from?: string, to?: string, kind?: string, place?: string, allDay?: boolean, eventId?: unknown, bookingId?: unknown, taskId?: unknown, entityTypeId?: number, id?: unknown, url?: string
}

const props = defineProps<{ data: { date?: string, now?: string, start?: string, end?: string, events?: unknown } }>()

const HOUR = 40
const TONES: Record<string, string> = {
  task: '#2f86e0', call: '#1e9e9a', meeting: '#5b47e8', deal: '#e88a00', lead: '#d14b5f', email: '#7c88a8', chat: '#2a8fc8', booking: '#8c6cf0', other: '#7c88a8'
}
const tone = (item: EventItem) => TONES[Object.hasOwn(TODAY_KINDS, String(item.kind)) ? String(item.kind) : 'other']!

const all = computed(() => listOf<EventItem>(props.data.events, 30))
const allDay = computed(() => all.value.filter(item => item.allDay === true))
const timed = computed(() => all.value.filter(item => item.allDay !== true).flatMap((item) => {
  const from = minutesOf(item.from)
  if (from === null) {
    return []
  }
  let to = minutesOf(item.to)
  if (to === null || to <= from) {
    to = Math.min(from + 30, 1440)
  }
  return [{ item, from, to }]
}))

// Сетка — только вокруг событий (±1 ч).
const start = computed(() => (timed.value.length ? Math.max(0, Math.floor((Math.min(...timed.value.map(t => t.from)) - 60) / 60) * 60) : 0))
const end = computed(() => (timed.value.length ? Math.min(1440, Math.ceil((Math.max(...timed.value.map(t => t.to)) + 60) / 60) * 60) : 0))
const hours = computed(() => {
  const out: number[] = []
  for (let h = start.value; h <= end.value; h += 60) {
    out.push(h)
  }
  return out
})
const places = computed(() => layoutDay(timed.value))
const nowAt = computed(() => {
  const now = minutesOf(props.data.now)
  return now !== null && now >= start.value && now <= end.value ? now : null
})
const px = (minutes: number) => `${(minutes - start.value) / 60 * HOUR}px`

function href(item: EventItem): string {
  return eventHref(item.eventId) || bookingHref(item.bookingId) || taskHref(item.taskId) || portalHref(recordPath(item.entityTypeId, item.id) || safeUrl(item.url))
}

const kinds = computed(() => [...new Set(all.value.map(item => String(item.kind)).filter(kind => Object.hasOwn(TODAY_KINDS, kind)))])
</script>

<template>
  <B24Card variant="outline-no-accent">
    <div class="grid gap-3 text-sm">
      <p v-if="data.date" class="font-medium">
        {{ dateText(data.date) }}
      </p>

      <div v-if="allDay.length" class="flex flex-wrap gap-2">
        <template v-for="(item, index) in allDay" :key="index">
          <a v-if="href(item)" :href="href(item)" target="_top" rel="noopener" class="rounded-full px-2.5 py-0.5 text-xs text-white" :style="{ background: tone(item) }">{{ textOf(item.title).slice(0, 100) || 'Событие' }}</a>
          <span v-else class="rounded-full px-2.5 py-0.5 text-xs text-white" :style="{ background: tone(item) }">{{ textOf(item.title).slice(0, 100) || 'Событие' }}</span>
        </template>
      </div>

      <div v-if="timed.length" class="relative ms-12" :style="{ height: px(end) }">
        <div v-for="h in hours" :key="h" class="absolute inset-x-0 border-t border-(--chat-line)" :style="{ top: px(h) }">
          <span class="absolute -start-12 -top-2 w-10 text-end text-xs text-(--chat-muted) tabular-nums">{{ String(h / 60).padStart(2, '0') }}:00</span>
        </div>
        <div
          v-for="(t, index) in timed"
          :key="index"
          class="absolute overflow-hidden rounded-md border-s-4 px-2 py-0.5 text-xs"
          :style="{ top: px(t.from), height: `max(${(t.to - t.from) / 60 * HOUR - 2}px, 18px)`, left: `${places[index]!.col / places[index]!.cols * 100}%`, width: `${100 / places[index]!.cols}%`, borderColor: tone(t.item), background: `color-mix(in srgb, ${tone(t.item)} 14%, var(--chat-card))` }"
        >
          <a v-if="href(t.item)" :href="href(t.item)" target="_top" rel="noopener" class="block truncate font-medium hover:underline">{{ textOf(t.item.title).slice(0, 100) || 'Событие' }}</a>
          <span v-else class="block truncate font-medium">{{ textOf(t.item.title).slice(0, 100) || 'Событие' }}</span>
          <span class="block truncate text-(--chat-muted)">{{ [textOf(t.item.from).slice(0, 5) + (minutesOf(t.item.to) !== null ? `–${textOf(t.item.to).slice(0, 5)}` : ''), textOf(t.item.place).slice(0, 60)].filter(Boolean).join(' · ') }}</span>
        </div>
        <div v-if="nowAt !== null" class="absolute inset-x-0 border-t-2 border-(--ui-color-accent-main-alert)" :style="{ top: px(nowAt) }" />
      </div>

      <p v-if="kinds.length" class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-(--chat-muted)">
        <span v-for="kind in kinds" :key="kind" class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-sm" :style="{ background: TONES[kind] }" />{{ TODAY_KINDS[kind] }}
        </span>
      </p>
      <p v-if="!all.length" class="text-(--chat-muted)">
        Встреч нет
      </p>
    </div>
  </B24Card>
</template>
