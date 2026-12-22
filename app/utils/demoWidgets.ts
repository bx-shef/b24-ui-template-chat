export interface WidgetLink {
  text?: string
  url?: string
  entityTypeId?: number
  id?: number
}

const CRM_SLUGS: Record<number, string> = { 1: 'lead', 2: 'deal', 3: 'contact', 4: 'company', 7: 'quote' }

function positiveInt(value: unknown): number {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : 0
}

/** Путь записи CRM от корня портала. Для остальных типов — смарт-процесс. */
export function recordPath(entityTypeId?: unknown, id?: unknown): string {
  const type = positiveInt(entityTypeId)
  const recordId = positiveInt(id)
  if (!type || !recordId) {
    return ''
  }
  const slug = CRM_SLUGS[type]
  return slug
    ? `/crm/${slug}/details/${recordId}/`
    : `/crm/type/${type}/details/${recordId}/`
}

/**
 * Путь от корня портала из url виджета. Адрес разбирается так же, как его разберёт браузер:
 * `/\evil.com`, `/<TAB>/evil.com` и `//evil.com` дают чужой хост и отбрасываются.
 */
export function safeUrl(url?: unknown): string {
  if (typeof url !== 'string' || !url.startsWith('/')) {
    return ''
  }
  const origin = 'https://portal.invalid'
  try {
    const parsed = new URL(url, origin)
    if (parsed.origin !== origin) {
      return ''
    }
    return parsed.pathname + parsed.search + parsed.hash
  } catch {
    return ''
  }
}

export function portalHref(path: string): string {
  return path.startsWith('/') ? '/demo/record?path=' + encodeURIComponent(path) : ''
}

export function linkHref(cell: WidgetLink): string {
  return portalHref(safeUrl(cell.url) || recordPath(cell.entityTypeId, cell.id))
}

export function cellText(cell: unknown): string {
  if (cell && typeof cell === 'object') {
    return textOf((cell as WidgetLink).text)
  }
  return textOf(cell)
}

/** Массив из данных виджета: не-массив — пустой, `null` и не-объекты внутри отбрасываются. */
export function listOf<T = Record<string, unknown>>(value: unknown, max = 50): T[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter(item => item !== null && typeof item === 'object').slice(0, max) as T[]
}

