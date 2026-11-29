<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://chat.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
</script>

<template>
  <B24App>
    <header class="brandbar">
      <a href="/" class="brandname">Стол сервиса</a>
      <a href="https://www.bitrix24.ru/features/crm/contact-center/">Контакт-центр в Битрикс24 ↗</a>
    </header>
    <NuxtPage />
    <footer class="sitefoot">
      <span>Служба доставки · Демонстрационный пример</span
      ><a href="https://chat-vue.templates.bx-shef.by/">Другой пример: Методическая →</a>
    </footer>
  </B24App>
</template>
