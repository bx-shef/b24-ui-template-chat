const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'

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
    await input.fill('Помоги составить план встречи')
    assert.equal(await input.inputValue(), 'Помоги составить план встречи')
    const settings = await page.request.get(base + '/api/model')
    assert.equal((await settings.json()).configured, false)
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

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const missing = await browser.newPage()
    try {
      const response = await missing.goto(base + '/audit-missing-route')
      assert.equal(response.status(), 404)
      await missing.getByRole('heading', { name: 'Страница не найдена', exact: true }).waitFor()
      await missing.getByRole('link', { name: 'На главную', exact: true }).click()
      await missing.waitForURL(base + '/')
    } finally {
      await missing.close()
    }
    for (const width of [390, 1440]) {
      for (const theme of ['light', 'dark']) await verify(browser, width, theme)
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
