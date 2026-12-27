# Chat · Битрикс24 UI

Чат с ИИ на Nuxt и Битрикс24 UI — шаблон для команд, которым нужен свой чат с потоковыми ответами, историей диалогов и подключением модели на сервере.

[![Chat — готовый шаблон приложения](screenshots/readme-cover.webp)](https://chat.templates.bx-shef.by/)

![Nuxt](https://img.shields.io/badge/Nuxt-TypeScript-4B3CD0) ![Node.js](https://img.shields.io/badge/Node.js-24-4B3CD0) [![MIT](https://img.shields.io/badge/license-MIT-4B3CD0)](LICENSE)

[Каталог шаблонов](https://b24-ui.bx-shef.by/templates/) · [Открыть демо](https://chat.templates.bx-shef.by/) · [Мобильный экран](screenshots/mobile.png) · [Архитектура, MCP, Skills и промпт для адаптации](AGENTS.md) · [Исходный шаблон](https://github.com/nuxt-ui-templates/chat/tree/5ea0394a891e1f467e0664b2373187ae432a2a32)

```sh
git clone --branch main https://github.com/bx-shef/b24-ui-template-chat.git
cd b24-ui-template-chat
npm ci
npm run dev
```

[Переменные сервера](.env.example). Передайте секреты через окружение процесса или Docker при запуске. 

Приложение Nuxt для диалога с ИИ. В основе — страницы, боковая панель, поле сообщения и потоковый диалог из шаблона Chat Nuxt UI. Интерфейс переведён на русский язык и использует компоненты B24. [Открыть чат](https://chat.templates.bx-shef.by/) · [Исходная ревизия Nuxt UI](https://github.com/nuxt-ui-templates/chat/tree/5ea0394a891e1f467e0664b2373187ae432a2a32)

![Главная страница чата](screenshots/desktop.png)

Введите вопрос в поле нового чата и отправьте его. Ответ появляется по мере генерации. Диалог можно продолжить, найти в боковой панели, переименовать или открыть для чтения по ссылке. История хранится на сервере в SQLite. Для отправки сообщений требуется подключение к модели.

## Запуск на Node.js 24

Скопируйте `.env.example` в `.env` и задайте параметры провайдера. Переменная `CHAT_PROVIDER` принимает `openai`, `deepseek`, `gateway` и `compatible`. Укажите в `CHAT_API_KEY` секрет провайдера и в `CHAT_MODEL` идентификатор модели своего аккаунта. Дополнительные разрешённые модели перечислите в `CHAT_MODELS` через запятую. Режим `gateway` поддерживает исходные семейства Claude, Gemini и OpenAI через AI Gateway. Для совместимого сервиса укажите базовый адрес API в `CHAT_BASE_URL`. Код `CHAT_OPERATOR_TOKEN` даёт пользователю доступ к расходованию токенов модели. В интерфейсе его можно ввести в настройках подключения.

```sh
npm ci
npm run dev
```

## Docker

Публичное демо собирается из проверенной ветки `main` в образ `ghcr.io/bx-shef/b24-ui-template-chat:staging`. Секреты передаются при запуске. Выделите приложению том для базы, вложений и ключей подписи сеанса.

```sh
docker run -d --name b24-chat --restart unless-stopped \
  --env-file .env -p 127.0.0.1:3000:3000 \
  -e CHAT_DATA_DIR=/app/data -v b24-chat-data:/app/data ghcr.io/bx-shef/b24-ui-template-chat:staging
```

Для существующей установки семейства укажите параметры в файле `chat.env` на хосте Compose. [Сборка и публикация](https://github.com/bx-shef/b24-ui/blob/main/deploy/templates/README.md)

[Возможности провайдеров, вложения и история](SERVER.md)

## Проверка

```sh
npm run lint
npm run typecheck
npm run build
npm run test:integration
node .output/server/index.mjs
```

[Chat Vue](https://chat-vue.templates.bx-shef.by/) · [Библиотека Битрикс24 UI](https://github.com/bx-shef/b24-ui) · [JS SDK](https://github.com/bx-shef/b24-js-sdk) · [Иконки](https://github.com/bx-shef/b24-icons)

Создание диалогов в открытом демо ограничено 40 на посетителя и 600 на стенд за час. Лимит генерации отдельный. Счётчик действует на один серверный процесс и сбрасывается при перезапуске. При превышении API возвращает HTTP 429 с Retry-After.

## Дополнительные переменные сервера

- Для постоянных сессий и CSRF задайте разные случайные секреты `NUXT_APP_SECRET` и `NUXT_CSURF_ENCRYPT_SECRET`. Команды генерации приведены в `.env.example`.
- Для входа через GitHub нужны `NUXT_OAUTH_GITHUB_CLIENT_ID` и `NUXT_OAUTH_GITHUB_CLIENT_SECRET`. Для диктовки и провайдера Gateway используется `AI_GATEWAY_API_KEY`.
- Лимиты вложений в байтах задают `CHAT_UPLOAD_TOTAL_BYTES` для всего хранилища и `CHAT_UPLOAD_OWNER_BYTES` для одного владельца.
- `CHAT_PUBLIC_ACCESS=1` открывает доступ без кода. До включения ограничьте расходы у провайдера. `CHAT_LIMIT_VISITOR_PER_HOUR` задаёт число ответов на посетителя в час, `CHAT_LIMIT_STAND_PER_DAY` — суточный предел на весь сервер.
- `CHAT_LIMIT_PROMPT_CHARS` ограничивает длину запроса, `CHAT_LIMIT_CHAT_MESSAGES` — число сообщений в диалоге, `CHAT_LIMIT_OUTPUT_TOKENS` — объём ответа в токенах, `CHAT_LIMIT_MODEL_TIMEOUT_MS` — время ожидания в миллисекундах.

## Деплой в Битрикс24 Вайбкод

Для шаблона `chat` используйте профиль `catalog`. Добавьте его в корневой `vibecode.json`, сохранив другие профили, и закоммитьте файл. GitHub Action читает конфигурацию из HEAD.

```json
{
  "catalog": {
    "runtime": "node24",
    "directory": "vibe-dist",
    "start": "node server/index.mjs",
    "healthPath": "/"
  }
}
```

На Linux с Node.js 24 выполните `npm ci` и `npm run build`. После сборки запустите [подготовку архива](https://github.com/bx-shef/b24-ui/blob/a16038ebf15ab2c271eec98537de028ca9588b64/deploy/templates/prepare-vibecode.sh) командой `bash scripts/prepare-vibecode.sh`, предварительно сохранив скрипт по этому пути. В корень архива попадает содержимое `vibe-dist`. Из корня архива сервер запускается командой `node server/index.mjs` на порту 3000.

[Скопируйте workflow из Starter](https://github.com/bx-shef/b24-ui-template-starter/blob/343b5c5d4dae949ec00beeef75dd35ca901beb8b/docs/VIBECODE.md#пример-workflow-для-каталога) и включите шаг подготовки после сборки. Сначала проверьте упаковку с выключенным `deploy`. Для отправки в приватное приложение Galaxy укажите VIBE_SERVER_ID и передайте VIBE_API_KEY и полный VIBE_ENV_JSON только защищённому шагу публикации. При обновлении укажите версию снимка в `base`.

Настройте на сервере `CHAT_PROVIDER`, `CHAT_API_KEY`, `CHAT_MODEL`, `CHAT_DATA_DIR`, `NUXT_APP_SECRET`, `NUXT_CSURF_ENCRYPT_SECRET`. Для каталога данных требуется постоянное хранилище с правом записи. Храните ключи в секретах приложения, исключите их из клиентской сборки и логов.

После публикации проверьте `/`. Сохраните упаковку `scripts/package-server.mjs`. Убедитесь, что `/api/model` возвращает JSON. С настроенным провайдером отправьте вопрос и проверьте потоковый ответ.

[Быстрый старт](https://vibecode.bitrix24.tech/docs/quickstart) · [Deploy API](https://vibecode.bitrix24.tech/docs/infra/deploy/deploy) · [Секреты приложения](https://vibecode.bitrix24.tech/docs/applications/app-secrets)
