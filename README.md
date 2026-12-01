<p align="center">
  <a href="https://chat.templates.bx-shef.by/"><img src="screenshots/readme-cover.webp" alt="Стол сервиса · Помощник оператора доставки. Скриншот демо на Nuxt." width="100%"></a>
</p>

<p align="center">
  <a href="https://b24-ui.bx-shef.by/"><img src="https://img.shields.io/badge/BX--SHEF-B24%20UI-4B3CD0?style=flat&amp;labelColor=121118" alt="BX-SHEF B24 UI"></a>
  <img src="https://img.shields.io/badge/Nuxt-4-4B3CD0?style=flat&amp;labelColor=121118" alt="Nuxt 4">
  <img src="https://img.shields.io/badge/Node.js-24-4B3CD0?style=flat&amp;labelColor=121118" alt="Node.js 24">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/bx-shef/b24-ui-template-chat?style=flat&amp;labelColor=121118&amp;color=4B3CD0" alt="Лицензия MIT"></a>
</p>

# Стол сервиса · Помощник оператора доставки

Разберите задержку посылки, перенос доставки или повреждение заказа по готовым сценариям контакт-центра.

[Открыть демо](https://chat.templates.bx-shef.by/) · [Возможность Битрикс24: Контакт-центр](https://www.bitrix24.ru/features/crm/contact-center/)

## Что умеет

Выберите «Задержка посылки». Помощник покажет план действий для оператора и текст для клиента. Нажмите «Скопировать ответ клиенту». В настройках демо можно воспроизвести ошибку и повторить запрос. Поиск, переименование и удаление доступны в истории диалогов текущей вкладки.

## Быстрый старт

Для запуска нужны Node.js 24, npm и Nuxt. Шаблон использует серверный рендеринг. Версии компонентов Bitrix24 UI указаны в [package.json](package.json).

Демо работает с локальными данными. Для запуска не нужны токены, портал или персональные данные.

```sh
git clone https://github.com/bx-shef/b24-ui-template-chat.git
cd b24-ui-template-chat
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

[Скриншот на компьютере](screenshots/desktop.png) · [Мобильный экран](screenshots/mobile.png) · [Описание для поисковых ассистентов](https://chat.templates.bx-shef.by/llms.txt)

## Документация и AI

- [Документация и MCP Bitrix24 UI](https://b24-ui.bx-shef.by/docs/getting-started/ai/mcp/)
- [Skills Bitrix24 UI](https://b24-ui.bx-shef.by/docs/getting-started/ai/skills/)
- [Документация и MCP Bitrix24 JS SDK](https://b24-js-sdk.bx-shef.by/docs/getting-started/ai/mcp/)
- [Каталог иконок bx24](https://b24-icons.bx-shef.by/)

Создайте свой репозиторий на основе шаблона и откройте его в AI-агенте. Начать можно с такого запроса.

> Изучи страницы и компоненты шаблона и используй документацию Bitrix24 UI. Адаптируй локальный сценарий под мою задачу и сохрани запуск с демонстрационными данными. Проверь изменения командами `npm run lint`, `npm run typecheck` и `npm run build`.

Подключайте JS SDK после проверки демо, если проекту нужен REST API реального портала.

## Источники и другие примеры

[Исходный шаблон](https://github.com/nuxt-ui-templates/chat/tree/5ea0394a891e1f467e0664b2373187ae432a2a32)

[Классная комната](https://starter.templates.bx-shef.by/) · [Дело и слово](https://starter-vue.templates.bx-shef.by/) · [Лавка заказов](https://dashboard.templates.bx-shef.by/) · [Контур мебели](https://dashboard-vue.templates.bx-shef.by/) · [Смена](https://docs.templates.bx-shef.by/) · [Форма дерева](https://landing.templates.bx-shef.by/) · [Маршрут](https://saas.templates.bx-shef.by/) · [Методическая](https://chat-vue.templates.bx-shef.by/) · [Бригада](https://calendar.templates.bx-shef.by/) · [Практика](https://editor.templates.bx-shef.by/)

[Каталог шаблонов Bitrix24 UI](https://b24-ui.bx-shef.by/templates/) · [Chat на Vue + Vite](https://github.com/bx-shef/b24-ui-template-chat-vue)

## Сборка и статистика

Меню «О шаблоне» ведёт в каталог и к запуску GitHub Actions, собравшему образ. В самостоятельной копии значения берутся из `template-build.json`. В каталоге staging CI формирует этот файл перед сборкой.

Публичные идентификаторы счётчиков задаются переменными GitHub Actions `TEMPLATES_GA4_ID` и `TEMPLATES_METRIKA_ID`. В локальной копии им соответствуют поля `ga4` и `metrika` в `template-build.json`. Пустые значения отключают интеграции. Посетитель может включить сбор событий и отозвать согласие в меню «О шаблоне». Счётчики получают тип маршрута и название действия. Поля форм, текст документов, параметры URL и идентификаторы диалогов исключены.

## Участие в разработке

[Сообщить об ошибке или предложить изменение](https://github.com/bx-shef/b24-ui-template-chat/issues)

## Лицензия

[MIT](LICENSE). Условия исходных проектов и атрибуция сохраняются.

---

<!-- bx-shef-family:start -->
## Другие проекты семейства

| Проект | Назначение |
| --- | --- |
| [Bitrix24 UI](https://b24-ui.bx-shef.by/) | Компоненты Nuxt и Vue для приложений Битрикс24. |
| [Bitrix24 JS SDK](https://b24-js-sdk.bx-shef.by/) | Клиенты JavaScript и TypeScript для REST API Битрикс24. |
| [Иконки bx24](https://b24-icons.bx-shef.by/) | Коллекция иконок Битрикс24 для Iconify. |
<!-- bx-shef-family:end -->
