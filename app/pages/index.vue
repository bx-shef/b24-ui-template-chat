<script setup lang="ts">
const input = ref('')
const loading = ref(false)
const chatId = crypto.randomUUID()
const { canSend, provider } = useModels()
const sendError = ref('')

const { user } = useUserSession()

const greeting = computed(() => {
  const hour = new Date().getHours()
  let timeGreeting = 'Добрый вечер'
  if (hour < 12) timeGreeting = 'Доброе утро'
  else if (hour < 18) timeGreeting = 'Добрый день'

  const name = user.value?.name?.split(' ')[0] || user.value?.username

  return name ? `${timeGreeting}, ${name}` : `${timeGreeting}`
})

const {
  files,
  promptFiles,
  uploading,
  uploadedFiles,
  clearFiles
} = useFileUploadWithStatus(chatId)

const { csrf, headerName } = useCsrf()

async function createChat(prompt: string) {
  if (loading.value) return
  sendError.value = ''
  input.value = prompt
  if (!canSend()) return
  loading.value = true

  const parts: Array<{ type: string, text?: string, mediaType?: string, url?: string }> = prompt.trim() ? [{ type: 'text', text: prompt }] : []

  if (uploadedFiles.value.length > 0) {
    parts.push(...uploadedFiles.value)
  }

  try {
    const chat = await $fetch('/api/chats', {
      method: 'POST',
      headers: { [headerName]: csrf },
      body: {
        id: chatId,
        message: {
          role: 'user',
          parts
        }
      }
    })
    refreshNuxtData('chats')
    await navigateTo(`/chat/${chat?.id}`)
    clearFiles()
  } catch (error) {
    // Текст отказа сервера (длина, вложения) полезнее общей фразы: повтор того же запроса не поможет
    const reason = (error as { data?: { message?: string } }).data?.message
    sendError.value = reason || 'Не удалось создать чат. Попробуйте ещё раз.'
  } finally {
    loading.value = false
  }
}

async function onSubmit() {
  if (uploading.value || (!input.value.trim() && !uploadedFiles.value.length)) return

  await createChat(input.value)
}

const quickChats = [
  {
    label: 'Для чего нужен Bitrix24 UI?',
    icon: 'i-bx24-file-type-nuxt'
  },
  {
    label: 'Помоги создать composable для Vue',
    icon: 'i-bx24-file-type-vue'
  },
  {
    label: 'Расскажи про UnJS',
    icon: 'i-logos-unjs'
  },
  {
    label: 'Для чего нужен VueUse?',
    icon: 'i-logos-vueuse'
  },
  {
    label: 'Как использовать Tailwind CSS?',
    icon: 'i-logos-tailwindcss-icon'
  },
  {
    label: 'Какая погода в Минске?',
    icon: 'i-bx24-outline-sun'
  },
  {
    label: 'Построй диаграмму продаж',
    icon: 'i-bx24-outline-trend-up'
  }
]
</script>

<template>
  <B24DashboardPanel
    id="home"
    class="min-h-0!"
    :b24ui="{ body: 'p-0 sm:p-0' }"
  >
    <template #header>
      <ChatNavbar />
    </template>

    <template #body>
      <div class="flex flex-1">
        <B24Container class="flex-1 flex flex-col justify-center gap-4 sm:gap-6 py-8">
          <h1 class="text-3xl sm:text-4xl text-highlighted font-bold">
            {{ greeting }}
          </h1>
          <B24Button to="/demo" label="Сценарии и виджеты чата" class="self-start" />

          <p v-if="!provider?.configured" role="status" class="text-sm text-highlighted">
            Модель не подключена. Отправка станет доступна после настройки сервера.
          </p>

          <ChatPrompt
            v-model="input"
            v-model:files="promptFiles"
            :disabled="loading"
            :uploads="files"
            :uploading="uploading"
            class="[view-transition-name:chat-prompt]"
            @submit="onSubmit"
          />

          <div v-if="sendError" role="alert" class="flex flex-wrap items-center gap-2 text-sm text-highlighted">
            <span class="break-words">{{ sendError }}</span>
            <B24Button label="Повторить" :disabled="loading || uploading || (!input.trim() && !uploadedFiles.length)" @click="onSubmit" />
          </div>

          <div class="chat-suggestions flex flex-wrap gap-2">
            <B24Button
              v-for="quickChat in quickChats"
              :key="quickChat.label"
              :icon="quickChat.icon"
              :label="quickChat.label"
              size="sm"
              color="air-secondary-no-accent"
              rounded
              class="max-w-full"
              :b24ui="{
                base: 'h-auto',
                baseLine: 'min-h-(--ui-btn-height) h-auto py-1',
                label: 'min-w-0 h-auto',
                labelInner: 'whitespace-normal leading-tight text-start'
              }"
              @click="createChat(quickChat.label)"
            />
          </div>
        </B24Container>
      </div>
    </template>
  </B24DashboardPanel>
</template>
