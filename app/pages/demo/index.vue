<script setup lang="ts">
import { useChat } from '@ai-sdk/vue'
import { useIntervalFn, useLocalStorage } from '@vueuse/core'
import { DefaultChatTransport, isReasoningUIPart, isTextUIPart } from 'ai'
import type { UIMessage } from 'ai'
import { demoCatalog, isDemoScenario } from '#shared/demo/catalog'
import type { DemoScenario } from '#shared/demo/catalog'

type Decision = 'answer' | 'skip' | 'expire' | 'approve' | 'decline'
type NotePart = { type: 'data-demo-note', data: { text: string } }
type StepPart = { type: 'data-demo-step', data: { title: string, status: string } }
type DemoPart = { type: 'data-demo-widget', data: { kind: string, value: unknown } }
const scenarios = Object.entries(demoCatalog).map(([id, label]) => ({ id, label }))
const selected = ref<DemoScenario>('kpi')
const active = ref<DemoScenario>('kpi')
const input = ref('')
const outcome = ref<'idle' | 'stopped' | 'complete'>('idle')
const decision = ref<Decision>()
const period = ref('Ноябрь')
const dimensions = ref<string[]>([])
const custom = ref('')
const remaining = ref(0)
const confirmed = ref(false)
interface DemoThread {
  id: string
  title: string
  scenario: DemoScenario
  messages: UIMessage[]
  pinned: boolean
  confirmed: boolean
  decision?: Decision
}
const threads = useLocalStorage<DemoThread[]>('b24-cowork-demo-threads', [], { initOnMounted: true })
const threadId = ref('')
const filter = ref('')
const matchingThreads = computed(() => threads.value
  .filter(thread => thread.title.toLocaleLowerCase('ru').includes(filter.value.trim().toLocaleLowerCase('ru')))
  .sort((a, b) => Number(b.pinned) - Number(a.pinned)))
const files = ref(false)
const voice = ref(false)
const talk = ref(false)
const voiceStatus = ref('')
const { csrf, headerName } = useCsrf()

const { messages, status, error, sendMessage, stop, clearError } = useChat({
  transport: new DefaultChatTransport({
    api: '/api/demo/stream',
    headers: () => ({ [headerName]: csrf }),
    prepareSendMessagesRequest({ body }) {
      return { body: body ?? {} }
    }
  }),
  onFinish: ({ message, isAbort, isError }) => {
    if (!isAbort && !isError) {
      outcome.value = 'complete'
      if (active.value === 'question' && !decision.value) remaining.value = 45
      if (decision.value === 'approve') confirmed.value = true
      if (active.value === 'voice' && talk.value) {
        talk.value = false
        const reply = message.parts.filter(isTextUIPart).map(part => part.text).join(' ')
        if ('speechSynthesis' in window && reply) {
          const utterance = new SpeechSynthesisUtterance(reply)
          utterance.lang = 'ru-RU'
          utterance.onend = () => { voiceStatus.value = 'Разговор завершён' }
          utterance.onerror = () => { voiceStatus.value = 'Озвучивание недоступно. Ответ доступен в сообщении.' }
          voiceStatus.value = 'Озвучиваю ответ'
          window.speechSynthesis.speak(utterance)
        } else {
          voiceStatus.value = 'Ответ доступен в сообщении'
        }
      }
    }
  }
})
const busy = computed(() => status.value === 'streaming' || status.value === 'submitted')
const ready = computed(() => outcome.value === 'complete' && !busy.value)
const notePart = (part: UIMessage['parts'][number]) => part.type === 'data-demo-note' ? part as NotePart : undefined
const stepPart = (part: UIMessage['parts'][number]) => part.type === 'data-demo-step' ? part as StepPart : undefined
const widgetPart = (part: UIMessage['parts'][number]) => part.type === 'data-demo-widget' ? part as DemoPart : undefined

function choose(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (isDemoScenario(value)) selected.value = value
}

async function run(option?: Decision, empty = false) {
  if (busy.value) return
  if (!option) {
    active.value = selected.value
    decision.value = undefined
    remaining.value = 0
  } else {
    decision.value = option
    remaining.value = 0
  }
  clearError()
  outcome.value = 'idle'
  const answer = [period.value, ...dimensions.value, custom.value.trim()].filter(Boolean).join(' · ')
  const labels: Record<Decision, string> = {
    answer, skip: 'Пропустить уточнение', expire: 'Время ответа истекло',
    approve: 'Подтвердить учебные действия', decline: 'Отменить учебные действия'
  }
  const text = option ? labels[option] : input.value.trim() || (empty ? 'Показать пустой результат' : demoCatalog[active.value])
  input.value = ''
  if (!threadId.value) threadId.value = crypto.randomUUID()
  await sendMessage({ text }, {
    body: {
      scenario: active.value,
      decision: option,
      empty,
      ...(option === 'answer' ? { period: period.value, dimensions: dimensions.value, note: custom.value.trim() } : {})
    }
  })
  saveHistory()
}
function cancel() {
  outcome.value = 'stopped'
  talk.value = false
  voiceStatus.value = ''
  window.speechSynthesis?.cancel()
  void stop()
}
function saveHistory() {
  if (!messages.value.length || !threadId.value) return
  const existing = threads.value.find(thread => thread.id === threadId.value)
  const first = messages.value[0]?.parts.find(isTextUIPart)
  const next: DemoThread = {
    id: threadId.value,
    title: first?.text.slice(0, 80) || demoCatalog[active.value],
    scenario: active.value,
    messages: JSON.parse(JSON.stringify(messages.value.slice(-30))),
    pinned: existing?.pinned ?? false,
    confirmed: confirmed.value,
    decision: decision.value
  }
  threads.value = [next, ...threads.value.filter(thread => thread.id !== next.id)].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 12)
}

