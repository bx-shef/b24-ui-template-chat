<script setup lang="ts">
const emit = defineEmits<{ prompt: [string], talk: [] }>()
const status = ref<'idle' | 'recording' | 'paused' | 'ready'>('idle')
const clip = ref('')
interface LocalRecognizer {
  lang: string
  processLocally: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}
interface RecognitionConstructor {
  new (): LocalRecognizer
  available?: (options: { langs: string[], processLocally: boolean }) => Promise<string>
}

const audioError = ref('')
const dictating = ref(false)
let recognition: LocalRecognizer | undefined
let dictationRevision = 0
const audio = useTemplateRef<HTMLAudioElement>('audio')
const listening = ref(false)
let recordingTimeout: ReturnType<typeof setTimeout> | undefined
let recorder: MediaRecorder | undefined
let media: MediaStream | undefined
let revision = 0

function cancel() {
  revision++
  clearTimeout(recordingTimeout)
  stopDictation()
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

function stopDictation() {
  dictationRevision++
  if (recognition) {
    recognition.onresult = recognition.onerror = recognition.onend = null
    recognition.abort()
    recognition = undefined
  }
  dictating.value = false
}

async function dictate() {
  audioError.value = ''
  const Constructor = (window as Window & { SpeechRecognition?: RecognitionConstructor }).SpeechRecognition
  if (!Constructor || !Constructor.available) {
    audioError.value = 'Браузер не поддерживает локальную диктовку. Можно вставить учебную расшифровку.'
    return
  }
  const current = ++dictationRevision
  dictating.value = true
  try {
    const availability = await Constructor.available({ langs: ['ru-RU'], processLocally: true })
    if (current !== dictationRevision || !dictating.value) return
    if (availability !== 'available') throw new Error('Русский голосовой пакет недоступен')
    const local = new Constructor()
    if (!('processLocally' in local)) throw new Error('Локальное распознавание недоступно')
    recognition = local
    local.lang = 'ru-RU'
    local.processLocally = true
    if (!local.processLocally) throw new Error('Локальное распознавание недоступно')
    local.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) emit('prompt', transcript)
    }
    local.onerror = () => { audioError.value = 'Не удалось распознать речь локально.' }
    local.onend = () => {
      recognition = undefined
      dictating.value = false
    }
    local.start()
  } catch {
    if (current !== dictationRevision) return
    stopDictation()
    audioError.value = 'Локальная диктовка на русском недоступна. Можно вставить учебную расшифровку.'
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
      <B24Button v-if="!dictating" label="Диктовать локально" :disabled="status === 'recording' || status === 'paused'" @click="dictate" />
      <B24Button v-else label="Остановить диктовку" @click="stopDictation" />
      <B24Button label="Вставить пример расшифровки" @click="emit('prompt', 'Покажи график выручки по неделям')" />
      <B24Button label="Запустить учебный разговор" :disabled="listening || status === 'recording' || status === 'paused'" @click="playTurn" />
    </div>
    <p v-if="audioError" class="mt-2 text-sm" role="alert">{{ audioError }}</p>
    <p class="mt-3 text-sm">Запись остаётся в браузере. Для диктовки нужен локальный пакет русского языка. Пример расшифровки и разговор доступны без него.</p>
  </B24Card>
</template>
