<script setup lang="ts">
const props = defineProps<{
  data: {
    id?: unknown, title?: string, status?: string, deadline?: string, overdue?: boolean, responsible?: string, creator?: string,
    description?: string, checklist?: unknown, entityTypeId?: number, entityId?: number, entityTitle?: string
  }
}>()

const href = computed(() => taskHref(props.data.id))
const bound = computed(() => portalHref(recordPath(props.data.entityTypeId, props.data.entityId)))
const checklist = computed(() => listOf<{ label?: unknown, done?: unknown }>(props.data.checklist, 30))
const done = computed(() => checklist.value.filter(item => item.done === true).length)
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template #header>
      <div class="flex items-start justify-between gap-2">
        <a v-if="href" :href="href" target="_top" rel="noopener" class="min-w-0 truncate font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(data.title).slice(0, 160) }}</a>
        <span v-else class="min-w-0 truncate font-medium">{{ textOf(data.title).slice(0, 160) }}</span>
        <B24Badge v-if="textOf(data.status)" :label="textOf(data.status).slice(0, 40)" size="sm" />
      </div>
    </template>

    <div class="grid gap-2 text-sm">
      <p class="flex flex-wrap gap-x-3 text-(--chat-muted)">
        <span v-if="textOf(data.deadline)" :class="data.overdue === true ? 'text-(--ui-color-accent-main-alert)' : ''">{{ data.overdue === true ? 'просрочена · ' : 'до ' }}{{ textOf(data.deadline).slice(0, 40) }}</span>
        <span v-if="textOf(data.responsible)">Исполнитель: {{ textOf(data.responsible).slice(0, 80) }}</span>
        <span v-if="textOf(data.creator)">Постановщик: {{ textOf(data.creator).slice(0, 80) }}</span>
        <a v-if="bound" :href="bound" target="_top" rel="noopener" class="text-(--ui-color-accent-main-link) hover:underline">{{ textOf(data.entityTitle).slice(0, 120) || 'карточка CRM' }}</a>
      </p>
      <p v-if="textOf(data.description)" class="whitespace-pre-wrap">
        {{ textOf(data.description).slice(0, 800) }}
      </p>
      <div v-if="checklist.length">
        <p class="mb-1 font-medium">
          Чек-лист {{ done }} из {{ checklist.length }}
        </p>
        <ul class="grid gap-1">
          <li v-for="(item, index) in checklist" :key="index" class="flex items-start gap-2">
            <span class="shrink-0" :class="item.done === true ? 'text-(--ui-color-design-tinted-success-content)' : 'text-(--chat-muted)'">{{ item.done === true ? '☑' : '☐' }}</span>
            <span :class="item.done === true ? 'text-(--chat-muted) line-through' : ''">{{ textOf(item.label).slice(0, 160) }}</span>
          </li>
        </ul>
      </div>
    </div>
  </B24Card>
</template>
