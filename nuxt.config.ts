export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'Chat · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Отправка сообщений и локальный ответ по фиксированному правилу.' },
        { property: 'og:title', content: 'Chat · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Отправка сообщений и локальный ответ по фиксированному правилу.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
