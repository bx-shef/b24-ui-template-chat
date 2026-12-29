<script setup lang="ts">
// Черновик письма: тема, адресат, текст. «Копировать» — текст письма; «Сохранить черновиком» — просьба агенту
// (сохранение делом «Письмо» в записи CRM — после «Выполнить»; отдельных действий почты в Go-сервере нет).
const props = defineProps<{
  data: { subject?: string, body?: string, to?: string, toName?: string, entityTypeId?: number, id?: number, ownerTypeId?: number, ownerId?: number }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const subject = computed(() => textOf(props.data.subject).slice(0, 200))
const body = computed(() => textOf(props.data.body).slice(0, 8000))
const to = computed(() => [textOf(props.data.toName).slice(0, 80), textOf(props.data.to).slice(0, 120)].filter(Boolean).join(' · '))
const bound = computed(() => !!recordPath(props.data.entityTypeId ?? props.data.ownerTypeId, props.data.id ?? props.data.ownerId))
const copy = computed(() => `${subject.value}\n\n${body.value}`.trim())
</script>

<template>
  <B24Card v-if="subject && body" variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <p v-if="to" class="text-(--chat-muted)">
        Кому: {{ to }}
      </p>
      <p class="font-medium">
        {{ subject }}
      </p>
      <p class="whitespace-pre-wrap">
        {{ body }}
      </p>
      <div class="flex flex-wrap gap-2">
        <B24Button v-if="bound" label="Вставить запрос на сохранение" color="air-primary" size="sm" @click="ask(`Сохрани это письмо черновиком в записи: тема «${subject}»`)" />
        <DemoCopyButton :text="copy" label="Копировать письмо" />
      </div>
    </div>
  </B24Card>
</template>
