// Node.js 24. CHAT_SMOKE_URL задаёт адрес работающего приложения.
// CHAT_SMOKE_OPERATOR_TOKEN — код оператора этого экземпляра. Ключ провайдера остаётся на сервере.
// Запуск: node tests/live-provider.cjs
const assert = require('node:assert/strict')
const { randomUUID, randomInt } = require('node:crypto')

async function main() {
  assert.ok(process.env.CHAT_SMOKE_URL, 'Укажите адрес тестового экземпляра в CHAT_SMOKE_URL.')
  const origin = new URL(process.env.CHAT_SMOKE_URL).origin
  assert.ok(!origin.endsWith('.templates.bx-shef.by'), 'Для проверки используйте отдельную сборку кандидата.')
  const token = process.env.CHAT_SMOKE_OPERATOR_TOKEN
  if (!origin.startsWith('https://') && !/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin)) {
    throw new Error('Используйте HTTPS или адрес loopback.')
  }
  const cookies = new Map()
  let csrf
  async function request(path, method = 'GET', body) {
    const headers = { cookie: [...cookies].map(pair => pair.join('=')).join('; ') }
    if (csrf) headers['csrf-token'] = csrf
    if (method === 'POST' && path.startsWith('/api/chats/')) headers.authorization = 'Bearer ' + token
    if (body) headers['content-type'] = 'application/json'
    const response = await fetch(origin + path, {
      headers, method, body: body && JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(90_000)
    })
    for (const item of response.headers.getSetCookie()) {
      const pair = item.split(';', 1)[0]
      const i = pair.indexOf('=')
      cookies.set(pair.slice(0, i), pair.slice(i + 1))
    }
    if (!response.ok) throw new Error(method + ' ' + path + ' → HTTP ' + response.status)
    return response
  }

  const settings = await (await request('/api/model')).json()
  console.log(origin, JSON.stringify({ configured: settings.configured, models: settings.models?.map(model => model.value) }))
  assert.ok(settings.configured, 'Сервер сообщает configured:false. Генерация не запускалась.')
  const model = process.env.CHAT_MODEL || settings.models[0]?.value
  assert.ok(settings.models.some(item => item.value === model), 'Выбранная модель отсутствует в настройках сервера.')
  assert.ok(token, 'Требуется CHAT_SMOKE_OPERATOR_TOKEN. Генерация не запускалась.')
  const html = await (await request('/')).text()
  csrf = html.match(/name="csrf-token" content="([^"]+)"/)?.[1]
  assert.ok(csrf, 'На главной странице отсутствует CSRF-токен.')
  const prefix = 'B24-' + randomUUID().slice(0, 8)
  const a = randomInt(11, 51)
  const b = randomInt(51, 91)
  const marker = prefix + '-' + (a + b)
  const prompt = 'Сложи ' + a + ' и ' + b + '. Верни только строку из префикса ' + prefix + ', дефиса и результата сложения.'
  const payload = { id: randomUUID(), message: { id: randomUUID(), role: 'user', parts: [{ type: 'text', text: prompt }] } }
  const chat = await (await request('/api/chats', 'POST', payload)).json()
  const path = '/api/chats/' + encodeURIComponent(chat.id)
  async function verifyTurn(payload, expected) {
    const stream = await request(path, 'POST', {
      model, webSearch: false, reasoning: false, ...payload
    })
    assert.match(stream.headers.get('content-type') || '', /text\/event-stream/)
    const { createInterface } = require('node:readline')
    const { Readable } = require('node:stream')
    const lines = createInterface({ input: Readable.fromWeb(stream.body), crlfDelay: Infinity })
    let answer = ''
    let finished = false
    for await (const line of lines) {
      if (!line.startsWith('data: {')) continue
      const event = JSON.parse(line.slice(6))
      assert.notEqual(event.type, 'error', 'Провайдер сообщил об ошибке в потоке.')
      if (event.type === 'text-delta') answer += event.delta
      if (event.type === 'finish') finished = true
    }
    assert.ok(finished, 'Ожидалось событие завершения генерации.')
    assert.equal(answer.trim(), expected, 'Поток должен содержать рассчитанный ответ.')
    const saved = await (await request(path)).json()
    const last = saved.messages.at(-1)
    assert.equal(last?.role, 'assistant')
    assert.equal(last.parts.filter(part => part.type === 'text').map(part => part.text).join('').trim(), expected)
  }
  try {
    await verifyTurn({ trigger: 'regenerate-message' }, marker)
    const message = { id: randomUUID(), role: 'user', parts: [{
      type: 'text', text: 'К предыдущему ответу допиши -OK. Верни только получившуюся строку.'
    }] }
    await verifyTurn({ trigger: 'submit-message', message }, marker + '-OK')
    console.log('Проверены два ответа модели по SSE, контекст диалога и сохранение истории.')
  } finally {
    await request(path, 'DELETE')
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1 })
