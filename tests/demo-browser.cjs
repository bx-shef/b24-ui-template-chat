const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'
const widgets = Object.keys(require('../shared/demo/widgets.json'))
assert.equal(widgets.length, 21)

async function verify(browser, width, scheme) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme: scheme, permissions: ['clipboard-read', 'clipboard-write', 'microphone'] })
  try {
    const page = await context.newPage()
    if (width === 390 && scheme === 'light') await page.clock.install()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto(base + '/demo')
    assert.equal(response.status(), 200)
    await page.waitForFunction(() => {
      const app = document.querySelector('#__nuxt')?.__vue_app__
      return app && !app.config.globalProperties.$nuxt?.isHydrating
    })
    assert.ok(await page.locator('html').evaluate((element, theme) => element.classList.contains(theme), scheme))
    await page.locator('[data-demo-logo] > *').waitFor()
    const select = page.getByLabel('Сценарий', { exact: true })
    const submit = page.getByRole('button', { name: 'Отправить пример', exact: true })
    const clear = page.getByRole('button', { name: 'Новая учебная беседа', exact: true })
    async function scenario(kind) {
      if (await clear.isVisible()) await clear.click()
      await select.selectOption(kind)
      const stream = page.waitForResponse(reply => reply.url().endsWith('/api/demo/stream') && reply.request().method() === 'POST')
      await submit.click()
      assert.match((await stream).headers()['content-type'], /text\/event-stream/)
      await clear.waitFor()
    }
    for (const kind of widgets) {
      await scenario(kind)
      const widget = page.locator('[data-widget="' + kind + '"]')
      await widget.waitFor()
      if (kind === 'birthday') {
        const greeting = widget.getByLabel('Текст поздравления')
        const before = await greeting.inputValue()
        await widget.getByRole('button', { name: /Сгенерировать/ }).click()
        assert.notEqual(await greeting.inputValue(), before)
      }
      if (kind === 'record') assert.match(await widget.getByRole('link').getAttribute('href'), /^\/demo\/record\?path=/)
      if (kind === 'freeslots') {
        await widget.getByRole('button', { name: /Записать на 09/ }).click()
        assert.match(await page.getByRole('textbox', { name: 'Промпт примера' }).inputValue(), /09:00/)
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), kind)
    }

    await scenario('question')
    await page.locator('[data-slot=chevronIcon]').last().waitFor()
    await page.getByLabel('Декабрь', { exact: true }).check()
    await page.getByLabel('Сделки', { exact: true }).check()
    await page.getByLabel('Свой ответ').fill('Сгруппировать по филиалам')
    await page.getByRole('button', { name: 'Ответить', exact: true }).click()
    await page.getByText('Ответ принят. Учебный отчёт за декабрь: Сделки — 26.').waitFor()
    await page.getByText('Пожелание к отчёту: Сгруппировать по филиалам').waitFor()
    await scenario('approval')
    await page.getByRole('button', { name: 'Подтвердить пакет' }).click()
    await page.getByText('Пакет обработан один раз.').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Подтвердить пакет' }).count(), 0)
    await scenario('markdown')
    await page.getByRole('table').waitFor()
    await page.getByRole('button', { name: 'Скопировать код в буфер обмена', exact: true }).click()
    await page.waitForFunction(async () => /const total = 12 \+ 8/.test(await navigator.clipboard.readText()))
    await page.getByText('История учебных бесед', { exact: true }).click()
    await page.getByLabel('Поиск учебных бесед').fill('Markdown')
    await page.getByRole('button', { name: 'Закрепить', exact: true }).click()
    await page.getByRole('button', { name: 'Открепить', exact: true }).waitFor()
    await select.selectOption('chart')
    await page.getByRole('button', { name: 'Пример без данных' }).click()
    await page.getByText('Для этого примера нет данных.').waitFor()
    if (width === 390 && scheme === 'light') {
      await scenario('question')
      await page.getByRole('button', { name: 'Пропустить', exact: true }).click()
      await page.getByText('Пропустил уточнение. Использую текущий месяц.').waitFor()
      await scenario('question')
      await page.getByText('За какой период показать итоги?').waitFor()
      await page.clock.runFor(30_000)
      await clear.click()
      await page.getByLabel('Поиск учебных бесед').fill('Уточняющий вопрос')
      await page.getByRole('button', { name: 'Уточняющий вопрос', exact: true }).first().click()
      await page.clock.runFor(16_000)
      await page.getByText('Время истекло. Изменений нет.').waitFor()
      await scenario('approval')
      const decisions = []
      await page.route('**/api/demo/stream', async (route) => {
        decisions.push(route.request().postDataJSON().decision)
        if (decisions.length === 1) return route.fulfill({ status: 503, body: 'demo offline' })
        await route.continue()
      })
      await page.getByRole('button', { name: 'Отменить пакет' }).click()
      await page.getByRole('button', { name: 'Повторить пример' }).click()
      await page.getByText('Действия отменены.', { exact: true }).waitFor()
      assert.deepEqual(decisions, ['decline', 'decline'])
      assert.equal(await page.getByText('Отменить учебные действия', { exact: true }).count(), 1)
      await page.unroute('**/api/demo/stream')
      await clear.click()
      await select.selectOption('progress')
      await submit.click()
      await page.getByRole('button', { name: 'Остановить ответ' }).click()
      await page.getByText('Ответ остановлен.', { exact: false }).waitFor()
      await page.getByRole('button', { name: 'Повторить пример' }).click()
      await page.getByText('Повторный расчёт — Завершено').waitFor()
      await page.getByRole('button', { name: 'Вложения', exact: true }).click()
      await page.locator('input[type=file]').setInputFiles([
        { name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('Учебное вложение') },
        { name: 'second.txt', mimeType: 'text/plain', buffer: Buffer.from('Второе вложение') },
        { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) }
      ])
      await page.getByRole('button', { name: 'Отправить учебное сообщение' }).click()
      await page.getByRole('button', { name: 'Вложения', exact: true }).click()
      await page.getByLabel('Отправленные вложения').getByText('demo.txt').waitFor()
      const attachments = page.getByLabel('Отправленные вложения')
      await attachments.getByText('second.txt').waitFor()
      assert.equal(await attachments.getByText('empty.png').count(), 0)
      await page.getByRole('button', { name: 'Звук и голос', exact: true }).click()
      assert.equal(await page.locator('audio').evaluate(async audio => { await audio.play(); audio.pause(); return audio.error }), null)
      await page.getByRole('button', { name: 'Записать с микрофона' }).click()
      await page.getByRole('button', { name: 'Пауза', exact: true }).click()
      await page.getByRole('button', { name: 'Продолжить запись' }).click()
      await page.getByRole('button', { name: 'Отменить запись' }).click()
      await page.getByText('Учебный клип', { exact: true }).waitFor()
    }
    assert.deepEqual(errors, [])
    console.log('Cowork demo', width, scheme, 'PASS')
  } finally {
    await context.close()
  }
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  try {
    for (const width of [390, 1440]) for (const theme of ['light', 'dark']) await verify(browser, width, theme)
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
