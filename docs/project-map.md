# Карта проекта Chat

Последняя сверка — 2026-12-29.

## Основной сценарий

Чат с потоковыми ответами и историей диалогов. Введите вопрос на стартовом экране. Проверьте доступность отправки. На локальной сборке с настроенной моделью отправьте вопрос, дождитесь ответа и откройте переписку из истории после перезагрузки.

[Оригинал Nuxt UI для сравнения](https://github.com/nuxt-ui-templates/chat/tree/5ea0394a891e1f467e0664b2373187ae432a2a32) · [Публичное демо](https://chat.templates.bx-shef.by/) · [Браузерная проверка](../tests/browser.cjs)

[Галерея /demo](../app/pages/demo/index.vue) использует [учебный SSE](../server/api/demo/stream.post.ts) и [локальные примеры](../shared/demo/widgets.json). Проверка 21 виджета, восстановления и голосовых сценариев выполняется через [Chromium](../tests/demo-browser.cjs) без доступа к модели или порталу.

## Архитектура и зависимости

Nuxt. [Маршруты](../app/pages/) и [компоненты](../app/components/) отвечают за интерфейс. [Состояние и обработчики](../app/composables/). [Серверные обработчики](../server/). [Статические файлы](../public/).

Используются `@bxshefby/b24ui-nuxt@3.2.0` и `@bxshefby/icons-json@0.7.2`. [Команды и зависимости](../package.json) · [Зафиксированные версии](../package-lock.json)

## Запуск и проверка

Потребуются Node.js 24 и npm. Для ответа модели настройте локальное окружение по [образцу](../.env.example) и [инструкции](../README.md). Параметры CHAT_PROVIDER, CHAT_MODEL и CHAT_API_KEY задаются на сервере. Не коммитьте ключи. Запросы к реальному провайдеру могут быть платными. Для проверки без внешних запросов используйте тесты с тестовым провайдером.

В корне проекта выполните `npm ci`, затем `npm run dev`. Откройте адрес из терминала. Повторите основной сценарий при ширине 390 и 1440 px в обеих темах, проверьте фокус при работе с клавиатурой.

Остановите сервер разработки. Перед PR выполните проверки по порядку.

```sh
npm run lint
npm run typecheck
npm run build
npm run test
npm run test:integration
```

Для просмотра сборки используйте `node --env-file=.env .output/server/index.mjs`. Настройка браузера и запуск тестов описаны в [CI](../.github/workflows/verify.yml).

## Работа с репозиторием и выкладка

Создайте ветку от актуальной `main`. Следуйте [правилам проекта](../AGENTS.md), приложите результаты проверки к PR. После ревью и успешного CI изменения попадают в `main`.

[Template images](https://github.com/bx-shef/b24-ui/actions/workflows/template-images.yml) собирает демо из `main` по [каталогу](https://github.com/bx-shef/b24-ui/blob/main/docs/content/templates.yml). Сборка заменяет [локальную заготовку](../template-build.json). В [манифесте стенда](https://chat.templates.bx-shef.by/template-build.json) сравните `sourceSha` с [последним коммитом](https://github.com/bx-shef/b24-ui-template-chat/commits/main/). Поле `runId` указывает на запуск сборки в b24-ui. При расхождении проверьте [порядок выкладки](https://github.com/bx-shef/b24-ui/blob/main/deploy/templates/README.md). Обновлять SHA вручную не требуется.

## Открытые задачи

[Текущие задачи шаблона](https://github.com/bx-shef/b24-ui-template-chat/issues?q=is%3Aissue+is%3Aopen) · [Открытые задачи библиотеки](https://github.com/bx-shef/b24-ui/issues?q=is%3Aissue+is%3Aopen)
