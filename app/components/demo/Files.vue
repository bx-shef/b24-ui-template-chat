<script setup lang="ts">
type Attachment = { id: string, file: File, status: 'uploading' | 'idle' | 'error' }
const files = ref<Attachment[]>([])
const sent = ref<File[]>([])

async function selectFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const entries = Array.from(input.files ?? []).slice(0, Math.max(0, 5 - files.value.length))
  input.value = ''
  const pending: Attachment[] = entries.map(file => ({ id: crypto.randomUUID(), file, status: 'uploading' }))
  files.value.push(...pending)
  for (const { id, file } of pending) {
    let status: Attachment['status'] = 'idle'
    try {
      if (file.size > 2 * 1024 * 1024 || file.size === 0) throw new Error('Не удалось прочитать файл')
      await file.arrayBuffer()
    } catch {
      status = 'error'
    }
    const entry = files.value.find(item => item.id === id)
    if (entry) entry.status = status
  }
}

function send() {
  sent.value = files.value.filter(item => item.status === 'idle').map(item => item.file)
  files.value = files.value.filter(item => item.status !== 'idle')
}
</script>

<template>
  <B24Card>
    <h2 class="mb-3 font-semibold">Вложения</h2>
    <label class="flex flex-col gap-1">
      До пяти файлов, до 2 МБ каждый. Файлы остаются в браузере.
      <input type="file" multiple :disabled="files.length >= 5" @change="selectFiles">
    </label>
    <div class="mt-3 grid gap-2">
      <B24ChatAttachment v-for="entry in files" :key="entry.id" :file="entry.file" :status="entry.status" removable @remove="files = files.filter(item => item.id !== entry.id)" />
    </div>
    <B24Button class="mt-3" label="Отправить учебное сообщение" :disabled="!files.some(item => item.status === 'idle')" @click="send" />
    <div v-if="sent.length" class="mt-3 grid gap-2" aria-label="Отправленные вложения">
      <p>Сообщение с вложениями</p>
      <B24ChatAttachment v-for="(file, index) in sent" :key="index" :file="file" />
    </div>
  </B24Card>
</template>
