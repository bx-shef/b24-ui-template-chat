<script setup lang="ts">
import type { ChatStatus, UIMessage } from 'ai'

const messages = ref<UIMessage[]>([])
const input = ref('')
const status = ref<ChatStatus>('ready')
const failNext = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let nextId = 0

function append(role: 'user' | 'assistant', text: string) {
  messages.value.push({ id: String(++nextId), role, parts: [{ type: 'text', text }] })
}

function respond() {
  const fail = failNext.value
  failNext.value = false
  status.value = 'submitted'
  timer = setTimeout(() => {
    timer = undefined
    if (fail) {
      status.value = 'error'
      return
    }
    append('assistant', 'Сообщение получено. Это локальный демонстрационный ответ.')
    status.value = 'ready'
  }, 650)
}

function send() {
  const text = input.value.trim()
  if (!text || status.value === 'submitted') return
  append('user', text)
  input.value = ''
  respond()
}

function cancel() {
  clearTimeout(timer)
  timer = undefined
  status.value = 'ready'
}

function clear() {
  cancel()
  messages.value = []
  input.value = ''
  failNext.value = false
}

onBeforeUnmount(cancel)
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">
      Демо-чат
    </h1>
    <div class="flex flex-wrap gap-2">
      <B24Button label="Очистить историю" @click="clear" />
      <label class="self-center"><input v-model="failNext" type="checkbox"> Ошибка следующего ответа</label>
    </div>
    <B24ChatMessages :messages="messages" :status="status" />
    <p v-if="status === 'submitted'" role="status">
      Подготовка ответа…
    </p>
    <div v-if="status === 'error'" class="grid justify-items-start gap-2">
      <p role="alert">Не удалось получить ответ.</p>
      <B24Button label="Повторить ответ" @click="respond" />
    </div>
    <B24ChatPrompt v-model="input" :status="status" placeholder="Сообщение" @submit="send">
      <B24Button v-if="status === 'submitted'" type="button" label="Отменить ответ" @click="cancel" />
      <B24Button v-else type="submit" label="Отправить" :disabled="!input.trim()" />
    </B24ChatPrompt>
  </B24Container>
</template>
