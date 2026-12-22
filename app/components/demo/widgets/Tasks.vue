<script setup lang="ts">
interface TaskItem {
  id?: number
  title?: string
  deadline?: string
  overdue?: boolean
  responsible?: string
  status?: string
  urgent?: boolean
}

const props = defineProps<{
  data: { title?: string, items?: unknown }
}>()

const items = computed(() => listOf<TaskItem>(props.data.items, 12))

function taskUrl(item: TaskItem) {
  const id = Number(item.id)
  return Number.isInteger(id) && id > 0 ? portalHref(`/company/personal/user/0/tasks/task/view/${id}/`) : ''
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template v-if="textOf(data.title)" #header>
      <h3 class="text-sm font-medium">
        {{ textOf(data.title) }}
      </h3>
    </template>

    <ul class="grid gap-2">
      <li v-for="(item, index) in items" :key="index" class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <a v-if="taskUrl(item)" :href="taskUrl(item)" target="_top" rel="noopener" class="block truncate text-sm font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(item.title) }}</a>
          <span v-else class="block truncate text-sm font-medium">{{ textOf(item.title) }}</span>
          <p v-if="item.responsible || item.status" class="truncate text-xs text-(--ui-color-design-plain-na-content-secondary)">
            {{ [textOf(item.responsible), textOf(item.status)].filter(Boolean).join(' · ') }}
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <B24Badge v-if="item.urgent" label="Срочно" color="air-primary-warning" size="xs" />
          <B24Badge
            v-if="textOf(item.deadline)"
            :label="textOf(item.deadline)"
            :color="item.overdue ? 'air-primary-alert' : 'air-secondary-accent'"
            size="xs"
          />
        </div>
      </li>
    </ul>
  </B24Card>
</template>
