[Карта проекта](docs/project-map.md)

# Chat · Bitrix24 UI

Чат с ИИ на Nuxt и Bitrix24 UI — шаблон для команд, которым нужен свой чат с потоковыми ответами, историей диалогов и подключением модели на сервере.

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

[Chat Vue](https://chat-vue.templates.bx-shef.by/) · [Библиотека Bitrix24 UI](https://github.com/bx-shef/b24-ui) · [JS SDK](https://github.com/bx-shef/b24-js-sdk) · [Иконки](https://github.com/bx-shef/b24-icons)

Создание диалогов в открытом демо ограничено 40 на посетителя и 600 на стенд за час. Лимит генерации отдельный. Счётчик действует на один серверный процесс и сбрасывается при перезапуске. При превышении API возвращает HTTP 429 с Retry-After.

## Учебные сценарии чата

Откройте «Сценарии и виджеты чата» на стартовой странице.
В списке «Сценарий» доступен каждый из 21 виджета, включая графики, CRM-карточки,
задачи, расписание, запись, черновик письма и обращение в поддержку. Выберите
сценарий и нажмите «Отправить пример». Отдельные примеры показывают уточнение,
подтверждение, разметку Markdown, ход выполнения, голос и вложения.
Подсказки в ответах заполняют поле ввода для следующего запроса.

Сценарии используют учебные данные и поток POST /api/demo/stream.
Локальные файлы и записи с микрофона остаются в браузере. Демонстрационная
расшифровка использует готовую реплику. Локальная диктовка зависит от поддержки
распознавания и установленного русского пакета браузера. Подтверждение меняет состояние
учебной карточки в текущей беседе. Реальные CRM-записи не меняются,
настройка AI-провайдера для галереи не требуется.

[Опубликованный шаблон](https://chat.templates.bx-shef.by/) ·
[Задача #29](https://github.com/bx-shef/b24-ui-template-chat/issues/29) ·
[Компоненты Bitrix24 UI #648](https://github.com/bx-shef/b24-ui/issues/648) ·
[Исходный Cowork, ревизия 180e45c7](https://github.com/bx-shef/toolsai-assistant/tree/180e45c77732abf1d08c9e45a00939ee6ec87bf1)

## Дополнительные переменные сервера

- Для постоянных сессий и CSRF задайте разные случайные секреты `NUXT_APP_SECRET` и `NUXT_CSURF_ENCRYPT_SECRET`. Команды генерации приведены в `.env.example`.
- Для входа через GitHub нужны `NUXT_OAUTH_GITHUB_CLIENT_ID` и `NUXT_OAUTH_GITHUB_CLIENT_SECRET`. Для диктовки и провайдера Gateway используется `AI_GATEWAY_API_KEY`.
- Лимиты вложений в байтах задают `CHAT_UPLOAD_TOTAL_BYTES` для всего хранилища и `CHAT_UPLOAD_OWNER_BYTES` для одного владельца.
- `CHAT_PUBLIC_ACCESS=1` открывает доступ без кода. До включения ограничьте расходы у провайдера. `CHAT_LIMIT_VISITOR_PER_HOUR` задаёт число ответов на посетителя в час, `CHAT_LIMIT_STAND_PER_DAY` — суточный предел на весь сервер.
- `CHAT_LIMIT_PROMPT_CHARS` ограничивает длину запроса, `CHAT_LIMIT_CHAT_MESSAGES` — число сообщений в диалоге, `CHAT_LIMIT_OUTPUT_TOKENS` — объём ответа в токенах, `CHAT_LIMIT_MODEL_TIMEOUT_MS` — время ожидания в миллисекундах.
