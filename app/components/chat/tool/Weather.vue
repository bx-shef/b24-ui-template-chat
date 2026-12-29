<script setup lang="ts">
// Older saved replies contain Lucide identifiers for sun and cloud.
function weatherIcon(icon: string, text: string) {
  if (/дожд|ливень/i.test(text)) return 'i-lucide-cloud-rain'
  if (/туман/i.test(text)) return 'i-lucide-cloud-fog'
  switch (icon) {
    case 'i-lucide-sun': return 'i-bx24-outline-sun'
    case 'i-lucide-cloud': return 'i-bx24-outline-cloud'
    case 'i-bx24-outline-sun':
    case 'i-bx24-outline-cloud':
    case 'i-lucide-cloud-sun':
    case 'i-lucide-cloud-rain':
    case 'i-lucide-cloud-fog': return icon
    default: return ''
  }
}

const props = defineProps<{
  invocation: WeatherUIToolInvocation
}>()

const color = computed(() => {
  return ({
    'output-available': 'bg-gradient-to-br from-sky-800 via-blue-800 to-indigo-800 text-white',
    'output-error': 'bg-muted text-error'
  })[props.invocation.state as string] || 'bg-muted text-white'
})

const icon = computed(() => {
  return ({
    'input-available': 'i-lucide-cloud-sun',
    'output-error': 'i-bx24-outline-alert-accent'
  })[props.invocation.state as string] || 'i-bx24-animated-loader-wait'
})

const message = computed(() => {
  return ({
    'input-available': 'Загружаю прогноз…',
    'output-error': 'Не удалось получить прогноз'
  })[props.invocation.state as string] || 'Загружаю прогноз…'
})
</script>

<template>
  <div class="rounded-xl px-5 py-4 my-5" :class="color">
    <template v-if="invocation.state === 'output-available'">
      <div class="flex items-start justify-between mb-3">
        <div class="flex items-baseline">
          <span class="text-4xl font-bold">{{ invocation.output.temperature }}°</span>
          <span class="text-base text-white">C</span>
        </div>
        <div class="text-right">
          <div class="text-base font-medium mb-1">
            {{ invocation.output.location }}
          </div>
          <div class="text-xs text-white">
            H:{{ invocation.output.temperatureHigh }}° L:{{ invocation.output.temperatureLow }}°
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <B24Icon
            :name="weatherIcon(invocation.output.condition.icon, invocation.output.condition.text)"
            class="size-6 text-white"
          />
          <div class="text-sm font-medium">
            {{ invocation.output.condition.text }}
          </div>
        </div>

        <div class="flex gap-3 text-xs">
          <div class="flex items-center gap-1">
            <B24Icon name="i-lucide-droplets" class="size-3 text-white" />
            <span>{{ invocation.output.humidity }}%</span>
          </div>
          <div class="flex items-center gap-1">
            <B24Icon name="i-lucide-wind" class="size-3 text-white" />
            <span class="whitespace-nowrap">{{ invocation.output.windSpeed }} км/ч</span>
          </div>
        </div>
      </div>

      <div v-if="invocation.output.dailyForecast.length > 0" class="flex items-center justify-between">
        <div
          v-for="(forecast, index) in invocation.output.dailyForecast"
          :key="index"
          class="flex flex-col items-center gap-1.5"
        >
          <div class="text-xs text-white font-medium">
            {{ forecast.day }}
          </div>

          <B24Icon
            :name="weatherIcon(forecast.condition.icon, forecast.condition.text)"
            class="size-5 text-white"
          />
          <div class="text-xs font-medium">
            <div>
              {{ forecast.high }}°
            </div>
            <div class="text-white">
              {{ forecast.low }}°
            </div>
          </div>
        </div>
      </div>

      <div v-else class="flex items-center justify-center py-3">
        <div class="text-xs">
          Нет данных прогноза
        </div>
      </div>
    </template>

    <div v-else class="flex items-center justify-center h-44">
      <div class="text-center">
        <B24Icon
          :name="icon"
          class="size-8 mx-auto mb-2"
          :class="[invocation.state === 'input-streaming' && 'animate-spin']"
        />
        <div class="text-sm">
          {{ message }}
        </div>
      </div>
    </div>
  </div>
</template>
