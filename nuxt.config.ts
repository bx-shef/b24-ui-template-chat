const title = 'Чат с ИИ · Bitrix24 UI'
const description = 'Чат на Nuxt и компонентах Bitrix24 UI. Задавайте вопросы, прикладывайте файлы и делитесь перепиской.'

export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt', '@comark/vue', 'nuxt-auth-utils', 'nuxt-csurf'],
  icon: { clientBundle: { icons: ['lucide:cloud-sun', 'lucide:cloud-rain', 'lucide:cloud-fog', 'lucide:droplets', 'lucide:wind', 'lucide:file-spreadsheet', 'logos:unjs', 'logos:vueuse', 'logos:tailwindcss-icon'] } },
  csurf: { methodsToProtect: ['POST', 'PUT', 'PATCH', 'DELETE'] },
  icon: {
    fallbackToApi: false,
    clientBundle: {
      icons: [
        'lucide:cloud-fog', 'lucide:cloud-rain', 'lucide:cloud-sun', 'lucide:droplets', 'lucide:wind',
        'lucide:file-spreadsheet', 'logos:unjs', 'logos:vueuse', 'logos:tailwindcss-icon',
        'simple-icons:anthropic', 'simple-icons:openai'
      ]
    }
  },
  css: ['~/main.css'],
  experimental: { viewTransition: true },
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title,
      meta: [
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Bitrix24 UI' },
        { property: 'og:url', content: 'https://chat.templates.bx-shef.by/' },
        { property: 'og:image', content: 'https://chat.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [{
        type: 'application/ld+json',
        textContent: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'WebSite', name: title,
          description, url: 'https://chat.templates.bx-shef.by/', inLanguage: 'ru'
        })
      }]
    }
  },
  routeRules: {
    '/chat/**': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
    '/share': { headers: { 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow, noarchive' } }
  }
})
