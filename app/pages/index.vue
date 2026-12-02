<script setup lang="ts">
import AppsIcon from '@bitrix24/b24icons-vue/outline/AppsIcon'
import DesignIcon from '@bitrix24/b24icons-vue/outline/DesignIcon'
import DeveloperResourcesIcon from '@bitrix24/b24icons-vue/outline/DeveloperResourcesIcon'
import IdeaLampIcon from '@bitrix24/b24icons-vue/outline/IdeaLampIcon'
import LayersIcon from '@bitrix24/b24icons-vue/outline/LayersIcon'
import SunIcon from '@bitrix24/b24icons-vue/outline/SunIcon'
import TrendUpIcon from '@bitrix24/b24icons-vue/outline/TrendUpIcon'
const input = ref('')
const loading = ref(false)
const chatId = crypto.randomUUID()
const { canSend } = useModels()
const toast = useToast()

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
  } catch {
    toast.add({ description: 'Не удалось создать чат. Попробуйте ещё раз.', color: 'danger' })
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
    icon: LayersIcon
  },
  {
    label: 'Помоги создать composable для Vue',
    icon: DeveloperResourcesIcon
  },
  {
    label: 'Расскажи про UnJS',
    icon: AppsIcon
  },
  {
    label: 'Для чего нужен VueUse?',
    icon: IdeaLampIcon
  },
  {
    label: 'Как использовать Tailwind CSS?',
    icon: DesignIcon
  },
  {
    label: 'Какая погода в Бордо?',
    icon: SunIcon
  },
  {
    label: 'Построй диаграмму продаж',
    icon: TrendUpIcon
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

          <ChatPrompt
            v-model="input"
            v-model:files="promptFiles"
            :disabled="loading"
            :uploads="files"
            :uploading="uploading"
            class="[view-transition-name:chat-prompt]"
            @submit="onSubmit"
          />

          <div class="flex flex-wrap gap-2">
            <B24Button
              v-for="quickChat in quickChats"
              :key="quickChat.label"
              :icon="quickChat.icon"
              :label="quickChat.label"
              size="sm"
              color="air-tertiary-no-accent"
              class="rounded-full"
              @click="createChat(quickChat.label)"
            />
          </div>
        </B24Container>
      </div>
    </template>
  </B24DashboardPanel>
</template>