function openThread(thread: DemoThread) {
  if (busy.value) return
  clearError()
  threadId.value = thread.id
  messages.value = JSON.parse(JSON.stringify(thread.messages))
  active.value = selected.value = thread.scenario
  confirmed.value = thread.confirmed
  decision.value = thread.decision
  remaining.value = active.value === 'question' && !decision.value ? 45 : 0
  outcome.value = 'complete'
}

function clear() {
  if (busy.value) return
  threadId.value = ''
  input.value = ''
  messages.value = []
  outcome.value = 'idle'
  decision.value = undefined
  remaining.value = 0
  confirmed.value = false
}
function eraseHistory() {
  if (busy.value) return
  clear()
  threads.value = []
}

function voiceTurn() {
  selected.value = 'voice'
  talk.value = true
  voiceStatus.value = 'Готовлю ответ'
  void run()
}

function selectPrompt(text: string) {
  input.value = text
  if (/запиши|записать|отправь|создай|обращение/i.test(text)) selected.value = 'approval'
  else if (/выручк|график/i.test(text)) selected.value = 'chart'
  else if (/таблиц/i.test(text)) selected.value = 'table'
  else if (/задач/i.test(text)) selected.value = 'tasks'
}
provide('chatAsk', selectPrompt)
useIntervalFn(() => {
  if (remaining.value > 0 && --remaining.value === 0 && !decision.value) void run('expire')
}, 1000, { immediate: import.meta.client })
onBeforeUnmount(() => {
  if (busy.value) void stop()
  window.speechSynthesis?.cancel()
})
useSeoMeta({ title: 'Сценарии чата', description: '21 интерактивный виджет Bitrix24 UI на синтетических данных.' })
</script>

