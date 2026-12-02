<script setup lang="ts">
import CirclePlusIcon from '@bitrix24/b24icons-vue/outline/CirclePlusIcon'
</script>

<template>
  <B24DashboardNavbar
    class="absolute top-0 inset-x-0 border-b-0 z-10 backdrop-blur-sm sm:px-4"
    :b24ui="{ left: 'min-w-0' }"
  >
    <template #left>
      <slot name="title" />
    </template>

    <template #right>
      <slot />

      <B24ColorModeButton />

      <B24Button
        color="air-tertiary-no-accent"
        :icon="CirclePlusIcon"
        to="/"
        class="lg:hidden"
        aria-label="Новый чат"
      />
    </template>
  </B24DashboardNavbar>
</template>
