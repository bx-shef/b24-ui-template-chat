<script setup lang="ts">
import SunIcon from '@bitrix24/b24icons-vue/outline/SunIcon'
import MoonIcon from '@bitrix24/b24icons-vue/outline/MoonIcon'
import LogOutIcon from '@bitrix24/b24icons-vue/outline/LogOutIcon'

defineProps<{ collapsed?: boolean }>()
const { user, clear } = useUserSession()
const mode = useColorMode()
const items = computed(() => [[
  { label: 'Светлое оформление', icon: SunIcon, onSelect: () => { mode.preference = 'light' } },
  { label: 'Тёмное оформление', icon: MoonIcon, onSelect: () => { mode.preference = 'dark' } }
], [
  { label: 'Выйти', icon: LogOutIcon, onSelect: async () => { await clear(); await navigateTo('/') } }
]])
</script>
<template>
  <B24DropdownMenu :items="items">
    <B24Button :label="collapsed ? undefined : user?.name || user?.username" :avatar="{ src: user?.avatar }" color="air-tertiary-no-accent" />
  </B24DropdownMenu>
</template>
