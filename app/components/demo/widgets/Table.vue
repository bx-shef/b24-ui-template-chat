<script setup lang="ts">
import type { WidgetLink } from '~/utils/demoWidgets'

const props = defineProps<{
  data: { title?: string, columns?: unknown, rows?: unknown }
}>()

const columns = computed(() => (Array.isArray(props.data.columns) ? props.data.columns : []).slice(0, 12).map((header, index) => ({
  accessorKey: `c${index}`,
  header: textOf(header)
})))

const rows = computed(() => (Array.isArray(props.data.rows) ? props.data.rows : []).slice(0, 50).map((row) => {
  const cells: unknown[] = Array.isArray(row) ? row : []
  const out: Record<string, unknown> = {}
  columns.value.forEach((_, index) => {
    out[`c${index}`] = cells[index]
  })
  return out
}))

const keys = computed(() => columns.value.map(column => column.accessorKey))

function link(cell: unknown): WidgetLink | null {
  return cell && typeof cell === 'object' ? cell as WidgetLink : null
}
</script>

<template>
  <section class="grid gap-2">
    <h3 v-if="textOf(data.title)" class="text-sm font-medium">
      {{ textOf(data.title) }}
    </h3>
    <B24Table :data="rows" :columns="columns">
      <template #empty>
        Данных нет
      </template>
      <template v-for="key in keys" :key="key" #[`${key}-cell`]="{ row }">
        <a
          v-if="link(row.original[key]) && linkHref(link(row.original[key])!)"
          :href="linkHref(link(row.original[key])!)"
          target="_top"
          rel="noopener"
          class="text-(--ui-color-accent-main-link) hover:underline"
        >{{ cellText(row.original[key]) }}</a>
        <span v-else>{{ cellText(row.original[key]) }}</span>
      </template>
    </B24Table>
  </section>
</template>
