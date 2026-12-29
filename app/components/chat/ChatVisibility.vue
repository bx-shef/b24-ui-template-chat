<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

const props = defineProps<{
  chatId: string
  visibility: 'public' | 'private'
}>()

const emit = defineEmits<{
  'update:visibility': [visibility: 'public' | 'private']
}>()

const toast = useToast()
const { csrf, headerName } = useCsrf()
const clipboard = useClipboard()

const loading = ref(false)
const confirming = ref(false)
const shareError = ref('')

function chooseVisibility(value: 'public' | 'private') {
  if (value === 'public' && !isShared.value) {
    shareError.value = ''
    confirming.value = true
    return
  }
  return updateVisibility(value)
}

const isShared = computed(() => props.visibility === 'public')
const origin = useRequestURL().origin
const shareUrl = computed(() => `${origin}/chat/${props.chatId}`)

const options = [
  {
    value: 'private' as const,
    label: 'Личный чат',
    description: 'Доступен только вам',
    icon: 'i-bx24-outline-lock-l'
  },
  {
    value: 'public' as const,
    label: 'По ссылке',
    description: 'Доступен по ссылке',
    icon: 'i-bx24-outline-earth'
  }
]

async function updateVisibility(value: 'public' | 'private') {
  if (loading.value || value === props.visibility) return

  loading.value = true
  shareError.value = ''

  try {
    await $fetch(`/api/chats/${props.chatId}/visibility`, {
      method: 'PATCH',
      headers: { [headerName]: csrf },
      body: { visibility: value }
    })
    confirming.value = false
    emit('update:visibility', value)
  } catch {
    if (confirming.value) {
      shareError.value = 'Не удалось открыть доступ. Попробуйте ещё раз.'
      return
    }
    toast.add({
      description: 'Не удалось изменить доступ',
      icon: 'i-bx24-outline-alert',
      color: 'danger'
    })
  } finally {
    loading.value = false
  }
}

const copied = ref(false)

function copyLink() {
  clipboard.copy(shareUrl.value)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 2000)
}
</script>

<template>
  <B24Modal
    :title="isShared ? 'Чат доступен по ссылке' : 'Поделиться чатом'"
    :description="isShared ? 'Каждый, у кого есть ссылка, сможет прочитать чат.' : 'Этот чат доступен только вам.'"
    close
  >
    <B24Tooltip text="Поделиться чатом">
      <B24Button
        color="air-tertiary-no-accent"
        icon="i-bx24-outline-share"
        aria-label="Поделиться чатом"
      />
    </B24Tooltip>

    <template #body>
      <div class="flex flex-col gap-0.5 rounded-lg ring ring-default p-1">
        <button
          v-for="option in options"
          :key="option.value"
          :disabled="loading"
          :data-selected="option.value === visibility"
          class="flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-elevated/50 disabled:opacity-50 data-[selected=true]:bg-elevated/50"
          @click="chooseVisibility(option.value)"
        >
          <B24Icon :name="option.icon" class="size-5 text-muted shrink-0" />

          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-highlighted">
              {{ option.label }}
            </p>
            <p class="text-sm text-muted">
              {{ option.description }}
            </p>
          </div>

          <B24Icon
            v-if="visibility === option.value"
            name="i-bx24-outline-circle-check"
            class="size-5 text-primary shrink-0"
          />
        </button>
      </div>

      <div v-if="isShared" class="flex items-center gap-2 rounded-lg ring ring-default px-2 py-1.5 mt-4">
        <a :href="shareUrl" target="_blank" class="flex-1 truncate text-sm text-muted pl-1">
          {{ shareUrl }}
        </a>

        <B24Button
          :label="copied ? 'Скопировано' : 'Копировать ссылку'"
          size="sm"
          color="air-tertiary-no-accent"
          class="min-w-[72px] justify-center"
          @click="copyLink"
        />
      </div>
    </template>
  </B24Modal>

  <B24Modal
    v-model:open="confirming"
    title="Открыть доступ по ссылке?"
    :confirm="{
      layout: 'illustrated',
      loading: loading ? 'confirm' : false,
      error: shareError,
      actions: [
        { key: 'confirm', label: 'Открыть доступ' },
        { key: 'cancel', label: 'Отмена' }
      ]
    }"
    @confirm="updateVisibility('public')"
  >
    <template #illustration>
      <B24Icon name="i-bx24-outline-share" class="size-16 text-primary" aria-hidden="true" />
    </template>
    <template #body>
      <ul class="flex flex-col gap-4">
        <B24PageFeature
          as="li"
          icon="i-bx24-outline-earth"
          title="Кто сможет читать"
          description="Любой человек, которому передадут ссылку."
        />
        <B24PageFeature
          as="li"
          icon="i-bx24-outline-folder"
          title="Что будет видно"
          description="Вся переписка, включая вложения и новые сообщения."
        />
        <B24PageFeature
          as="li"
          icon="i-bx24-outline-lock-l"
          title="Как закрыть доступ"
          description="Выберите «Личный чат» в настройках доступа."
        />
      </ul>
    </template>
    <template #finePrint>
      Не открывайте доступ к чату с конфиденциальными данными.
    </template>
  </B24Modal>
</template>
