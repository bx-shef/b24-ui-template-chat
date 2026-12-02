<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{
  error: NuxtError
}>()

useSeoMeta({
  title: 'Страница не найдена',
  description: 'Проверьте адрес страницы.'
})

useHead({
  htmlAttrs: {
    lang: 'ru'
  }
})
</script>

<template>
  <B24App>
    <B24Error :error="error" />
  </B24App>
</template>
