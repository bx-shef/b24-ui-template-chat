import fixtures from "./widgets.json"

export const demoCatalog = {
  kpi: 'Сводка показателей',
  table: 'Таблица сделок',
  bars: 'Сравнение менеджеров',
  chart: 'Динамика выручки',
  donut: 'Источники сделок',
  funnel: 'Воронка продаж',
  score: 'Оценка сделки',
  record: 'Карточка CRM',
  task: 'Карточка задачи',
  tasks: 'Список задач',
  today: 'Рабочий день',
  schedule: 'Расписание',
  freeslots: 'Свободные слоты',
  booking: 'Запись на встречу',
  actions: 'Следующие действия',
  missedcall: 'Пропущенный звонок',
  birthday: 'День рождения',
  doc: 'Документ',
  convert: 'Пересчёт валюты',
  emaildraft: 'Черновик письма',
  support: 'Обращение в поддержку',
  question: 'Уточняющий вопрос',
  approval: 'Подтверждение задач',
  markdown: 'Таблица и код Markdown',
  progress: 'Шаги и прогресс',
  voice: 'Звук и диктовка',
  attachments: 'Вложения'
} as const

export type DemoScenario = keyof typeof demoCatalog

export function isDemoScenario(value: string): value is DemoScenario {
  return Object.hasOwn(demoCatalog, value)
}

export const demoChanges = [
  { title: 'Позвонить клиенту', before: 'Запланировано', after: 'В работе' },
  { title: 'Подготовить предложение', before: 'пятница', after: 'четверг' }
] as const

export type WidgetKind = keyof typeof fixtures

export function isWidgetKind(value: unknown): value is WidgetKind {
  return typeof value === 'string' && Object.hasOwn(fixtures, value)
}
