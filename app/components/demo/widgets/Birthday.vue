<script setup lang="ts">
const props = defineProps<{
  data: { userId?: unknown, name?: string, position?: string, date?: string, message?: string }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const name = computed(() => textOf(props.data.name).slice(0, 80) || 'Сотрудник')
const sub = computed(() => [textOf(props.data.position).slice(0, 80), props.data.date ? `день рождения ${textOf(props.data.date).slice(0, 30)}` : ''].filter(Boolean).join(' · '))
const profile = computed(() => (intId(props.data.userId) ? portalHref(`/company/personal/user/${intId(props.data.userId)}/`) : ''))

function generate() {
  const first = `${name.value}, с днём рождения! Желаем интересных проектов и отличного настроения!`
  draft.value = draft.value === first ? `С днём рождения, ${name.value}! Пусть каждый день радует приятными открытиями!` : first
}
const draft = ref(textOf(props.data.message).slice(0, 2000))
watch(() => props.data.message, (value) => {
  draft.value = textOf(value).slice(0, 2000)
})
</script>

<template>
  <B24Card variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <div>
        <a v-if="profile" :href="profile" target="_top" rel="noopener" class="font-medium text-(--ui-color-accent-main-link) hover:underline">{{ name }}</a>
        <p v-else class="font-medium">
          {{ name }}
        </p>
        <p v-if="sub" class="text-(--chat-muted)">
          {{ sub }}
        </p>
      </div>
      <B24Textarea v-model="draft" aria-label="Текст поздравления" :rows="4" :maxlength="2000" placeholder="Своё поздравление или «Сгенерировать»" />
      <div class="flex flex-wrap gap-2">
        <B24Button :label="draft ? 'Сгенерировать заново' : 'Сгенерировать'" color="air-secondary-no-accent" size="sm" @click="generate" />
        <B24Button v-if="draft.trim()" label="Подготовить запрос на отправку" color="air-primary" size="sm" @click="ask(`Отправь ${name} в личный чат это поздравление: ${draft.trim()}`)" />
        <DemoCopyButton v-if="draft.trim()" :text="draft" />
      </div>
    </div>
  </B24Card>
</template>
