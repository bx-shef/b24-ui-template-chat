<script setup lang="ts">
interface BookingItem extends Record<string, unknown> {
  resource?: unknown, resources?: unknown
  id?: unknown, from?: string, to?: string, service?: string, name?: string, confirmed?: boolean, visit?: string, note?: string, entityTypeId?: number, entityId?: number
}

const props = defineProps<{ data: { date?: string, waitlist?: unknown, more?: boolean, items?: unknown } }>()

const VISITS: Record<string, [string, string]> = { visited: ['пришёл', 'text-(--ui-color-design-tinted-success-content)'], notVisited: ['не пришёл', 'text-(--ui-color-design-tinted-alert-content)'] }

const more = computed(() => props.data.more === true || (Array.isArray(props.data.items) && props.data.items.length > 20))
const items = computed(() => listOf<BookingItem>(props.data.items, 20)
  .map((item, n) => ({ item, n, t: minutesOf(clockOf(item.from)) }))
  .sort((a, b) => ((a.t ?? 1e4) - (b.t ?? 1e4)) || a.n - b.n)
  .map(entry => entry.item))
const unconfirmed = computed(() => items.value.filter(item => item.confirmed === false).length)
const head = computed(() => [dateText(props.data.date, 40), `${more.value ? 'показано' : 'записей'}: ${items.value.length}`, unconfirmed.value ? `не подтверждено: ${unconfirmed.value}` : ''].filter(Boolean).join(' · '))
const waiting = computed(() => intId(props.data.waitlist))

function time(item: BookingItem): string {
  return [clockOf(item.from), clockOf(item.to)].filter(Boolean).join('–') || '—'
}

function title(item: BookingItem): string {
  return bookingClient(item).name || textOf(item.service).slice(0, 80) || textOf(item.name).slice(0, 80) || 'Запись'
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template #header>
      <h3 class="text-sm font-medium">
        {{ head }}
      </h3>
    </template>

    <ul class="grid gap-3 text-sm">
      <li v-for="(item, index) in items" :key="index" class="flex items-start gap-3">
        <span class="w-24 shrink-0 font-medium tabular-nums">{{ time(item) }}</span>
        <div class="min-w-0 flex-1">
          <a v-if="bookingHref(item.id)" :href="bookingHref(item.id)" target="_top" rel="noopener" class="block truncate font-medium text-(--ui-color-accent-main-link) hover:underline">{{ title(item) }}</a>
          <span v-else class="block truncate font-medium">{{ title(item) }}</span>
          <p class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-(--chat-muted)">
            <span v-if="resourceOf(item)">{{ resourceOf(item) }}</span>
            <span v-if="bookingClient(item).name && (textOf(item.service) || textOf(item.name))">{{ textOf(item.service).slice(0, 80) || textOf(item.name).slice(0, 80) }}</span>
            <span v-if="bookingClient(item).phone">{{ bookingClient(item).phone }}</span>
            <span v-if="bookingClient(item).more">+{{ bookingClient(item).more }}</span>
            <span v-if="bookingClient(item).truncated" class="text-(--ui-color-design-tinted-warning-content)">не все клиенты прочитаны</span>
            <span v-if="bookingClient(item).hidden" class="text-(--ui-color-design-tinted-warning-content)">клиент недоступен</span>
            <span v-if="bookingClient(item).error" class="text-(--ui-color-design-tinted-warning-content)">клиент не прочитан</span>
            <span v-if="item.confirmed === true" class="text-(--ui-color-design-tinted-success-content)">подтверждена</span>
            <span v-if="item.confirmed === false" class="text-(--ui-color-design-tinted-warning-content)">не подтверждена</span>
            <span v-if="Object.hasOwn(VISITS, String(item.visit))" :class="VISITS[String(item.visit)]![1]">{{ VISITS[String(item.visit)]![0] }}</span>
            <a v-if="recordPath(item.entityTypeId, item.entityId)" :href="portalHref(recordPath(item.entityTypeId, item.entityId))" target="_top" rel="noopener" class="text-(--ui-color-accent-main-link) hover:underline">карточка CRM</a>
          </p>
          <p v-if="textOf(item.note)" class="text-xs">
            {{ textOf(item.note).slice(0, 200) }}
          </p>
        </div>
      </li>
    </ul>

    <template #footer>
      <p class="text-xs text-(--chat-muted)">
        <template v-if="more">
          и ещё… — все в
        </template>
        <a :href="portalHref('/booking/')" target="_top" rel="noopener" class="text-(--ui-color-accent-main-link) hover:underline">Журнал записи</a><template v-if="waiting"> · в листе ожидания: {{ waiting }}</template>
      </p>
    </template>
  </B24Card>
</template>
