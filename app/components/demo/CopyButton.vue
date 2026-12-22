<script setup lang="ts">
// Кнопка с подписью «Копировать»: на полторы секунды — «Скопировано» или «Не скопировалось».
const props = defineProps<{ text: string, label?: string, title?: string, icon?: string }>()

const state = ref<'idle' | 'done' | 'fail'>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

function copyWithSelection(): boolean {
  const current = document.activeElement
  const field = document.createElement('textarea')
  field.value = props.text
  field.readOnly = true
  field.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none'
  const writeText = (event: ClipboardEvent) => {
    if (!event.clipboardData) return
    event.clipboardData.setData('text/plain', props.text)
    event.preventDefault()
  }
  document.body.append(field)
  try {
    field.select()
    document.addEventListener('copy', writeText, { once: true })
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.removeEventListener('copy', writeText)
    field.remove()
    if (current instanceof HTMLElement) current.focus({ preventScroll: true })
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    state.value = 'done'
  } catch {
    state.value = copyWithSelection() ? 'done' : 'fail'
  }
  clearTimeout(timer)
  timer = setTimeout(() => {
    state.value = 'idle'
  }, 1500)
}

onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <B24Button
    :label="state === 'done' ? 'Скопировано' : state === 'fail' ? 'Не скопировалось — выделите текст' : (label || 'Копировать')"
    :icon="state === 'done' && icon ? 'i-bx24-outline-check-m' : icon"
    :title="title"
    color="air-secondary-no-accent"
    size="sm"
    @click="copy"
  />
</template>
