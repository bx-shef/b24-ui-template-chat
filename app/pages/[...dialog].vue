<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  key,
  keepMessageVotes,
  readDialogs,
  updateMessageVote,
  type Dialog,
  type MessageVote
} from '../utils/dialogs'
definePageMeta({
  key: 'conversation',
  validate: (route) => route.path === '/' || /^\/chat\/[\w-]+$/.test(route.path)
})
const route = useRoute()
const chatId = computed(() => route.path.split('/')[2] ?? '')
const go = (path: string) => navigateTo(path)
const dialogs = ref<Dialog[]>([])
const storageError = ref(false)
const hydrated = ref(false)
onMounted(() => {
  dialogs.value = readDialogs()
  hydrated.value = true
})
watch(
  dialogs,
  (value) => {
    if (!hydrated.value) return
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
      storageError.value = false
    } catch {
      storageError.value = true
    }
  },
  { deep: true }
)
const dialog = computed(() => dialogs.value.find((item) => item.id === chatId.value))
const firstMessage = ref<{ id: string; text: string }>()
const panel = ref<{ clear(): void }>()
const mode = ref<'local' | 'device' | 'gateway'>('local')
const token = ref('')
const { data: modelConfig } = await useFetch('/api/model')
const menuOpen = ref(false)
const collapsed = ref(false)
const failNext = ref(false)
const search = ref('')
const action = ref<'rename' | 'delete' | null>(null)
const newTitle = ref('')
const shareOpen = ref(false)
const visibleDialogs = computed(() =>
  dialogs.value.filter((item) =>
    item.title.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())
  )
)
watch(chatId, () => {
  menuOpen.value = false
  action.value = null
  shareOpen.value = false
})
function save(id: string, list: Dialog['messages']) {
  const target = dialogs.value.find((item) => item.id === id)
  if (!target) return
  target.messages = list
  if (target.votes) target.votes = keepMessageVotes(list, target.votes)
}
function vote(id: string, choice: MessageVote | null) {
  if (dialog.value) updateMessageVote(dialog.value, id, choice)
}
async function start(text: string) {
  const id = crypto.randomUUID()
  dialogs.value.unshift({ id, title: text.trim().slice(0, 48), messages: [] })
  firstMessage.value = { id, text }
  await go('/chat/' + id)
}
async function applyAction() {
  const target = dialog.value
  if (!target) return
  if (action.value === 'delete') {
    await go('/')
    dialogs.value = dialogs.value.filter((item) => item.id !== target.id)
  } else if (newTitle.value.trim()) target.title = newTitle.value.trim()
  action.value = null
}
function rename() {
  newTitle.value = dialog.value?.title ?? ''
  action.value = 'rename'
}
</script>