/** Строка из данных виджета: только примитивы, без `null`. */
export function textOf(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

export function amount(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  const match = /^\d+(?:[.,]\d+)?/.exec(String(value ?? '').replace(/[\s\u00a0]+/g, ''))
  return match ? Number(match[0].replace(',', '.')) : null
}

/** Доля a от b в целых процентах; нет числа или b = 0 — null. */
export function percent(a: number | null, b: number | null): number | null {
  return a !== null && b !== null && b > 0 ? Math.round(a / b * 100) : null
}

/** Целое ID > 0 или 0. */
export function intId(value: unknown): number {
  const n = Number(value)
  return n > 0 && n < 1e12 && Math.floor(n) === n ? n : 0
}

/** Номер телефона: цифры и ведущий «+», 5–20 цифр; иначе ''. */
export function phoneOf(value: unknown): string {
  const raw = textOf(value).slice(0, 40)
  const digits = raw.replace(/\D+/g, '')
  if (digits.length < 5 || digits.length > 20) {
    return ''
  }
  return (raw.startsWith('+') ? '+' : '') + digits
}

/** Число без разрядов («104750», «47099.26») → «104 750», «47 099,26»; не число — как есть. */
export function groupDigits(text: string): string {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(text.trim())
  if (!match) {
    return text
  }
  return match[1]!.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (match[2] ? `,${match[2]}` : '')
}

/** Значение с единицей: «5 сделок», «182 000,01 BYN». */
export function amountText(value: unknown, unit?: unknown): string {
  const word = textOf(unit).slice(0, 10)
  return groupDigits(textOf(value).slice(0, 20)) + (word ? ` ${word}` : '')
}

interface StageLike { label?: unknown, value?: unknown, failed?: unknown, fail?: unknown, won?: unknown, success?: unknown, semantics?: unknown, semantic?: unknown }

function semanticsOf(item: StageLike): string {
  return String(item.semantics ?? item.semantic ?? '').toLowerCase()
}

/** Стадия-провал: признак из данных, иначе слово «провал»/«проигр» в названии. */
export function failedStage(item: StageLike): boolean {
  if (item.failed === true || item.fail === true) {
    return true
  }
  const sem = semanticsOf(item)
  if (['f', 'fail', 'failure', 'failed'].includes(sem)) {
    return true
  }
  if (['p', 's', 'success'].includes(sem)) {
    return false
  }
  return /провал|проигр/i.test(textOf(item.label).slice(0, 60))
}

/** Стадия-успех: признак из данных, иначе слово «успешн»/«выигр» в названии. */
export function wonStage(item: StageLike): boolean {
  if (item.won === true || item.success === true) {
    return true
  }
  const sem = semanticsOf(item)
  if (['s', 'success', 'won'].includes(sem)) {
    return true
  }
  if (['p', 'f', 'fail', 'failure', 'failed'].includes(sem)) {
    return false
  }
  return /успешн|выигр/i.test(textOf(item.label).slice(0, 60))
}

/** Числа по стадиям не растут сверху вниз — это воронка, и процент между стадиями имеет смысл (null ряд не рвёт). */
export function shrinking(values: Array<number | null>): boolean {
  let previous: number | null = null
  return values.every((v) => {
    if (v === null) {
      return true
    }
    const ok = previous === null || v <= previous
    previous = v
    return ok
  })
}

export interface FunnelRow { label: string, value: string, width: number, step: number | null, total: number | null, showConv: boolean }
export interface FunnelModel {
  rows: FunnelRow[]
  won: Array<{ label: string, value: string }>
  lost: Array<{ label: string, value: string }>
  sum: string
}

/** Воронка: рабочие стадии, успех и провалы — отдельными строками; конверсия — только у настоящей воронки. */
export function funnelModel(data: { items?: unknown, unit?: unknown }): FunnelModel {
  const all = listOf<StageLike>(data.items).filter(item => item && typeof item === 'object')
  const items = all.filter(item => !failedStage(item) && !wonStage(item))
  const won = all.filter(item => !failedStage(item) && wonStage(item))
  const lost = all.filter(failedStage)
  const nums = items.map(item => amount(item.value))
  const max = Math.max(0, ...nums.map(n => n ?? 0))
  const first = nums.length ? nums[0]! : 0
  const converting = shrinking(nums)
  const show = (item: StageLike) => ({ label: textOf(item.label).slice(0, 60), value: amount(item.value) === null ? '—' : amountText(item.value, data.unit) })
  const rows: FunnelRow[] = items.map((item, index) => {
    const value = nums[index]!
    const shown = show(item)
    return {
      ...shown,
      width: 40 + (max > 0 && value !== null ? Math.round(value / max * 60) : 0),
      step: index > 0 ? percent(value, nums[index - 1]!) : null,
      total: index > 1 ? percent(value, first) : null,
      showConv: index > 0 && converting
    }
  })
  const sumOf = (list: StageLike[]) => list.reduce((acc, item) => acc + (amount(item.value) ?? 0), 0)
  const wonSum = sumOf(won)
  const closed = wonSum + sumOf(lost)
  let sum = ''
  if (won.length && closed > 0) {
    sum = `Успешно закрыто: ${Math.round(wonSum / closed * 100)}% (${wonSum} из ${closed})`
  } else if (!won.length && items.length > 1 && converting) {
    const overall = percent(nums[nums.length - 1]!, first)
    sum = overall !== null ? `Итоговая конверсия: ${overall}%` : ''
  }
  return { rows, won: won.map(show), lost: lost.map(show), sum }
}

/** Зона оценки: до 50% — плохо, до 80% — средне, дальше хорошо. */
export function scoreZone(share: number): 'bad' | 'mid' | 'good' {
  return share < 0.5 ? 'bad' : share < 0.8 ? 'mid' : 'good'
}

/** Подпись типа события в «Сегодня». */
export const TODAY_KINDS: Record<string, string> = { task: 'Задача', call: 'Звонок', meeting: 'Встреча', deal: 'Сделка', lead: 'Лид', email: 'Письмо', chat: 'Чат', booking: 'Запись', birthday: 'День рождения' }

/** Карточка задачи в портале: путь `/company/personal/user/0/…` портал сам ведёт к текущему сотруднику; нет ID — ''. */
export function taskHref(id: unknown): string {
  const n = intId(id)
  return n ? portalHref(`/company/personal/user/0/tasks/task/view/${n}/`) : ''
}

function rawList(value: unknown, max: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : []
}

/** Модель линейного/столбчатого графика: подписи оси и до 6 рядов; ряд без чисел отбрасывается. */
export function chartModel(data: { labels?: unknown, series?: unknown }): { rows: Array<Record<string, string | number>>, categories: Array<{ key: string, label: string }> } {
  const labels = rawList(data.labels, 60).map(label => textOf(label).slice(0, 40))
  const series = listOf<{ name?: unknown, values?: unknown }>(data.series, 6)
    .map((item, index) => ({ key: `s${index}`, label: textOf(item.name).slice(0, 40) || `Ряд ${index + 1}`, values: rawList(item.values, 60).map(v => (typeof v === 'number' && Number.isFinite(v) ? v : amount(v))) }))
    .filter(item => item.values.some(v => v !== null))
  const rows = labels.map((label, i) => {
    const row: Record<string, string | number> = { label: label || String(i + 1) }
    for (const item of series) {
      const v = item.values[i]
      if (typeof v === 'number') {
        row[item.key] = v
      }
    }
    return row
  })
  return { rows: series.length ? rows : [], categories: series.map(item => ({ key: item.key, label: item.label })) }
}

/** Модель кольцевой диаграммы: строки с долей в процентах; нулевые и без числа отбрасываются. */
export function donutModel(data: { items?: unknown }): { rows: Array<{ label: string, value: number, share: number }> } {
  const items = listOf<{ label?: unknown, value?: unknown }>(data.items, 12)
    .map(item => ({ label: textOf(item.label).slice(0, 40), value: amount(item.value) }))
    .filter((item): item is { label: string, value: number } => item.value !== null && item.value > 0)
  const total = items.reduce((sum, item) => sum + item.value, 0)
  return { rows: items.map(item => ({ ...item, share: total > 0 ? Math.round(item.value / total * 100) : 0 })) }
}

// ---- расписание, записи, свободное время, курс ----

/** «ЧЧ:ММ» → минуты от начала дня; мусор — null. */
export function minutesOf(value: unknown): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(textOf(value).slice(0, 5))
  if (!m) {
    return null
  }
  const total = Number(m[1]) * 60 + Number(m[2])
  return Number(m[1]) <= 24 && Number(m[2]) < 60 && total <= 1440 ? total : null
}

