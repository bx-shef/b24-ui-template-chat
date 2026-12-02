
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
        icon="i-bx24-outline-circle-plus"
        to="/"
        class="lg:hidden"
        aria-label="Новый чат"
      />
    </template>
  </B24DashboardNavbar>
</template>
