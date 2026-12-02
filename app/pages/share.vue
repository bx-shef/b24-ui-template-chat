<script setup lang="ts">
import { ref, watch } from 'vue'
import { decodeSnapshot, type Snapshot } from '../utils/sharedSnapshot'

definePageMeta({ layout: false })
useSeoMeta({ title: 'Снимок диалога · Bitrix24 UI' })
const route = useRoute()
const snapshot = ref<Snapshot | null>(null)
const ready = ref(false)
function readSnapshot() {
  snapshot.value = decodeSnapshot(route.hash)
  ready.value = true
}
onMounted(readSnapshot)
watch(() => route.hash, readSnapshot)
</script>

<template>
  <B24Container as="main" class="grid w-full max-w-3xl gap-5 py-6 sm:py-10">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span>Снимок диалога · только чтение</span>
      <B24Button to="/" label="Начать свой диалог" color="air-secondary" />
    </div>
    <h1 class="wrap-anywhere text-2xl font-bold sm:text-3xl">{{ snapshot?.title || 'Снимок диалога' }}</h1>
    <p v-if="!ready" role="status">Открываем снимок…</p>
    <p v-else-if="!snapshot" role="alert">Не удалось открыть снимок. Проверьте, что ссылка скопирована полностью.</p>
    <ol v-else class="grid gap-3">
      <li v-for="(entry, index) in snapshot.messages" :key="index" class="min-w-0">
        <B24PageCard :title="entry.role === 'user' ? 'Оператор' : 'Помощник'">
          <p class="wrap-anywhere whitespace-pre-wrap">{{ entry.text }}</p>
        </B24PageCard>
      </li>
    </ol>
  </B24Container>
</template>
