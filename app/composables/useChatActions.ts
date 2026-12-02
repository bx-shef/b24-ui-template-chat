import AlertIcon from '@bitrix24/b24icons-vue/outline/AlertIcon'
import TrashcanIcon from '@bitrix24/b24icons-vue/outline/TrashcanIcon'
import { LazyModalConfirm, LazyModalRename } from '#components'

interface ChatListItem {
  id: string
  label: string
  to: string
  createdAt: string | Date
}

export function useChatActions() {
  const route = useRoute()
  const toast = useToast()
  const overlay = useOverlay()
  const { csrf, headerName } = useCsrf()

  const renameModal = overlay.create(LazyModalRename)
  const deleteModal = overlay.create(LazyModalConfirm, {
    props: {
      title: 'Удалить чат',
      description: 'Удалить чат вместе со всеми сообщениями?',
      color: 'danger'
    }
  })

  async function renameChat(id: string, currentTitle?: string | null): Promise<string | null> {
    const instance = renameModal.open({ title: currentTitle ?? '' })
    const result = await instance.result

    if (!result || result === currentTitle) return null

    try {
      await $fetch(`/api/chats/${id}/title`, {
        method: 'PATCH',
        headers: { [headerName]: csrf },
        body: { title: result }
      })

      const chatsCache = useNuxtData<ChatListItem[]>('chats')
      if (chatsCache.data.value) {
        chatsCache.data.value = chatsCache.data.value.map(c =>
          c.id === id ? { ...c, label: result } : c
        )
      }

      const chatCache = useNuxtData<{ title: string | null }>(`chat-${id}`)
      if (chatCache.data.value) {
        chatCache.data.value = { ...chatCache.data.value, title: result }
      }

      return result
    } catch {
      toast.add({
        description: 'Не удалось переименовать чат',
        icon: AlertIcon,
        color: 'danger'
      })

      return null
    }
  }

  async function deleteChat(id: string): Promise<boolean> {
    const instance = deleteModal.open()
    const result = await instance.result

    if (!result) return false

    try {
      await $fetch(`/api/chats/${id}`, {
        method: 'DELETE',
        headers: { [headerName]: csrf }
      })

      toast.add({
        title: 'Чат удалён',
        description: 'Переписка удалена.',
        icon: TrashcanIcon
      })

      const chatsCache = useNuxtData<ChatListItem[]>('chats')
      if (chatsCache.data.value) {
        chatsCache.data.value = chatsCache.data.value.filter(c => c.id !== id)
      }

      if (route.params.id === id) {
        navigateTo('/')
      }

      return true
    } catch {
      toast.add({
        description: 'Не удалось удалить чат',
        icon: AlertIcon,
        color: 'danger'
      })

      return false
    }
  }

  return {
    renameChat,
    deleteChat
  }
}
