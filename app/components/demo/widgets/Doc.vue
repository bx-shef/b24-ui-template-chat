<script setup lang="ts">
interface DocItem { title?: string, url?: string, summary?: string, section?: string, updated?: string, tags?: unknown }

const props = defineProps<{ data: { items?: unknown } }>()

const items = computed(() => listOf<DocItem>(props.data.items, 8))

function tags(item: DocItem): string[] {
  return (Array.isArray(item.tags) ? item.tags : []).slice(0, 6).map(tag => textOf(tag).slice(0, 30)).filter(Boolean)
}

function meta(item: DocItem): string {
  return [textOf(item.section).slice(0, 60), item.updated ? `обновлено ${textOf(item.updated).slice(0, 30)}` : ''].filter(Boolean).join(' · ')
}
</script>

<template>
  <div class="grid gap-2">
    <B24Card v-for="(item, index) in items" :key="index" variant="outline-no-accent">
      <div class="grid gap-1 text-sm">
        <a v-if="safeUrl(item.url)" :href="portalHref(safeUrl(item.url))" target="_top" rel="noopener" class="font-medium text-(--ui-color-accent-main-link) hover:underline">{{ textOf(item.title).slice(0, 120) || 'Документ' }}</a>
        <span v-else class="font-medium">{{ textOf(item.title).slice(0, 120) || 'Документ' }}</span>
        <p v-if="meta(item)" class="text-xs text-(--chat-muted)">
          {{ meta(item) }}
        </p>
        <p v-if="textOf(item.summary)">
          {{ textOf(item.summary).slice(0, 300) }}
        </p>
        <div v-if="tags(item).length" class="flex flex-wrap gap-1.5">
          <B24Badge v-for="tag in tags(item)" :key="tag" :label="tag" size="xs" />
        </div>
      </div>
    </B24Card>
  </div>
</template>
