<script setup lang="ts">
const { model, models, provider, token, accessOpen } = useModels()
const modelItems = computed(() => models.value.map(item => {
  const prefix = item.value.split('/')[0]
  const icon = prefix === 'anthropic' ? 'i-simple-icons:anthropic'
    : prefix === 'google' ? 'i-bx24-common-service-google'
    : prefix === 'openai' ? 'i-simple-icons:openai' : undefined
  return { ...item, icon }
}))
</script>

<template>
  <B24SelectMenu
    v-if="models.length"
    v-model="model"
    :items="modelItems"
    size="sm"
    :icon="modelItems.find(item => item.value === model)?.icon"
    :b24ui="{ item: 'rounded-md data-highlighted:bg-elevated', viewport: 'p-1' }"
    value-key="value"
    :aria-label="[modelItems.find(item => item.value === model)?.label, 'Модель'].filter(Boolean).join(' — ')"
  />
  <B24Modal v-model:open="accessOpen" :b24ui="{ body: 'pb-6' }" title="Подключение к модели">
    <B24Button
      :label="models.length ? undefined : 'Подключение'"
      icon="i-bx24-outline-settings"
      aria-label="Настройки подключения к модели"
      color="air-tertiary-no-accent"
      size="sm"
    />
    <template #body>
      <div v-if="!provider?.configured" class="space-y-2">
        <p>Администратору нужно подключить ИИ-провайдера на сервере.</p>
        <B24Button
          label="Инструкция по подключению"
          to="https://github.com/bx-shef/b24-ui/blob/main/deploy/templates/README.md#deepseek-на-демо-порядок-настройки"
          color="air-tertiary"
        />
      </div>
      <B24FormField v-else-if="provider.requiresToken" label="Код доступа">
        <B24Input v-model="token" type="password" autocomplete="off" @keydown.enter="accessOpen = false" />
      </B24FormField>
      <p v-else>Модель подключена на сервере.</p>
    </template>
    <template #footer>
      <B24Button label="Готово" color="air-primary" @click="accessOpen = false" />
    </template>
  </B24Modal>
</template>
