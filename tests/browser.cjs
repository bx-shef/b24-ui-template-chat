const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'

async function verifyGuest(page, input) {
  const uploads = []
  page.on('request', request => {
    if (request.url().includes('/api/upload/')) uploads.push(request.url())
  })
  let chooser = false
  page.on('filechooser', () => { chooser = true })
  await page.getByLabel('Открыть меню сообщения', { exact: true }).click()
  const item = page.getByRole('menuitem', { name: /В демо только текст/ })
  await item.waitFor()
  assert.ok(await item.isDisabled())
  await page.keyboard.press('Escape')
  await input.fill('Текст без вложения')
  await input.evaluate(el => {
    const data = new DataTransfer()
    data.items.add(new File(['test'], 'demo.png', { type: 'image/png' }))
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData: data, cancelable: true }))
    for (const type of ['dragover', 'drop']) {
      const event = new DragEvent(type, { bubbles: true, dataTransfer: data, cancelable: true })
      el.dispatchEvent(event)
      if (!event.defaultPrevented) throw new Error(type + ' could open a file')
    }
  })
  assert.equal(await input.inputValue(), 'Текст без вложения')
  assert.equal(await page.getByText('demo.png', { exact: true }).count(), 0)
  await input.press('Control+u')
  await page.waitForTimeout(200)
  assert.equal(chooser, false)
  assert.deepEqual(uploads, [])
}

async function verify(browser, width, colorScheme) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    colorScheme,
    permissions: ['clipboard-read', 'clipboard-write']
  })
  try {
    const page = await context.newPage()
    const errors = []
    await page.route(/^https:\/\/(?:api\.iconify\.design|api\.simplesvg\.com|api\.unisvg\.com)\//, route => {
      errors.push('Внешняя загрузка иконки: ' + route.request().url())
      return route.abort()
    })
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    async function visit(path) {
      const response = await page.goto(base + path)
      assert.equal(response.status(), 200, path)
      await page.waitForFunction(() => {
        const app = document.querySelector('#__nuxt')?.__vue_app__
        return app && !app.config.globalProperties.$nuxt?.isHydrating
      })
    }
    await visit('/')
    const air = await page.locator('.chat-suggestions .ui-btn').first().evaluate((button) => {
      const style = getComputedStyle(button)
      return [style.getPropertyValue('--ui-btn-color').trim(), style.getPropertyValue('--ui-color-design-outline-na-content').trim()]
    })
    assert.ok(air[1])
    assert.equal(air[0], air[1], 'Подсказки используют цвет текста Air без локальной перекраски')
    if (width === 390 && colorScheme === 'light') {
      const collections = {
        lucide: ['cloud-sun', 'cloud-rain', 'cloud-fog', 'droplets', 'wind'],
        bx24: ['outline-cloud', 'outline-sun', 'outline-graphs-area', 'outline-graphs-pie'],
        logos: ['unjs', 'vueuse', 'tailwindcss-icon'],
        'simple-icons': ['anthropic', 'openai']
      }
      for (const [prefix, names] of Object.entries(collections)) {
        const response = await page.request.get(base + '/api/_nuxt_icon/' + prefix + '.json?icons=' + names.join(','))
        assert.equal(response.status(), 200)
        const collection = await response.json()
        const bodies = names.map(name => collection.icons[name]?.body)
        assert.ok(bodies.every(Boolean), prefix)
        assert.equal(new Set(bodies).size, names.length, prefix)
      }
    }
    assert.equal(await page.locator('html').getAttribute('lang'), 'ru')
    assert.ok(await page.title())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.keyboard.press('Tab')
    assert.ok(await page.evaluate(() => document.activeElement !== document.body))
    const input = page.locator('textarea').first()
    await page.getByText(/Модель не подключена\. Отправка/).waitFor()
    await input.fill('Помоги составить план встречи')
    assert.equal(await input.inputValue(), 'Помоги составить план встречи')
    const settings = await page.request.get(base + '/api/model')
    const provider = await settings.json()
    assert.equal(provider.configured, false)
    if (provider.publicAccess) await verifyGuest(page, input)
    await input.press('Enter')
    await page.getByText('Администратору нужно подключить ИИ-провайдера на сервере.').waitFor()
    await page.getByRole('link', { name: 'Инструкция по подключению' }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/')
    await page.keyboard.press('Escape')
    const history = await page.request.get(base + '/api/chats')
    assert.equal(history.status(), 200)
    assert.deepEqual(await history.json(), [])
    await page.keyboard.press('Control+k')
    await page.getByRole('dialog').first().waitFor()
    await page.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    console.log('PASS', width, colorScheme)
  } finally {
    await context.close()
  }
}

async function verifyMissingPage(browser, colorScheme) {
  const page = await browser.newPage({ colorScheme })
  try {
    const response = await page.goto(base + '/audit-missing-route')
    assert.equal(response.status(), 404)
    await page.getByRole('heading', { name: 'Страница не найдена', exact: true }).waitFor()
    await page.locator('html.' + colorScheme).waitFor()

    const preference = colorScheme === 'light' ? 'dark' : 'light'
    await page.evaluate(theme => localStorage.setItem('b24-chat-color-mode', theme), preference)
    assert.equal((await page.reload()).status(), 404)
    await page.locator('html.' + preference).waitFor()
    await page.getByRole('link', { name: 'На главную', exact: true }).click()
    await page.waitForURL(base + '/')
    await page.locator('html.' + preference + ' textarea').first().waitFor()
  } finally {
    await page.close()
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    for (const theme of ['light', 'dark']) await verifyMissingPage(browser, theme)
    for (const width of [390, 1440]) {
      for (const theme of ['light', 'dark']) await verify(browser, width, theme)
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
