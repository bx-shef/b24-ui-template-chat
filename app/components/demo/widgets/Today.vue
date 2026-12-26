<script setup lang="ts">
interface TodayItem {
  kind?: string, title?: string, time?: string, urgent?: boolean, note?: string, taskId?: unknown, entityTypeId?: number, id?: unknown, url?: string
}

const props = defineProps<{ data: { items?: unknown } }>()

const items = computed(() => listOf<TodayItem>(props.data.items, 15).filter(item => item && typeof item === 'object'))
const hot = computed(() => items.value.filter(item => item.urgent === true))
const rest = computed(() => items.value.filter(item => item.urgent !== true))
const groups = computed(() => [
  { head: hot.value.length ? `Горит: ${hot.value.length}` : '', hot: true, list: hot.value },
  { head: hot.value.length && rest.value.length ? 'Остальное' : '', hot: false, list: rest.value }
])

function href(item: TodayItem): string {
  if (intId(item.taskId)) {
    return taskHref(item.taskId)
  }
  return portalHref(recordPath(item.entityTypeId, item.id) || safeUrl(item.url))
}

function kind(item: TodayItem): string {
  return [Object.hasOwn(TODAY_KINDS, String(item.kind)) ? TODAY_KINDS[String(item.kind)] : '', textOf(item.time).slice(0, 20)].filter(Boolean).join(' · ')
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <template v-for="(group, gi) in groups" :key="gi">
        <p v-if="group.head" class="text-xs font-semibold uppercase" :class="group.hot ? 'text-(--ui-color-accent-main-alert)' : 'text-(--chat-muted)'">
          {{ group.head }}
        </p>
        <div v-for="(item, index) in group.list" :key="index" class="min-w-0">
          <a v-if="href(item)" :href="href(item)" target="_top" rel="noopener" class="block truncate font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(item.title).slice(0, 160) }}</a>
          <span v-else class="block truncate font-medium">{{ textOf(item.title).slice(0, 160) }}</span>
          <p v-if="kind(item)" class="text-xs text-(--chat-muted)">
            {{ kind(item) }}
          </p>
          <p v-if="textOf(item.note)" class="text-xs text-(--chat-muted)">
            {{ textOf(item.note).slice(0, 200) }}
          </p>
        </div>
      </template>
    </div>
  </B24Card>
</template>
