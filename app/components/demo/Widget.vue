<script setup lang="ts">
import { DemoWidgetsActions, DemoWidgetsBars, DemoWidgetsBirthday, DemoWidgetsBooking, DemoWidgetsChart, DemoWidgetsConvert, DemoWidgetsDoc, DemoWidgetsDonut, DemoWidgetsEmaildraft, DemoWidgetsFreeslots, DemoWidgetsFunnel, DemoWidgetsKpi, DemoWidgetsMissedcall, DemoWidgetsRecord, DemoWidgetsSchedule, DemoWidgetsScore, DemoWidgetsSupport, DemoWidgetsTable, DemoWidgetsTask, DemoWidgetsTasks, DemoWidgetsToday } from '#components'
import type { Component } from 'vue'
import fixtures from '#shared/demo/widgets.json'
import { isWidgetKind } from '#shared/demo/catalog'
import type { WidgetKind } from '#shared/demo/catalog'

const props = defineProps<{ kind: WidgetKind, empty: boolean }>()
const registry: Record<WidgetKind, Component> = {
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

// The stream chooses a local example only. Never bind payload objects as component props.
const kind = computed(() => isWidgetKind(props.kind) ? props.kind : undefined)
</script>

<template>
  <component :is="registry[kind]" v-if="kind && !empty" :data="fixtures[kind]" :data-widget="kind" />
  <p v-else role="status">Для этого примера нет данных.</p>
</template>
