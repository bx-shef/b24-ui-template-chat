<script setup lang="ts">
import AlertIcon from '@bitrix24/b24icons-vue/outline/AlertIcon'
import CircleCheckIcon from '@bitrix24/b24icons-vue/outline/CircleCheckIcon'
import EarthIcon from '@bitrix24/b24icons-vue/outline/EarthIcon'
import LockMIcon from '@bitrix24/b24icons-vue/outline/LockMIcon'
import ShareIcon from '@bitrix24/b24icons-vue/outline/ShareIcon'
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

const isShared = computed(() => props.visibility === 'public')
const origin = useRequestURL().origin
const shareUrl = computed(() => `${origin}/chat/${props.chatId}`)

const options = [
  {
    value: 'private' as const,
    label: 'Личный чат',
    description: 'Доступен только вам',
    icon: LockMIcon
  },
  {
    value: 'public' as const,
    label: 'По ссылке',
    description: 'Доступен по ссылке',
    icon: EarthIcon
  }
]

async function updateVisibility(value: 'public' | 'private') {
  if (value === props.visibility) return

  loading.value = true
  const previous = props.visibility
  emit('update:visibility', value)

  try {
    await $fetch(`/api/chats/${props.chatId}/visibility`, {
      method: 'PATCH',
      headers: { [headerName]: csrf },
      body: { visibility: value }
    })
  } catch {
    emit('update:visibility', previous)
    toast.add({
      description: 'Не удалось изменить доступ',
      icon: AlertIcon,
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
        :icon="ShareIcon"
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
          @click="updateVisibility(option.value)"
        >
          <component :is="option.icon" class="size-5 text-muted shrink-0" />

          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-highlighted">
              {{ option.label }}
            </p>
            <p class="text-sm text-muted">
              {{ option.description }}
            </p>
          </div>

          <component
            :is="CircleCheckIcon"
            v-if="visibility === option.value"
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
</template>
