import { ref } from 'vue'
import type { Router } from 'vue-router'
import build from '../../template-build.json'
import { isSnapshotPath } from './sharedSnapshot'

export { build }
export const analyticsEnabled = ref(false)
export const hasAnalytics = Boolean(build.ga4 || build.metrika)
const preference = 'template:anonymous-analytics'
const events = new Set(
  'template_open demo_lesson_flow_complete intake_check_complete prompt_preset_selected response_copied lesson_slot_selected inbox_thread_open order_open stage_filter job_open calendar_view_change appointment_saved editor_command draft_saved docs_search checklist_change article_source_open article_open next_article project_view demo_measure_request offer_segment_change select_package demo_lead_submit dispatch_stage_select pricing_cycle_change plan_select demo_signup_complete form_start'.split(
    ' '
  )
)
const routes = new Set(
  '/offers /pricing /customers /inbox /settings /settings/notifications /settings/members /settings/security /login /signup /blog /docs /changelog'.split(
    ' '
  )
)

function publicPath(path: string) {
  path = path.toLowerCase().replace(/\/$/, '') || '/'
  if (path === '/' || path === '/mock-first') return '/'
  if (routes.has(path)) return path
  const group = path.split('/')[1] || ''
  if (['day', 'week', 'month', 'year', 'chat', 'guide', 'docs', 'blog'].includes(group))
    return '/' + group
  return '/other'
}

let frame: HTMLIFrameElement | undefined
let port: MessagePort | undefined
let path = '/'
let hasConsent = false
let snapshotPage = false
type Metric = { type: 'template-metric'; name: string; path: string }
let pending: Metric[] = []

function send(name: string) {
  if (!analyticsEnabled.value || !frame) return
  const message: Metric = { type: 'template-metric', name, path }
  if (port) port.postMessage(message)
  else pending.push(message)
}

function applyPreference(enabled: boolean) {
  analyticsEnabled.value = enabled && hasAnalytics && !snapshotPage
  frame?.remove()
  frame = undefined
  port?.close()
  port = undefined
  pending = []
  if (!analyticsEnabled.value) return
  frame = document.createElement('iframe')
  frame.sandbox.add('allow-scripts')
  frame.hidden = true
  frame.title = 'Анонимная статистика демо'
  frame.referrerPolicy = 'no-referrer'
  frame.src = '/template-metrics.html'
  document.body.append(frame)
  send('page_view')
}

export function toggleAnalytics() {
  hasConsent = !hasConsent
  try {
    localStorage.setItem(preference, hasConsent ? 'on' : 'off')
  } catch {
    /* Private browsing */
  }
  applyPreference(hasConsent)
}

export function installTemplateRuntime(router: Router) {
  path = publicPath(router.currentRoute.value.path)
  snapshotPage = isSnapshotPath(router.currentRoute.value.path)
  window.addEventListener('message', (event) => {
    if (
      event.origin !== 'null' || port ||
      !frame ||
      event.source !== frame.contentWindow ||
      event.data !== 'template-ready'
    )
      return
    const channel = new MessageChannel()
    port = channel.port1
    frame.contentWindow?.postMessage(
      {
        type: 'template-init',
        ga4: build.ga4,
        metrika: build.metrika,
        template: build.template,
        sha: build.sha
      },
      '*',
      [channel.port2]
    )
    for (const message of pending) port.postMessage(message)
    pending = []
  })
  document.addEventListener('template-action', (event) => {
    const name = (event as CustomEvent).detail?.name
    if (events.has(name)) send(name)
  })
  router.afterEach((to, _from, failure) => {
    if (failure) return
    const next = publicPath(to.path)
    const nextSnapshotPage = isSnapshotPath(to.path)
    if (nextSnapshotPage !== snapshotPage) {
      path = next
      snapshotPage = nextSnapshotPage
      applyPreference(hasConsent)
      return
    }
    if (next === path) return
    path = next
    send('page_view')
  })
  try {
    hasConsent = localStorage.getItem(preference) === 'on'
    applyPreference(hasConsent)
  } catch {
    /* Storage unavailable */
  }
}
