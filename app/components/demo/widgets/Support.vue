<script setup lang="ts">
interface SupportItem {
  title?: string, client?: string, responsible?: string, channel?: string, waiting?: string, status?: string, sla?: string, entityTypeId?: number, id?: unknown, url?: string
}

const props = defineProps<{ data: { items?: unknown } }>()

const LABELS: Record<string, string> = { breach: 'срок нарушен', risk: 'на грани', ok: 'в срок' }
const ORDER: Record<string, number> = { breach: 0, risk: 1, ok: 2 }
const rank = (item: SupportItem) => (Object.hasOwn(ORDER, String(item.sla)) ? ORDER[String(item.sla)]! : 3)

// Нарушен срок — сверху; внутри одной группы порядок модели.
const items = computed(() => listOf<SupportItem>(props.data.items, 20)
  .map((item, n) => ({ item, n }))
  .sort((a, b) => (rank(a.item) - rank(b.item)) || a.n - b.n)
  .map(entry => entry.item))

const head = computed(() => {
  const breach = items.value.filter(item => item.sla === 'breach').length
  const risk = items.value.filter(item => item.sla === 'risk').length
  return `Обращений: ${items.value.length}${breach ? ` · нарушен срок: ${breach}` : ''}${risk ? ` · на грани: ${risk}` : ''}`
})

const TONE: Record<string, string> = {
  breach: 'bg-(--ui-color-design-tinted-alert-bg) text-(--ui-color-design-tinted-alert-content)',
  risk: 'bg-(--ui-color-design-tinted-warning-bg) text-(--ui-color-design-tinted-warning-content)',
  ok: 'bg-(--ui-color-design-tinted-success-bg) text-(--ui-color-design-tinted-success-content)'
}

function href(item: SupportItem): string {
  return portalHref(recordPath(item.entityTypeId, item.id) || safeUrl(item.url))
}

function meta(item: SupportItem): string {
  return [item.client, item.responsible, item.channel, item.waiting ? `ждёт ${textOf(item.waiting).slice(0, 30)}` : '', item.status]
    .map(part => textOf(part).slice(0, 80)).filter(Boolean).join(' · ')
}
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template #header>
      <h3 class="text-sm font-medium">
        {{ head }}
      </h3>
    </template>

    <ul class="grid gap-2 text-sm">
      <li v-for="(item, index) in items" :key="index" class="flex items-start gap-3">
        <span class="mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs" :class="TONE[String(item.sla)] || 'bg-black/5 text-(--chat-muted) dark:bg-white/10'">{{ LABELS[String(item.sla)] || '—' }}</span>
        <div class="min-w-0">
          <a v-if="href(item)" :href="href(item)" target="_top" rel="noopener" class="block truncate font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(item.title).slice(0, 160) || 'Обращение' }}</a>
          <span v-else class="block truncate font-medium">{{ textOf(item.title).slice(0, 160) || 'Обращение' }}</span>
          <p v-if="meta(item)" class="text-xs text-(--chat-muted)">
            {{ meta(item) }}
          </p>
        </div>
      </li>
    </ul>
  </B24Card>
</template>
