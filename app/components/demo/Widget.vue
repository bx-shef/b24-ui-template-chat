<script setup lang="ts">
import { DemoWidgetsActions, DemoWidgetsBars, DemoWidgetsBirthday, DemoWidgetsBooking, DemoWidgetsChart, DemoWidgetsConvert, DemoWidgetsDoc, DemoWidgetsDonut, DemoWidgetsEmaildraft, DemoWidgetsFreeslots, DemoWidgetsFunnel, DemoWidgetsKpi, DemoWidgetsMissedcall, DemoWidgetsRecord, DemoWidgetsSchedule, DemoWidgetsScore, DemoWidgetsSupport, DemoWidgetsTable, DemoWidgetsTask, DemoWidgetsTasks, DemoWidgetsToday } from '#components'
const props = defineProps<{ kind: string, value: unknown }>()
const registry = {
  actions: DemoWidgetsActions,
  bars: DemoWidgetsBars,
  birthday: DemoWidgetsBirthday,
  booking: DemoWidgetsBooking,
  chart: DemoWidgetsChart,
  convert: DemoWidgetsConvert,
  doc: DemoWidgetsDoc,
  donut: DemoWidgetsDonut,
  emaildraft: DemoWidgetsEmaildraft,
  freeslots: DemoWidgetsFreeslots,
  funnel: DemoWidgetsFunnel,
  kpi: DemoWidgetsKpi,
  missedcall: DemoWidgetsMissedcall,
  record: DemoWidgetsRecord,
  schedule: DemoWidgetsSchedule,
  score: DemoWidgetsScore,
  support: DemoWidgetsSupport,
  table: DemoWidgetsTable,
  task: DemoWidgetsTask,
  tasks: DemoWidgetsTasks,
  today: DemoWidgetsToday
}
const component = computed(() => Object.hasOwn(registry, props.kind) ? registry[props.kind as keyof typeof registry] : undefined)
</script>

<template>
  <component :is="component" v-if="component && value" :data="value" :data-widget="kind" />
  <p v-else role="status">
    Для этого примера нет данных.
  </p>
</template>
