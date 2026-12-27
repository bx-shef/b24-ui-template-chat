export interface ChatProviderModel {
  label: string
  value: string
  webSearch?: boolean
  reasoning?: boolean
}

export interface ChatProviderStatus {
  configured: boolean
  models: ChatProviderModel[]
  requiresToken: boolean
  publicAccess: boolean
  dictation?: boolean
  github?: boolean
}

export function useModels() {
  const { data: provider } = useNuxtData<ChatProviderStatus>('chat-provider')
  const models = computed(() => provider.value?.models ?? [])
  const model = useCookie<string>('model', { default: () => '' })
  const selected = computed({
    get: () => models.value.find(item => item.value === model.value)?.value ?? models.value[0]?.value,
    set: (value) => { model.value = value ?? '' }
  })
  // The operator code lives only in memory in this tab. Provider API keys stay in Nitro.
  const token = useState('chat-operator-code', () => '')
  const accessOpen = useState('chat-access-open', () => false)
  function canSend() {
    if (provider.value?.configured && (!provider.value.requiresToken || token.value.trim())) return true
    accessOpen.value = true
    return false
  }
  function operatorHeaders(): Record<string, string> {
    return token.value.trim() ? { authorization: 'Bearer ' + token.value.trim() } : {}
  }
  return { provider, models, model: selected, token, accessOpen, canSend, operatorHeaders }
}
