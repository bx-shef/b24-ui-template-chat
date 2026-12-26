<script setup lang="ts">
const props = defineProps<{
  data: {
    entityTypeId?: number
    id?: number
    url?: string
    title?: string
    subtitle?: string
    stage?: string
    fields?: unknown
  }
}>()

const href = computed(() => portalHref(safeUrl(props.data.url) || recordPath(props.data.entityTypeId, props.data.id)))
const fields = computed(() => listOf<{ label?: unknown, value?: unknown }>(props.data.fields, 12)
  .map(field => ({ label: textOf(field.label), value: textOf(field.value) })))
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template #header>
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <a v-if="href && textOf(data.title)" :href="href" target="_top" rel="noopener" class="block truncate font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(data.title) }}</a>
          <span v-else class="block truncate font-medium">{{ textOf(data.title) }}</span>
          <p v-if="data.subtitle" class="truncate text-sm text-(--ui-color-design-plain-na-content-secondary)">
            {{ textOf(data.subtitle) }}
          </p>
        </div>
        <B24Badge v-if="textOf(data.stage)" :label="textOf(data.stage)" size="sm" />
      </div>
    </template>

    <dl v-if="fields.length" class="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1.5 text-sm">
      <template v-for="(field, index) in fields" :key="index">
        <dt class="text-(--ui-color-design-plain-na-content-secondary)">
          {{ field.label }}
        </dt>
        <dd class="min-w-0 break-words">
          {{ field.value }}
        </dd>
      </template>
    </dl>
  </B24Card>
</template>