/** «ЧЧ:ММ» или «ГГГГ-ММ-ДД ЧЧ:ММ» → «ЧЧ:ММ»; мусор — ''. */
export function clockOf(value: unknown): string {
  const m = /(?:^|[ T])(\d{1,2}:\d{2})(?::\d{2})?$/.exec(textOf(value).slice(0, 25))
  return m && minutesOf(m[1]) !== null ? (m[1]!.length === 4 ? '0' : '') + m[1] : ''
}

/** «2026-12-02» → «02.12.2026»; остальное — как есть. */
export function dateText(value: unknown, max = 40): string {
  const text = textOf(value).slice(0, max)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : text
}

/** Раскладка дня: пересекающиеся события делят ширину на колонки. Вход — минуты, выход — тот же порядок с col и cols. */
export function layoutDay(events: Array<{ from: number, to: number }>): Array<{ col: number, cols: number }> {
  const order = events.map((_, i) => i).sort((a, b) => (events[a]!.from - events[b]!.from) || (events[b]!.to - events[a]!.to) || a - b)
  const out = events.map(() => ({ col: 0, cols: 1 }))
  let group: number[] = []
  let ends: number[] = []
  let groupEnd = -1
  const close = () => {
    group.forEach((i) => {
      out[i]!.cols = ends.length
    })
    group = []
    ends = []
  }
  for (const i of order) {
    const e = events[i]!
    if (group.length && e.from >= groupEnd) {
      close()
      groupEnd = -1
    }
    let col = 0
    while (col < ends.length && ends[col]! > e.from) {
      col++
    }
    ends[col] = e.to
    out[i]!.col = col
    group.push(i)
    groupEnd = Math.max(groupEnd, e.to)
  }
  close()
  return out
}

