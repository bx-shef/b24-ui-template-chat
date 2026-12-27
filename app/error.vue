<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
useColorMode()
useHead({ htmlAttrs: { lang: 'ru' } })
</script>

<template>
  <B24App :locale="ru">
    <B24Error
      :error="{
        statusCode: error.statusCode,
        statusMessage: error.statusCode === 404 ? 'Страница не найдена' : 'Произошла ошибка',
        message: error.statusCode === 404 ? 'Проверьте адрес или вернитесь на главную.' : 'Попробуйте открыть главную страницу.'
      }"
      :clear="{ label: 'На главную', to: '/' }"
    />
  </B24App>
</template>
