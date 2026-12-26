<script setup lang="ts">
const props = defineProps<{
  data: { phone?: unknown, name?: string, title?: string, time?: string, waiting?: string, note?: string, entityTypeId?: number, id?: number }
}>()

const ask = inject<(prompt: string) => void>('chatAsk', () => {})
const number = computed(() => textOf(props.data.phone))
const who = computed(() => [textOf(props.data.name).slice(0, 80), number.value].filter(Boolean).join(' · '))
const href = computed(() => portalHref(recordPath(props.data.entityTypeId, props.data.id)))

// Время уже со словом «ждёт» («ждёт с 06.11») — второй раз «ждёт ~5 дней» не пишем: одна фраза.
const meta = computed(() => {
  const time = textOf(props.data.time).slice(0, 40)
  const waiting = textOf(props.data.waiting).slice(0, 40)
  return [time, waiting && !/(^|\s)ждёт?(\s|$)/i.test(time) ? `ждёт ${waiting}` : ''].filter(Boolean).join(' · ')
})
</script>

<template>
  <B24Card variant="outline-no-accent">
    <div class="grid gap-2 text-sm">
      <div>
        <p class="font-medium">
          {{ textOf(data.title).slice(0, 80) || 'Пропущенный звонок' }}
        </p>
        <p v-if="who" class="text-(--chat-muted)">
          {{ who }}
        </p>
      </div>
      <p v-if="meta" class="text-(--chat-muted)">
        {{ meta }}
      </p>
      <p v-if="textOf(data.note)">
        {{ textOf(data.note).slice(0, 300) }}
      </p>
      <div class="flex flex-wrap gap-2">
        <B24Button v-if="number" label="Подготовить обратный звонок" color="air-primary" size="sm" @click="ask('Создай учебное дело: перезвонить клиенту')" />
        <B24Button v-if="href" label="Открыть карточку" color="air-secondary-no-accent" size="sm" :to="href" target="_top" />
        <B24Button label="Подготовиться к звонку" color="air-secondary-no-accent" size="sm" @click="ask(`Подготовь меня к звонку: ${who || 'пропущенный звонок'}`)" />
      </div>
    </div>
  </B24Card>
</template>
