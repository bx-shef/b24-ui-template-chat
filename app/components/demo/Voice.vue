<script setup lang="ts">
const emit = defineEmits<{ prompt: [string], talk: [] }>()
const status = ref<'idle' | 'recording' | 'paused' | 'ready'>('idle')
const clip = ref('')
const audioError = ref('')
const audio = useTemplateRef<HTMLAudioElement>('audio')
const listening = ref(false)
let recordingTimeout: ReturnType<typeof setTimeout> | undefined
let recorder: MediaRecorder | undefined
let media: MediaStream | undefined
let revision = 0

function cancel() {
  revision++
  clearTimeout(recordingTimeout)
  audio.value?.pause()
  listening.value = false
  if (recorder && recorder.state !== 'inactive') recorder.stop()
  media?.getTracks().forEach(track => track.stop())
  if (clip.value) URL.revokeObjectURL(clip.value)
  clip.value = ''
  status.value = 'idle'
}

async function start() {
  cancel()
  audioError.value = ''
  const current = revision
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (current !== revision) {
      stream.getTracks().forEach(track => track.stop())
      return
    }
    media = stream
    const capture = new MediaRecorder(stream)
    recorder = capture
    const chunks: Blob[] = []
    capture.ondataavailable = ({ data }) => {
      if (data.size) chunks.push(data)
    }
    capture.onstop = () => {
      if (current !== revision) return
      clearTimeout(recordingTimeout)
      stream.getTracks().forEach(track => track.stop())
      clip.value = URL.createObjectURL(new Blob(chunks, { type: capture.mimeType }))
      status.value = 'ready'
    }
    capture.start()
    recordingTimeout = setTimeout(() => { if (capture.state !== 'inactive') capture.stop() }, 60_000)
    status.value = 'recording'
  } catch {
    if (current === revision) {
      cancel()
      audioError.value = 'Микрофон недоступен. Можно прослушать учебный клип.'
    }
  }
}

function togglePause() {
  if (recorder?.state === 'recording') {
    recorder.pause()
    status.value = 'paused'
  } else if (recorder?.state === 'paused') {
    recorder.resume()
    status.value = 'recording'
  }
}

async function playTurn() {
  const player = audio.value
  if (!player) return
  audioError.value = ''
  try {
    listening.value = true
    player.currentTime = 0
    await player.play()
  } catch {
    listening.value = false
    audioError.value = 'Клип не воспроизводится. Убедитесь, что звук разрешён браузером.'
  }
}

function finishListening() {
  if (!listening.value) return
  listening.value = false
  emit('talk')
}

onUnmounted(cancel)
</script>

<template>
  <B24Card>
    <h2 class="mb-3 font-semibold">Звук и голос</h2>
    <p role="status" class="mb-2">
      {{ { idle: 'Учебный клип', recording: 'Идёт запись', paused: 'Запись приостановлена', ready: 'Запись готова' }[status] }}
    </p>
    <audio :key="clip" ref="audio" controls preload="none" :src="clip || '/demo/voice.ogg'" class="mb-3 w-full" @ended="finishListening" />
    <p v-if="listening" role="status">Воспроизвожу реплику для учебного разговора</p>
    <div class="flex flex-wrap gap-2">
      <B24Button v-if="status === 'idle' || status === 'ready'" label="Записать с микрофона" @click="start" />
      <template v-else>
        <B24Button :label="status === 'paused' ? 'Продолжить запись' : 'Пауза'" @click="togglePause" />
        <B24Button label="Завершить запись" @click="recorder?.stop()" />
      </template>
      <B24Button v-if="status !== 'idle'" label="Отменить запись" @click="cancel" />
      <B24Button label="Вставить пример расшифровки" @click="emit('prompt', 'Покажи график выручки по неделям')" />
      <B24Button label="Запустить учебный разговор" :disabled="listening || status === 'recording' || status === 'paused'" @click="playTurn" />
    </div>
    <p v-if="audioError" class="mt-2 text-sm" role="alert">{{ audioError }}</p>
    <p class="mt-3 text-sm">Запись хранится в браузере. Расшифровка и разговор используют учебный пример.</p>
  </B24Card>
</template>
