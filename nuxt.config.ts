export default defineNuxtConfig({
  runtimeConfig: { gatewayKey: '', operatorToken: '', gatewayModel: 'openai/gpt-4.1-mini' },
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Помощник оператора доставки · Стол сервиса',
      meta: [
        {
          name: 'description',
          content: 'Введите обращение в свободной форме, уточните детали и подготовьте ответ клиенту.'
        },
        { property: 'og:title', content: 'Помощник оператора доставки · Стол сервиса' },
        {
          property: 'og:description',
          content: 'Введите обращение в свободной форме, уточните детали и подготовьте ответ клиенту.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Стол сервиса' },
        { property: 'og:image', content: 'https://chat.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Помощник оператора доставки — Служба доставки' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Помощник оператора доставки · Стол сервиса", "url": "https://chat.templates.bx-shef.by/", "description": "Введите обращение в свободной форме, уточните детали и подготовьте ответ клиенту.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  routeRules: {
    '/share': {
      headers: {
        'referrer-policy': 'no-referrer',
        'x-robots-tag': 'noindex, nofollow, noarchive'
      }
    }
  },
  css: ['~/main.css']
})
