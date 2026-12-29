import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}

function browserSession(origin, forwarded) {
  const cookies = new Map()
  let csrf
  return async function request(path, { method = 'GET', token, body, status = 200 } = {}) {
    const headers = { cookie: [...cookies].map(pair => pair.join('=')).join('; ') }
    if (forwarded) headers['x-forwarded-for'] = forwarded
    if (csrf) headers['csrf-token'] = csrf
    if (token) headers.authorization = 'Bearer ' + token
    if (body && !(body instanceof FormData)) {
      headers['content-type'] = 'application/json'
      body = JSON.stringify(body)
    }
    const response = await fetch(origin + path, { method, headers, body })
    for (const item of response.headers.getSetCookie()) {
      const cookie = item.slice(0, item.indexOf(';'))
      const separator = cookie.indexOf('=')
      cookies.set(cookie.slice(0, separator), cookie.slice(separator + 1))
    }
    const text = await response.text()
    assert.ok([status].flat().includes(response.status), method + ' ' + path + ': ' + response.status + ' ' + text.slice(0, 180))
    if (path === '/') csrf = text.match(/name="csrf-token" content="([^"]+)"/)?.[1]
    return { text, headers: response.headers, json: () => JSON.parse(text) }
  }
}

async function startDemo(t, control = { calls: 0 }) {
  const provider = createServer(async (req, res) => {
    req.resume()
    await once(req, 'end')
    control.calls++
    if (control.mode === 'balance') {
      res.writeHead(402, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: { message: 'Insufficient Balance' } }))
      return
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const chunk = { id: 'x', object: 'chat.completion.chunk', created: 1, model: 'm' }
    for (const [text, finish] of [['Ответ ', null], ['модели', null], ['', 'stop']]) {
      res.write('data: ' + JSON.stringify({ ...chunk, choices: [{ index: 0, delta: { content: text }, finish_reason: finish }] }) + '\n\n')
    }
    res.end('data: [DONE]\n\n')
  })
  const providerPort = await listen(provider)
  t.after(() => provider.close())
  const reserve = createServer()
  const port = await listen(reserve)
  await new Promise(resolve => reserve.close(resolve))
  const origin = 'http://127.0.0.1:' + port
  const dir = await mkdtemp(join(tmpdir(), 'b24-chat-public-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const app = spawn(process.execPath, ['.output/server/index.mjs'], {
    stdio: 'pipe',
    env: {
      NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), CHAT_DATA_DIR: dir,
      CHAT_PROVIDER: 'compatible', CHAT_BASE_URL: 'http://127.0.0.1:' + providerPort + '/v1',
      CHAT_API_KEY: 'sk-secret-provider-key', CHAT_MODEL: 'm', CHAT_PUBLIC_ACCESS: '1', CHAT_OPERATOR_TOKEN: 'fixture-operator',
      CHAT_LIMIT_VISITOR_PER_HOUR: '3', CHAT_LIMIT_STAND_PER_DAY: '6', CHAT_LIMIT_PROMPT_CHARS: '50', CHAT_LIMIT_CHAT_MESSAGES: '6'
    }
  })
  let output = ''
  for (const stream of [app.stdout, app.stderr]) stream.on('data', chunk => { output += chunk })
  t.after(async () => {
    if (app.exitCode === null) {
      const exited = once(app, 'exit')
      app.kill()
      await exited
    }
  })
  for (let attempt = 0; ; attempt++) {
    if (app.exitCode !== null || attempt > 150) assert.fail('Nitro did not start. Run npm run build first. ' + output)
    if (await fetch(origin + '/api/model').then(r => r.ok).catch(() => false)) break
    await delay(100)
  }

  return { origin, logs: () => output }
}

