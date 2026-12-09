import assert from 'node:assert/strict'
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
    if (body) {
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

test('open demo: chat length, visitor keys, operator bypass, output cap and provider timeout', { timeout: 90_000 }, async (t) => {
  let mode = 'ok'
  const requests = []
  const provider = createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = JSON.parse(Buffer.concat(chunks))
    if (body.stream) requests.push(body)
    if (body.stream && mode === 'hang') return
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const chunk = { id: 'x', object: 'chat.completion.chunk', created: 1, model: 'm' }
    for (const [text, finish] of [['Ответ ', null], ['модели', null], ['', 'stop']]) {
      res.write('data: ' + JSON.stringify({ ...chunk, choices: [{ index: 0, delta: { content: text }, finish_reason: finish }] }) + '\n\n')
    }
    res.end('data: [DONE]\n\n')
  })
  const providerPort = await listen(provider)
  t.after(() => { provider.closeAllConnections(); provider.close() })
  const reserve = createServer()
  const port = await listen(reserve)
  await new Promise(resolve => reserve.close(resolve))
  const origin = 'http://127.0.0.1:' + port
  const dir = await mkdtemp(join(tmpdir(), 'b24-chat-public-edge-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const app = spawn(process.execPath, ['.output/server/index.mjs'], {
    stdio: 'pipe',
    env: {
      NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), CHAT_DATA_DIR: dir,
      CHAT_PROVIDER: 'compatible', CHAT_BASE_URL: 'http://127.0.0.1:' + providerPort + '/v1',
      CHAT_API_KEY: 'sk-secret-provider-key', CHAT_MODEL: 'm', CHAT_PUBLIC_ACCESS: '1', CHAT_OPERATOR_TOKEN: 'operator-code',
      CHAT_LIMIT_VISITOR_PER_HOUR: '2', CHAT_LIMIT_STAND_PER_DAY: '100', CHAT_LIMIT_CHAT_MESSAGES: '4', CHAT_LIMIT_MODEL_TIMEOUT_MS: '1500'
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

  async function visitor(address) {
    const session = browserSession(origin, address)
    await session('/')
    await session('/api/chats')
    return session
  }
  const message = text => ({ id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text }] })
  async function ask(session, text, { status = 200, id = crypto.randomUUID(), create = true, token } = {}) {
    const next = message(text)
    if (create) await session('/api/chats', { method: 'POST', body: { id, message: next } })
    return { id, response: await session('/api/chats/' + id, { method: 'POST', token, body: { message: next, trigger: 'submit-message', model: 'm' }, status }) }
  }

  // Длина разговора: четвёртое сообщение не помещается, отказ — 409 и квота не списывается.
  const first = await visitor('203.0.113.1')
  const { id } = await ask(first, 'Первый')
  await ask(first, 'Второй', { id, create: false })
  const full = await ask(first, 'Третий', { id, create: false, status: 409 })
  assert.match(full.response.json().message, /не больше 4 сообщений/)

  // Тот же адрес с новым сеансом лимит не обходит: первый посетитель уже потратил два ответа.
  const sameAddress = await visitor('203.0.113.1')
  assert.match((await ask(sameAddress, 'Новый сеанс', { status: 429 })).response.json().message, /предел демо/)

  // Без адреса действует ключ сеанса: два ответа, третий — 429.
  const noAddress = await visitor()
  await ask(noAddress, 'Раз')
  await ask(noAddress, 'Два')
  await ask(noAddress, 'Три', { status: 429 })
  // Квота при исчерпанном лимите не расходуется на модель
  assert.equal(requests.length, 4)

  // Оператор с кодом идёт без лимитов даже в открытом режиме.
  for (const text of ['О1', 'О2', 'О3']) await ask(first, text, { token: 'operator-code' })

  // Длина ответа задана явно: рассуждения DeepSeek входят в этот предел.
  assert.equal(requests.at(-1).max_tokens ?? requests.at(-1).max_completion_tokens, 4000)

  // Провайдер молчит дольше предела: поток сообщает об ошибке, а не обрывается пустым ответом.
  mode = 'hang'
  const silent = await visitor('203.0.113.9')
  const hung = await ask(silent, 'Без ответа')
  assert.match(hung.response.text, /"type":"error"/)
  assert.match(hung.response.text, /Модель не ответила вовремя/)
  assert.ok(!output.includes('sk-secret-provider-key'), 'ключ не попадает в журнал сервера')
})