<template>
  <B24DashboardPanel id="demo" class="min-h-0!">
    <template #header>
      <ChatNavbar>
        <template #title>
          <span data-demo-logo><ChatLogo /></span>
        </template>
      </ChatNavbar>
    </template>
    <template #body>
      <B24Container class="demo-chat mx-auto grid w-full min-w-0 max-w-4xl gap-5 pt-16 pb-6">
        <div class="space-y-2">
          <h1 class="text-2xl font-bold">Сценарии чата</h1>
          <p class="text-muted">21 виджет и сценарии взаимодействия на синтетических данных. Запросы в Битрикс24 и к платной модели не отправляются.</p>
        </div>

        <details class="rounded-lg border border-default p-3">
          <summary class="cursor-pointer font-medium">История учебных бесед</summary>
          <B24Input v-model="filter" aria-label="Поиск учебных бесед" placeholder="Поиск по первому сообщению" class="my-3" />
          <p class="mb-2 text-sm">Учебные сообщения сохраняются в этом браузере.</p>
          <B24Button v-if="threads.length" :disabled="busy" label="Очистить учебную историю" class="mb-2" @click="eraseHistory" />
          <ul v-if="matchingThreads.length" class="grid gap-2">
            <li v-for="thread in matchingThreads" :key="thread.id" class="flex min-w-0 flex-wrap gap-2">
              <B24Button :label="thread.title" :disabled="busy" class="max-w-full" @click="openThread(thread)" />
              <B24Button :label="thread.pinned ? 'Открепить' : 'Закрепить'" @click="thread.pinned = !thread.pinned" />
            </li>
          </ul>
          <p v-else class="text-sm">Учебные беседы не найдены.</p>
        </details>

        <form class="grid min-w-0 gap-3" @submit.prevent="run()">
          <label for="demo-scenario">Сценарий</label>
          <select id="demo-scenario" :value="selected" class="min-w-0 rounded-md border border-default bg-default p-2" @change="choose">
            <option v-for="entry in scenarios" :key="entry.id" :value="entry.id">{{ entry.label }}</option>
          </select>
          <B24Textarea v-model="input" aria-label="Промпт примера" placeholder="Измените промпт или отправьте готовый пример" />
          <div class="flex flex-wrap gap-2">
            <B24Button type="submit" color="air-primary" label="Отправить пример" :disabled="busy" />
            <B24Button v-if="busy" label="Остановить ответ" @click="cancel" />
            <B24Button v-else-if="messages.length" label="Новая учебная беседа" @click="clear" />
            <B24Button v-if="selected === 'chart' && !busy" label="Пример без данных" @click="run(undefined, true)" />
            <B24Button label="Звук и голос" :aria-expanded="voice" @click="voice = !voice" />
            <B24Button label="Вложения" :aria-expanded="files" @click="files = !files" />
          </div>
        </form>

        <DemoVoice v-if="voice || selected === 'voice'" @prompt="selectPrompt" @talk="voiceTurn" />
        <p v-if="voiceStatus" role="status">{{ voiceStatus }}</p>
        <DemoFiles v-if="files || selected === 'attachments'" />

        <div class="grid min-w-0 gap-4" aria-label="Учебная беседа">
          <article v-for="message in messages" :key="message.id" class="grid min-w-0 gap-2 rounded-xl border border-default p-3">
            <p class="text-sm font-semibold">{{ message.role === 'assistant' ? 'Помощник' : 'Вы' }}</p>
            <template v-for="(part, index) in message.parts" :key="index">
              <B24ChatReasoning v-if="isReasoningUIPart(part)" :text="part.text" :streaming="part.state === 'streaming' && busy" chevron="leading">
                <ChatComark :value="part.text" :streaming="part.state === 'streaming' && busy" />
              </B24ChatReasoning>
              <p v-else-if="isTextUIPart(part) && message.role === 'user'" class="whitespace-pre-wrap wrap-anywhere">{{ part.text }}</p>
              <ChatComark v-else-if="isTextUIPart(part)" :value="part.text" :streaming="part.state === 'streaming' && busy" />
              <p v-else-if="notePart(part)" class="wrap-anywhere">Пожелание к отчёту: {{ notePart(part)!.data.text }}</p>
              <p v-else-if="stepPart(part)" class="text-sm" data-demo-step>
                {{ stepPart(part)!.data.title }} — {{ stepPart(part)!.data.status }}
              </p>
              <DemoWidget v-else-if="widgetPart(part)" :kind="widgetPart(part)!.data.kind" :value="widgetPart(part)!.data.value" />
            </template>
          </article>
        </div>

        <p v-if="busy" role="status">Ответ поступает…</p>
        <div v-else-if="error || outcome === 'stopped'" class="flex flex-wrap items-center gap-2" role="status">
          {{ error ? 'Не удалось завершить ответ.' : 'Ответ остановлен.' }}
          <B24Button label="Повторить пример" @click="selected = active; run()" />
        </div>

        <B24Card v-if="active === 'question' && ready && !decision">
          <h2 class="mb-2 font-semibold">За какой период показать итоги?</h2>
          <p class="mb-2 text-sm">Осталось {{ remaining }} с. Можно продолжить без уточнения.</p>
          <fieldset class="flex flex-wrap gap-3">
            <legend>Период</legend>
            <label v-for="month in ['Ноябрь', 'Декабрь']" :key="month">
              <input v-model="period" type="radio" name="demo-period" :value="month"> {{ month }}
            </label>
          </fieldset>
          <fieldset class="my-3 flex flex-wrap gap-3">
            <legend>Что включить</legend>
            <label v-for="dimension in ['Сделки', 'Задачи', 'Звонки']" :key="dimension">
              <input v-model="dimensions" type="checkbox" :value="dimension"> {{ dimension }}
            </label>
          </fieldset>
          <B24Input v-model="custom" aria-label="Свой ответ" :maxlength="160" placeholder="Добавить свой ответ" />
          <div class="mt-3 flex flex-wrap gap-2">
            <B24Button color="air-primary" label="Ответить" @click="run('answer')" />
            <B24Button label="Пропустить" @click="run('skip')" />
          </div>
        </B24Card>

        <B24Card v-if="active === 'approval' && (ready || confirmed || (busy && decision === 'approve'))">
          <h2 class="font-semibold">Подтверждение пакета задач</h2>
          <ul class="my-3 list-disc ps-5">
            <li>Позвонить клиенту: «Запланировано» → «В работе»{{ confirmed ? ' · выполнено' : '' }}</li>
            <li>Подготовить предложение: пятница → четверг{{ confirmed ? ' · выполнено' : '' }}</li>
          </ul>
          <div v-if="!confirmed && !decision" class="flex flex-wrap gap-2">
            <B24Button color="air-primary" label="Подтвердить пакет" @click="run('approve')" />
            <B24Button label="Отменить пакет" @click="run('decline')" />
          </div>
          <p v-else-if="confirmed" role="status">Пакет обработан один раз. Повторное подтверждение недоступно.</p>
          <p v-else-if="busy" role="status">Проверяю две учебные записи…</p>
          <p v-else role="status">Действия отменены.</p>
        </B24Card>
        <B24Button to="/" label="К обычному чату" class="justify-self-start" />
      </B24Container>
    </template>
  </B24DashboardPanel>
</template>

<style scoped>
.demo-chat {
  --chat-accent-2: var(--ui-color-accent-main-primary);
  --chat-card: var(--ui-color-bg-content-inapp);
  --chat-line: var(--ui-color-divider-default);
  --chat-muted: var(--ui-color-design-plain-na-content-secondary);
  --chat-cornflower-1: var(--ui-color-accent-main-primary);
  --chat-cornflower-2: var(--ui-color-accent-main-primary);
}
</style>