test('open demo answers without a code, and limits requests, lengths and provider failures', { timeout: 60_000 }, async (t) => {
  const control = { calls: 0, mode: 'ok' }
  const { origin, logs } = await startDemo(t, control)
  const settings = await (await fetch(origin + '/api/model')).json()
  assert.equal(settings.configured, true)
  assert.equal(settings.requiresToken, false)
  assert.ok(!JSON.stringify(settings).includes('sk-secret'))

  async function visitor(address) {
    const session = browserSession(origin, address)
    await session('/')
    await session('/api/chats')
    return session
  }
  async function ask(session, text, { status = 200, id = crypto.randomUUID(), create = true } = {}) {
    const message = { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text }] }
    if (create) await session('/api/chats', { method: 'POST', body: { id, message } })
    return { id, response: await session('/api/chats/' + id, { method: 'POST', body: { message, trigger: 'submit-message', model: 'm' }, status }) }
  }

  const first = await visitor('203.0.113.1')
  const upload = '/api/upload/' + crypto.randomUUID()
  const body = new FormData()
  body.append('files', new File(['demo'], 'example.txt', { type: 'text/plain' }))
  await first(upload, { method: 'PUT', body, status: 401 })
  await first(upload, { method: 'PUT', body, token: 'invalid', status: 401 })
  await first(upload, { method: 'PUT', body, token: 'fixture-operator' })

  const { id, response } = await ask(first, 'Вопрос без кода')
  assert.match(response.text, /модели/)
  const chat = (await first('/api/chats/' + id)).json()
  assert.equal(chat.messages[1].parts.find(part => part.type === 'text').text, 'Ответ модели')

  // Длина вопроса: и при создании чата, и при отправке.
  await first('/api/chats', { method: 'POST', body: { id: crypto.randomUUID(), message: { role: 'user', parts: [{ type: 'text', text: 'я'.repeat(51) }] } }, status: 413 })
  const callsBefore = control.calls
  const long = await ask(first, 'я'.repeat(51), { id, create: false, status: 413 })
  assert.match(long.response.json().message, /сократите/)
  assert.equal(control.calls, callsBefore)

  // Вложение посетителю не принимается: его текст ушёл бы в модель мимо лимита длины.
  const attachment = { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text: 'Прочитай' }, { type: 'file', mediaType: 'text/plain', url: '/api/files/' + crypto.randomUUID() }] }
  await first('/api/chats', { method: 'POST', body: { id: crypto.randomUUID(), message: attachment }, status: 400 })
  assert.equal(control.calls, callsBefore)

  // Лимит посетителя: три ответа в час, четвёртый — 429 с понятным текстом и без обращения к модели.
  await ask(first, 'Второй', { id, create: false })
  await ask(first, 'Третий', { id, create: false, status: [200, 409] })
  const denied = await ask(first, 'Четвёртый', { status: 429 })
  assert.match(denied.response.json().message, /предел демо/)
  assert.ok(Number(denied.response.headers.get('retry-after')) > 0)

  // Другой посетитель не затронут.
  const second = await visitor('203.0.113.2')
  await ask(second, 'Новый посетитель')

  // Сбой модели (нет средств): потоком приходит понятное сообщение, но не текст провайдера и не ключ.
  control.mode = 'balance'
  const failed = await ask(await visitor('203.0.113.3'), 'Вопрос при пустом балансе')
  assert.match(failed.response.text, /Баланс ключа провайдера исчерпан/)
  assert.ok(!failed.response.text.includes('sk-secret') && !failed.response.text.includes('Insufficient'))
  control.mode = 'ok'

  // Потолок стенда (6) общий для всех посетителей.
  await ask(await visitor('203.0.113.4'), 'Шестой ответ за сутки')
  const over = await ask(await visitor('203.0.113.5'), 'Седьмой', { status: 429 })
  assert.match(over.response.json().message, /Дневной лимит/)
  assert.ok(!logs().includes('sk-secret-provider-key'), 'ключ не попадает в журнал сервера')
})

test('После 413 и 503 повтор сохраняет исправленный вопрос и его идентификатор', { skip: !process.env.CHAT_BROWSER_TESTS }, async t => {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const { origin } = await startDemo(t)

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(origin)
  const input = page.locator('textarea').first()
  await input.fill('Первый вопрос')
  await input.press('Enter')
  await page.getByText('Ответ модели', { exact: true }).first().waitFor()

  const long = 'я'.repeat(51)
  const submissions = []
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith(new URL(page.url()).pathname.replace('/chat/', '/api/chats/'))) {
      submissions.push(request.postDataJSON().trigger)
    }
  })
  const rejected = page.waitForResponse(response => response.status() === 413)
  await input.fill(long)
  await input.press('Enter')
  await rejected
  await page.waitForFunction(text => {
    const field = document.querySelector('textarea')
    return field?.value === text && !field.disabled
  }, long)
  const retryDraft = page.getByRole('alert').getByRole('button', { name: 'Повторить', exact: true })
  await retryDraft.waitFor()
  await input.fill('Короткий вопрос')
  const endpoint = new URL(page.url()).pathname.replace('/chat/', '/api/chats/')
  let attempted
  await page.route('**' + endpoint, route => {
    attempted = route.request().postDataJSON().message
    return route.fulfill({ status: 503, json: { message: 'Временный сбой' } })
  }, { times: 1 })
  await retryDraft.click()
  await page.getByText('Временный сбой').waitFor()
  const accepted = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith(endpoint))
  await retryDraft.click()
  assert.deepEqual((await accepted).postDataJSON().message, attempted)
  await retryDraft.waitFor({ state: 'hidden' })
  await page.getByText('Ответ модели', { exact: true }).nth(1).waitFor()
  assert.deepEqual(submissions, ['submit-message', 'submit-message', 'submit-message'])
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false)
  await page.getByText('Короткий вопрос', { exact: true }).waitFor()
  assert.equal(await page.getByText(long, { exact: true }).count(), 0)
})