<template>
  <B24DashboardGroup as="main" :persistent="false">
    <B24DashboardSidebar v-model:open="menuOpen" v-model:collapsed="collapsed" collapsible>
      <template #header="{ collapsed: compact }">
        <B24Button v-if="!compact" to="/" label="Стол сервиса" color="air-tertiary-no-accent" />
        <B24DashboardSidebarCollapse
          aria-label="Свернуть или развернуть историю"
          class="hidden lg:inline-flex"
        />
      </template>
      <template #default="{ collapsed: compact }">
        <nav v-if="!compact" class="grid gap-3" aria-label="История диалогов">
          <B24Button label="Создать диалог" color="air-primary" to="/" @click="menuOpen = false" />
          <B24Input v-model="search" placeholder="Найти диалог" aria-label="Найти диалог" />
          <B24Button
            v-for="item in visibleDialogs"
            :key="item.id"
            :to="'/chat/' + item.id"
            :label="item.title"
            :aria-current="chatId === item.id ? 'page' : undefined"
            :color="chatId === item.id ? 'air-selection' : 'air-tertiary-no-accent'"
          />
          <p v-if="search && !visibleDialogs.length">Диалог не найден.</p>
        </nav>
      </template>
      <template #footer="{ collapsed: compact }"
        ><div v-if="!compact" class="grid gap-2">
          <TemplateTools />
          <details>
            <summary>Настройки демо</summary>
            <B24Switch v-model="failNext" label="Ошибка следующего ответа" />
            <B24Button v-if="dialog" label="Очистить историю" @click="panel?.clear()" />
          </details>
          <B24Button
            color="air-tertiary-no-accent"
            to="https://www.bitrix24.ru/features/crm/contact-center/"
            label="Возможности Битрикс24"
          />
          <B24Button
            color="air-tertiary-no-accent"
            to="https://chat-vue.templates.bx-shef.by/"
            label="Следующий пример: учебный центр"
          /></div
      ></template>
    </B24DashboardSidebar>
    <B24DashboardPanel class="bg-(--ui-color-bg-content-primary)">
      <B24DashboardNavbar :as="{ title: 'span' }" :title="dialog?.title" :toggle="false">
        <template #toggle
          ><B24Button
            class="lg:hidden"
            label="История диалогов"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
        /></template>
        <template #right
          ><B24Button
            v-if="chatId"
            to="/"
            class="lg:hidden"
            size="sm"
            label="Новый"
            aria-label="Новый диалог" /><B24ColorModeButton /><B24DropdownMenu
            v-if="dialog"
            :items="[
              {
                label: 'Поделиться снимком',
                disabled: !dialog.messages.length,
                onSelect: () => (shareOpen = true)
              },
              { label: 'Переименовать', onSelect: rename },
              { label: 'Удалить', onSelect: () => (action = 'delete') }
            ]"
          >
            <B24Button
              label="Действия"
              aria-label="Действия с диалогом"
              use-dropdown
            /> </B24DropdownMenu
        ></template>
      </B24DashboardNavbar>
      <B24Container
        class="flex min-h-0 flex-1 flex-col w-full max-w-3xl py-5 gap-4"
        :class="dialog?.messages.length ? '' : 'justify-center-safe overflow-y-auto gap-4 sm:gap-6 py-8'"
      >
        <p v-if="storageError" role="alert">Историю не удалось сохранить в браузере.</p>
        <template v-if="chatId && !hydrated"><p role="status">Загрузка истории…</p></template>
        <template v-else-if="chatId && !dialog"
          ><h1>Диалог не найден.</h1>
          <B24Button to="/" label="Начать диалог"
        /></template>
        <ConversationPanel
          v-else
          :key="chatId"
          ref="panel"
          v-model:mode="mode"
          v-model:token="token"
          :dialog="dialog"
          :initial="firstMessage?.id === chatId ? firstMessage?.text : undefined"
          :gateway-model="modelConfig?.model"
          :fail-next="failNext"
          @simulated-error="failNext = false"
          @started="firstMessage = undefined"
          @start="start"
          @save="save"
          @vote="vote"
        />
      </B24Container>
    </B24DashboardPanel>
    <ChatShareDialog v-model:open="shareOpen" :dialog="dialog" />
    <B24Modal
      :open="!!action"
      :title="action === 'rename' ? 'Переименовать диалог' : 'Удалить диалог?'"
      @update:open="
        (open: boolean) => {
          if (!open) action = null
        }
      "
    >
      <template #body
        ><form class="grid gap-3" @submit.prevent="applyAction">
          <B24FormField v-if="action === 'rename'" label="Название диалога"
            ><B24Input v-model="newTitle" required
          /></B24FormField>
          <p v-else>Переписка исчезнет из истории этого браузера.</p>
          <B24Button
            :label="action === 'rename' ? 'Сохранить название' : 'Удалить переписку'"
            type="submit"
            :color="action === 'rename' ? 'air-primary' : 'air-primary-alert'"
          /></form
      ></template>
    </B24Modal>
  </B24DashboardGroup>
</template>
