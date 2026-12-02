<script setup lang="ts">

defineProps<{ collapsed?: boolean }>()
const { user, clear } = useUserSession()
const mode = useColorMode()
const items = computed(() => [[
  { label: 'Светлое оформление', icon: 'i-bx24-outline-sun', onSelect: () => { mode.preference = 'light' } },
  { label: 'Тёмное оформление', icon: 'i-bx24-outline-moon', onSelect: () => { mode.preference = 'dark' } }
], [
  { label: 'Выйти', icon: 'i-bx24-outline-log-out', onSelect: async () => { await clear(); await navigateTo('/') } }
]])
</script>
<template>
  <B24DropdownMenu :items="items">
    <B24Button :label="collapsed ? undefined : user?.name || user?.username" :avatar="{ src: user?.avatar }" color="air-tertiary-no-accent" />
  </B24DropdownMenu>
</template>