test('Отказ в правке сохраняет историю, принятая правка заменяет продолжение', { skip: !process.env.CHAT_BROWSER_TESTS }, async t => {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const { origin } = await startDemo(t)

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(origin)
  const input = page.locator('textarea').first()
  await input.fill('Первый вопрос')
  await input.press('Enter')
  await page.getByText('Ответ модели', { exact: true }).first().waitFor()

  await input.fill('Второй вопрос')
  const posted = page.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/api/chats/'))
  await input.press('Enter')
  await (await posted).finished()
  await page.getByText('Ответ модели', { exact: true }).nth(1).waitFor()
  const api = new URL(page.url()).pathname.replace('/chat/', '/api/chats/')
  const history = () => page.evaluate(async path => (await (await fetch(path)).json()).messages, api)
  const before = await history()
  assert.equal(before.length, 4)
  const deletes = []
  page.on('request', req => {
    if (req.method() === 'DELETE') deletes.push(req.url())
  })
  const edit = page.getByRole('button', { name: 'Редактировать сообщение' }).first()
  const save = page.getByRole('button', { name: 'Сохранить' })
  await edit.click()
  const long = 'я'.repeat(51)
  await page.locator('textarea').first().fill(long)
  const rejected = page.waitForResponse(response => response.status() === 413)
  await save.click()
  await rejected
  await save.waitFor()
  assert.equal(await page.locator('textarea').first().inputValue(), long)
  assert.deepEqual(await history(), before)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false)
  await page.getByText('Второй вопрос', { exact: true }).first().waitFor()
  assert.deepEqual(await history(), before)
  await edit.click()
  await page.locator('textarea').first().fill('Правка')
  const accepted = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(api))
  await save.click()
  await (await accepted).finished()
  await page.getByText('Ответ модели', { exact: true }).first().waitFor()
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false)
  await page.getByText('Правка', { exact: true }).first().waitFor()
  const after = await history()
  assert.equal(after.length, 2)
  assert.equal(after[0].id, before[0].id)
  assert.equal(after[0].parts[0].text, 'Правка')
  assert.equal(after[1].role, 'assistant')
  assert.notEqual(after[1].id, before[1].id)
  assert.deepEqual(deletes, [])
})

test('Повтор ответа сохраняет историю при отказе и заменяет продолжение только после успеха', { skip: !process.env.CHAT_BROWSER_TESTS }, async t => {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const { origin } = await startDemo(t)

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(origin)
  const input = page.locator('textarea').first()
  await input.fill('Первый вопрос')
  await input.press('Enter')
  await page.getByText('Ответ модели', { exact: true }).first().waitFor()

  await input.fill('Второй вопрос')
  const posted = page.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/api/chats/'))
  await input.press('Enter')
  await (await posted).finished()
  await page.getByText('Ответ модели', { exact: true }).nth(1).waitFor()
  const api = new URL(page.url()).pathname.replace('/chat/', '/api/chats/')
  const history = () => page.evaluate(async path => (await (await fetch(path)).json()).messages, api)
  const before = await history()
  assert.equal(before.length, 4)
  const deletes = []
  page.on('request', req => {
    if (req.method() === 'DELETE') deletes.push(req.url())
  })

  const retry = page.getByRole('button', { name: 'Повторить ответ' }).first()
  await page.route('**' + api, route => route.fulfill({ status: 503, json: { message: 'Тестовый сбой' } }), { times: 1 })
  const rejected = page.waitForResponse(response => response.status() === 503)
  await retry.click()
  await rejected
  await page.getByText('Второй вопрос', { exact: true }).first().waitFor()
  assert.deepEqual(await history(), before)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false)
  await page.getByText('Второй вопрос', { exact: true }).first().waitFor()
  assert.deepEqual(await history(), before)

  const accepted = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith(api))
  await retry.click()
  const response = await accepted
  assert.equal(response.status(), 200)
  assert.deepEqual(response.request().postDataJSON().retry, { answer: before[1].id, last: before[3].id })
  assert.match(await response.text(), /data-replaced/)
  await retry.waitFor()
  assert.equal(await page.getByText('Второй вопрос', { exact: true }).count(), 0)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$nuxt?.isHydrating === false)
  await retry.waitFor()
  const after = await history()
  assert.equal(after.length, 2)
  assert.deepEqual(after[0], before[0])
  assert.equal(after[1].role, 'assistant')
  assert.notEqual(after[1].id, before[1].id)
  assert.deepEqual(deletes, [])
})
