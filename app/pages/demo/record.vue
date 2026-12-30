<script setup lang="ts">
const route = useRoute()
const record = computed(() => typeof route.query.path === 'string' ? route.query.path.slice(0, 160) : '')
useSeoMeta({ title: 'Учебная запись', robots: 'noindex' })
</script>

<template>
  <B24DashboardPanel id="demo-record">
    <template #header>
      <ChatNavbar />
    </template>
    <template #body>
      <B24Container class="pt-16 pb-6">
        <B24Card>
          <h1 class="text-xl font-semibold">Учебная запись</h1>
          <p class="my-4 break-all">{{ record }}</p>
          <p>Это ссылка на синтетическую запись. Данные портала не используются.</p>
          <B24Button to="/demo" color="air-primary" class="mt-4" label="К примерам чата" />
        </B24Card>
      </B24Container>
    </template>
  </B24DashboardPanel>
</template>
