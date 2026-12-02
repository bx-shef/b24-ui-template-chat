<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import { isSnapshotPath } from './utils/sharedSnapshot'
const route = useRoute()
const canonical = 'https://chat.templates.bx-shef.by/'
useHead({ link: [{ rel: 'canonical', href: canonical }] })
useSeoMeta({
  ogUrl: canonical,
  robots: () => {
    if (isSnapshotPath(route.path)) return 'noindex, nofollow, noarchive'
    return route.path.startsWith('/chat/') ? 'noindex, nofollow' : 'index, follow'
  }
})
useColorMode()
</script>

<template>
  <B24App :locale="ru">
    <NuxtPage />
  </B24App>
</template>
