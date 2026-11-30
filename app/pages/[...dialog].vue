<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { key, readDialogs, type Dialog } from '../utils/dialogs'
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
const scenarios = [
  {
    title: 'Задержка посылки',
    reply:
      'Сверьте последнее сканирование с обещанным сроком. Назначьте ответственного за уточнение у перевозчика.'
  },
  {
    title: 'Перенос доставки',
    reply: 'Запросите номер заказа и удобный интервал. После согласования передайте интервал курьеру.'
  },
  {
    title: 'Повреждение заказа',
    reply:
      'Зафиксируйте состояние упаковки и состав заказа. Передайте обращение специалисту по возвратам.'
  }
]
const dialog = computed(() => dialogs.value.find((item) => item.id === chatId.value))
const messages = computed(() => dialog.value?.messages ?? [])
const input = ref('')
const status = ref<'ready' | 'submitted' | 'error'>('ready')
const navigating = ref(false)
const menuOpen = ref(false)
const collapsed = ref(false)
const failNext = ref(false)
const search = ref('')
const action = ref<'rename' | 'delete' | null>(null)
const newTitle = ref('')
const visibleDialogs = computed(() =>
  dialogs.value.filter((item) =>
    item.title.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())
  )
)
const history = ref<HTMLElement>()
let timer: ReturnType<typeof setTimeout> | undefined

function cancel() {
  clearTimeout(timer)
  status.value = 'ready'
}
watch(chatId, () => {
  cancel()
  input.value = ''
  menuOpen.value = false
  action.value = null
})
watch(
  () => messages.value.length,
  () => {
    if (history.value) history.value.scrollTop = history.value.scrollHeight
  },
  { flush: 'post' }
)
onBeforeUnmount(cancel)

function respond() {
  const target = dialog.value
  if (!target || status.value === 'submitted') return
  const question =
    target.messages
      .filter((item) => item.role === 'user')
      .at(-1)
      ?.parts[0]?.text.toLowerCase() ?? ''
  const answer =
    scenarios.find((item) => question.includes(item.title.toLowerCase()))?.reply ??
    'Выберите сценарий: задержка посылки, перенос доставки, повреждение заказа.'
  const fail = failNext.value
  failNext.value = false
  status.value = 'submitted'
  timer = setTimeout(() => {
    if (fail) {
      status.value = 'error'
      return
    }
    target.messages.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      parts: [{ type: 'text', text: answer }]
    })
    status.value = 'ready'
  }, 650)
}
async function send(question = input.value) {
  const text = question.trim()
  if (!text || navigating.value || status.value === 'submitted') return
  navigating.value = true
  try {
    if (!chatId.value) {
      const id = crypto.randomUUID()
      dialogs.value.unshift({ id, title: text.slice(0, 48), messages: [] })
      await go('/chat/' + id)
    }
    if (!dialog.value) return
    dialog.value.messages.push({
      id: crypto.randomUUID(),
      role: 'user',
      parts: [{ type: 'text', text }]
    })
    input.value = ''
    respond()
  } finally {
    navigating.value = false
  }
}
function clear() {
  cancel()
  if (dialog.value) dialog.value.messages = []
  input.value = ''
}
async function applyAction() {
  const target = dialog.value
  if (!target) return
  if (action.value === 'delete') {
    cancel()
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
        <B24DashboardSidebarCollapse class="hidden lg:inline-flex" />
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
          <details>
            <summary>Настройки демо</summary>
            <B24Switch v-model="failNext" label="Ошибка следующего ответа" />
            <B24Button v-if="dialog" label="Очистить историю" @click="clear" />
          </details>
          <B24Button
            color="air-tertiary-no-accent"
            to="https://www.bitrix24.ru/features/crm/contact-center/"
            label="Возможности Битрикс24"
          />
          <B24Button
            color="air-tertiary-no-accent"
            to="https://chat-vue.templates.bx-shef.by/"
            label="Следующий пример"
          /></div
      ></template>
    </B24DashboardSidebar>
    <B24DashboardPanel class="bg-(--ui-color-bg-content-primary)">
      <B24DashboardNavbar
        :as="{ title: 'span' }"
        :title="dialog?.title"
        :toggle="false"
      >
        <template #toggle
          ><B24Button
            class="lg:hidden"
            label="История диалогов"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
        /></template>
        <template #right><B24ColorModeButton /><B24DropdownMenu v-if="dialog"
            :items="[
              { label: 'Переименовать', onSelect: rename },
              { label: 'Удалить', onSelect: () => (action = 'delete') }
            ]"
          >
            <B24Button label="Действия с диалогом" use-dropdown /> </B24DropdownMenu
        ></template>
      </B24DashboardNavbar>
      <B24Container
        class="flex min-h-0 flex-1 flex-col w-full max-w-3xl py-5 gap-4"
        :class="messages.length ? '' : 'justify-center'"
      >
        <p v-if="storageError" role="alert">Историю не удалось сохранить в браузере.</p>
        <template v-if="chatId && !hydrated"><p role="status">Загрузка истории…</p></template>
        <template v-else-if="chatId && !dialog"
          ><h1>Диалог не найден.</h1>
          <B24Button to="/" label="Начать диалог"
        /></template>
        <template v-else>
          <h1 :class="messages.length ? 'sr-only' : 'text-3xl sm:text-4xl font-bold'">
            {{ messages.length ? dialog?.title : 'Помощник оператора доставки' }}
          </h1>
          <div v-if="messages.length" ref="history" class="flex-1 min-h-0 overflow-y-auto">
            <B24ChatMessages :messages="messages" :status="status"
              ><template #actions="{ message }">
                <B24Button
                  v-if="message.role === 'user'"
                  label="Вставить в поле ввода"
                  @click="input = messages.find((item) => item.id === message.id)?.parts[0]?.text ?? ''"
                /> </template
            ></B24ChatMessages>
          </div>
          <p v-if="status === 'submitted'" role="status">Подготовка ответа…</p>
          <p v-if="status === 'error'" role="alert">Не удалось получить ответ.</p>
          <B24ChatPrompt v-model="input" :status="status" placeholder="Сообщение" @submit="send()">
            <B24ChatPromptSubmit
              :status="status"
              color="air-primary"
              :disabled="navigating || (status === 'ready' && !input.trim())"
              :aria-label="
                status === 'submitted'
                  ? 'Отменить ответ'
                  : status === 'error'
                    ? 'Повторить ответ'
                    : 'Отправить'
              "
              @stop="cancel"
              @reload="respond"
            />
          </B24ChatPrompt>
          <div v-if="!messages.length" class="flex flex-wrap gap-2">
            <B24Button
              v-for="item in scenarios"
              :key="item.title"
              :label="item.title"
              size="sm"
              rounded
              color="air-secondary"
              @click="send(item.title)"
            />
          </div>
        </template>
      </B24Container>
    </B24DashboardPanel>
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
