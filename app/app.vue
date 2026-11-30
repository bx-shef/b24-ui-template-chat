<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://chat.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
</script>

<template>
  <B24App>
    <NuxtPage />
  </B24App>
</template>
