# Сервер чата в Docker

Один процесс Nuxt обслуживает страницу, API и поток ответов. SQLite хранит чаты, оценки, права на просмотр и загруженные файлы. Приложение применяет SQL-миграции при первом обращении к базе. Тому контейнера нужен доступ на запись от пользователя Node.

Передайте контейнеру окружение во время запуска. Пример для Docker Compose:

```yaml
services:
  chat:
    image: ghcr.io/bx-shef/b24-ui-template-chat:staging
    env_file: ./chat.env
    environment:
      CHAT_DATA_DIR: /app/data
    volumes:
      - chat-data:/app/data
volumes:
  chat-data:
```

Скопируйте `.env.example` в `chat.env`. Для OpenAI задайте `CHAT_PROVIDER=openai`, `CHAT_MODEL` и `CHAT_API_KEY`. Для DeepSeek используйте `CHAT_PROVIDER=deepseek` и имя модели своего аккаунта. Адаптер OpenAI использует Responses API, а адаптер DeepSeek поддерживает поток текста и рассуждений. Для другого сервера с протоколом Chat Completions задайте `CHAT_PROVIDER=compatible`, `CHAT_BASE_URL` с префиксом API, `CHAT_MODEL` и `CHAT_API_KEY`. BitrixGPT можно подключить этим способом через шлюз с поддержкой этого протокола.

Установите `CHAT_OPERATOR_TOKEN` и передайте код тем, кому разрешено расходовать баланс. Ключ провайдера остаётся на сервере. Без подключения можно пользоваться навигацией и сохранёнными чатами. При выборе провайдера проверьте его ограничения по изображениям, PDF, вызову инструментов и веб-поиску.

Для самостоятельного запуска задайте постоянный `NUXT_APP_SECRET` (например, `openssl rand -base64 32`) и `NUXT_CSURF_ENCRYPT_SECRET` (ровно 32 символа, `openssl rand -hex 16`). Сохраняйте эти значения между перезапусками, чтобы сохранялся доступ по существующим cookie. Локально на Node.js 24 выполните `npm ci` и `npm run dev`. После `npm run build` запустите `node --env-file=chat.env .output/server/index.mjs`. В рабочем окружении используйте HTTPS.

История приватна по умолчанию. Ссылка на публичный разговор даёт доступ для чтения до тех пор, пока владелец снова не выберет приватный режим. Вход через GitHub доступен при настройке OAuth. Для диктовки из исходного шаблона отдельно задаётся `AI_GATEWAY_API_KEY`.
