# Стол сервиса · Помощник оператора доставки

Разберите задержку посылки, перенос доставки или повреждение заказа по готовым сценариям контакт-центра.

[Открыть демо](https://chat.templates.bx-shef.by/) · [Возможность Битрикс24: Контакт-центр](https://www.bitrix24.ru/features/crm/contact-center/)

## Что попробовать

Выберите «Задержка посылки» и отправьте запрос. Будет воспроизведён локальный ответ по сценарию; в настройках можно проверить ошибку и повтор. Переписка сохраняется в sessionStorage текущей вкладки.

Выберите тему доставки и отправьте сообщение. На месте подсказок появится история переписки. Через настройки демо можно проверить повтор ответа после ошибки.

Готовая тема сразу открывает переписку. В боковой панели можно найти диалог или начать новый. В меню текущего диалога доступны переименование и удаление.

## Запуск

Node.js 24, Nuxt с серверным рендерингом, компоненты Bitrix24 UI. Для демо не нужны токены, портал или персональные данные.

```sh
npm ci
npm run dev
```

Проверка перед публикацией:

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

Production-сервер запускается командой `node .output/server/index.mjs`.

## Предпросмотр

![Помощник оператора доставки](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://chat.templates.bx-shef.by/llms.txt)

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/chat/tree/5ea0394a891e1f467e0664b2373187ae432a2a32)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)
