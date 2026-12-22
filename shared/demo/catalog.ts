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
