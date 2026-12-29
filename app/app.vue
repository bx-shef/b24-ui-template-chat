<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'

const route = useRoute()
const colorMode = useColorMode()
const color = computed(() => colorMode.value === 'dark' ? '#171717' : '#ffffff')
await useFetch<ChatProviderStatus>('/api/model', { key: 'chat-provider' })

useHead({
  meta: [{ key: 'theme-color', name: 'theme-color', content: color }],
  link: [
    { rel: 'canonical', href: 'https://chat.templates.bx-shef.by/' },
    { rel: 'icon', href: '/favicon.ico' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    { rel: 'manifest', href: '/manifest.webmanifest' }
  ],
  htmlAttrs: { lang: 'ru' }
})
useSeoMeta({ robots: () => route.path === '/' ? 'index, follow' : 'noindex, nofollow, noarchive' })
</script>

<template>
  <B24App :locale="ru" :toaster="{ position: 'top-right' }" :tooltip="{ delayDuration: 200 }">
    <NuxtLoadingIndicator color="var(--ui-color-accent-main-primary)" />
    <NuxtLayout><NuxtPage /></NuxtLayout>
  </B24App>
</template>