/** Ресурс записи: строка или список имён. */
export function resourceOf(item: { resources?: unknown, resource?: unknown }): string {
  if (Array.isArray(item.resources)) {
    return item.resources.slice(0, 3).map(r => textOf(r).slice(0, 40)).filter(Boolean).join(', ').slice(0, 60)
  }
  return textOf(item.resource).slice(0, 60)
}

/** Клиент записи: строки client/phone модели или первый из clients (контакт важнее компании); скрытый — без имени и телефона. */
export function bookingClient(item: Record<string, unknown>) {
  const all = listOf<Record<string, unknown>>(item.clients, 20)
  const first = all.find(c => c.type === 'contact') ?? all[0] ?? null
  const hidden = item.clientHidden === true || (!!first && first.hidden === true)
  return {
    more: all.length > 1 ? all.length - 1 : (item.clientsMore ? 1 : 0),
    truncated: item.clientTruncated === true || (!!first && first.truncated === true),
    name: hidden ? '' : (textOf(item.client).slice(0, 80) || (first ? textOf(first.name).slice(0, 80) : '')),
    phone: hidden ? '' : (phoneOf(item.phone) || (first ? phoneOf(first.phone) : '')),
    hidden,
    error: !hidden && !!textOf(item.clientsError).slice(0, 40)
  }
}

/** Запись на приём в модуле booking; нет ID — ''. */
export function bookingHref(id: unknown): string {
  const n = intId(id)
  return n ? portalHref(`/booking/detail/${n}/`) : ''
}

/** Событие календаря сотрудника; нет ID — ''. */
export function eventHref(id: unknown): string {
  const n = intId(id)
  return n ? portalHref(`/company/personal/user/0/calendar/?EVENT_ID=${n}`) : ''
}

/** Код валюты: три латинские буквы; иначе ''. */
export function currencyOf(value: unknown): string {
  const code = textOf(value).trim().toUpperCase()
  return /^[A-Z]{3}$/.test(code) ? code : ''
}

/** Сумма для строки курса: число с разрядами; не число — ''. */
export function moneyText(value: unknown): string {
  const text = typeof value === 'number' ? (Number.isFinite(value) ? String(value) : '') : textOf(value).replace(/[\s\u00a0]+/g, '')
  return /^-?\d+(?:[.,]\d+)?$/.test(text) ? (text.startsWith('-') ? '-' : '') + groupDigits(text.replace(/^-/, '')) : ''
}

/** Сумма числом для Excel и счёта: без разрядов, запятая вместо точки. */
export function plainMoney(value: unknown): string {
  const text = typeof value === 'number' ? String(value) : textOf(value).replace(/[\s\u00a0]+/g, '')
  return /^-?\d+(?:[.,]\d+)?$/.test(text) ? text.replace('.', ',') : ''
}
