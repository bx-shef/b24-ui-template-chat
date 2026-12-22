<script setup lang="ts">
const props = defineProps<{ data: { title?: string, unit?: string, items?: unknown } }>()
const model = computed(() => funnelModel(props.data))
</script>

<template>
  <B24Card variant="outline-no-accent">
    <template v-if="textOf(data.title)" #header>
      <h3 class="text-sm font-medium">
        {{ textOf(data.title) }}
      </h3>
    </template>

    <div class="grid gap-1.5 text-sm">
      <template v-for="(row, index) in model.rows" :key="index">
        <p v-if="row.showConv" class="ps-2 text-xs text-(--chat-muted)">
          <template v-if="row.step === null">
            —
          </template>
          <template v-else>
            ↓ {{ row.step }}%<template v-if="row.total !== null"> · от начала {{ row.total }}%</template>
          </template>
        </p>
        <div class="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-white" :style="{ width: `${row.width}%`, background: 'linear-gradient(90deg, var(--chat-cornflower-1), var(--chat-cornflower-2))' }">
          <span class="min-w-0 truncate">{{ row.label }}</span>
          <span class="shrink-0 font-semibold tabular-nums">{{ row.value }}</span>
        </div>
      </template>

      <p v-if="model.sum" class="mt-1 font-medium">
        {{ model.sum }}
      </p>
      <div v-if="model.won.length" class="flex flex-wrap gap-x-4 gap-y-1 rounded-md bg-[#e5f6f5] px-3 py-2 text-[#136e6b] dark:bg-[#173a3b] dark:text-[#8ef0e6]">
        <span v-for="(item, index) in model.won" :key="index">{{ item.label }} <b class="tabular-nums">{{ item.value }}</b></span>
      </div>
      <div v-if="model.lost.length" class="flex flex-wrap gap-x-4 gap-y-1 rounded-md bg-[#fdecee] px-3 py-2 text-[#a3283a] dark:bg-[#43202a] dark:text-[#ffb3bf]">
        <span v-for="(item, index) in model.lost" :key="index">{{ item.label }} <b class="tabular-nums">{{ item.value }}</b></span>
      </div>
    </div>
  </B24Card>
</template>
