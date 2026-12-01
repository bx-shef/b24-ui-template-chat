// Isolate provider scripts from editable documents, chat messages and form fields.
;(() => {
  if (window.parent === window) return
  let config
  function load(src) {
    const script = document.createElement('script')
    script.async = true
    script.src = src
    document.head.append(script)
  }
  function gtag() {
    window.dataLayer.push(arguments)
  }
  window.addEventListener('message', ({ origin, source, data, ports }) => {
    if (origin !== new URL(document.URL).origin || source !== parent || !data) return
    if (data.type === 'template-init' && !config && ports.length === 1) {
      ports[0].onmessage = ({ data }) => record(data)
      config = data
      if (/^G-[A-Z0-9]+$/.test(config.ga4)) {
        window.dataLayer = []
        gtag('js', new Date())
        gtag('config', config.ga4, { send_page_view: false, allow_google_signals: false })
        load('https://www.googletagmanager.com/gtag/js?id=' + config.ga4)
      }
      if (/^[1-9][0-9]*$/.test(config.metrika)) {
        window.ym = function () {
          ;(window.ym.a ||= []).push(arguments)
        }
        window.ym.l = Date.now()
        window.ym(config.metrika, 'init', {
          defer: true,
          webvisor: false,
          clickmap: false,
          trackLinks: false
        })
        load('https://mc.yandex.ru/metrika/tag.js')
      }
      return
    }
  })
  function record(data) {
    if (!config || data.type !== 'template-metric') return
    const url = new URL(document.URL).origin + data.path
    const params = {
      template_id: config.template,
      build_sha: config.sha,
      page_location: url,
      page_title: config.template + data.path
    }
    if (window.dataLayer) gtag('event', data.name, params)
    if (window.ym) {
      if (data.name === 'page_view')
        window.ym(config.metrika, 'hit', url, { title: params.page_title, params })
      else window.ym(config.metrika, 'reachGoal', data.name, params)
    }
  }
  parent.postMessage('template-ready', new URL(document.URL).origin)
})()
