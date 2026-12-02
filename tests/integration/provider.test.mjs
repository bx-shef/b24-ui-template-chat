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

function browserSession(origin) {
  const cookies = new Map()
  let csrf
  return async function request(path, { method = 'GET', token, body, status = 200 } = {}) {
    const headers = { cookie: [...cookies].map(pair => pair.join('=')).join('; ') }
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
    assert.equal(response.status, status, method + ' ' + path + ': ' + text.slice(0, 180))
    if (path === '/') csrf = text.match(/name="csrf-token" content="([^"]+)"/)?.[1]
    return response.headers.get('content-type')?.includes('application/json') ? JSON.parse(text) : text
  }
}

test('Nitro streams the selected server model, persists private attachments and restricts shared chats to reading', { timeout: 45_000 }, async (t) => {
  const requests = []
  const provider = createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = JSON.parse(Buffer.concat(chunks))
    requests.push({ url: req.url, auth: req.headers.authorization, body })
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const chunk = { id: 'fixture', object: 'chat.completion.chunk', created: 1, model: body.model }
    for (const [text, finish] of [['Поток ', null], ['доставлен', null], ['', 'stop']]) {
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
  const dir = await mkdtemp(join(tmpdir(), 'b24-chat-check-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  let app
  async function stop() {
    if (app?.exitCode === null && !app.signalCode) {
      const exited = once(app, 'exit')
      app.kill()
      await exited
    }
  }
  t.after(stop)
  async function start() {
    app = spawn(process.execPath, ['.output/server/index.mjs'], {
      stdio: 'pipe',
      env: {
        NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), CHAT_DATA_DIR: dir,
        CHAT_PROVIDER: 'compatible', CHAT_BASE_URL: 'http://127.0.0.1:' + providerPort + '/v1',
        CHAT_API_KEY: 'local-fixture-key', CHAT_OPERATOR_TOKEN: 'local-operator',
        CHAT_MODEL: 'first', CHAT_MODELS: 'second,first'
      }
    })
    let output = ''
    for (const stream of [app.stdout, app.stderr]) stream.on('data', chunk => { output += chunk })
    for (let attempt = 0; attempt < 120; attempt++) {
      if (app.exitCode !== null) assert.fail('Nitro failed to start. Run npm run build first. ' + output)
      if (await fetch(origin + '/api/model').then(r => r.ok).catch(() => false)) return
      await delay(100)
    }
    assert.fail('Nitro startup timed out. ' + output)
  }
  await start()
  const owner = browserSession(origin)
  const reader = browserSession(origin)
  for (const session of [owner, reader]) {
    await session('/')
    await session('/api/chats')
  }
  const settings = await owner('/api/model')
  assert.deepEqual(settings.models.map(entry => entry.value), ['first', 'second'])
  assert.ok(!JSON.stringify(settings).includes('local-fixture-key'))
  const id = crypto.randomUUID()
  const route = '/api/chats/' + id
  const form = new FormData()
  form.append('files', new File(['Заказ А-001'], 'заказ.txt', { type: 'text/plain' }))
  const file = await owner('/api/upload/' + id, { method: 'PUT', body: form })
  const message = { id: crypto.randomUUID(), role: 'user', parts: [
    { type: 'text', text: 'Прочитай вложение' },
    { type: 'file', url: file.url, mediaType: 'text/plain', filename: 'заказ.txt' }
  ] }
  await owner('/api/chats', { method: 'POST', body: { id, message } })
  const run = { method: 'POST', token: 'local-operator', body: { messages: [message], model: 'second' } }
  await owner(route, { ...run, token: 'incorrect', status: 401 })
  await owner(route, { ...run, body: { ...run.body, model: 'outside-allowlist' }, status: 400 })
  assert.equal(requests.length, 0)
  const stream = await owner(route, run)
  assert.match(stream, /text-delta/)
  assert.match(stream, /доставлен/)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].body.model, 'second')
  assert.equal(requests[0].auth, 'Bearer local-fixture-key')
  assert.equal(requests[0].url, '/v1/chat/completions')
  assert.match(JSON.stringify(requests[0].body.messages), /Заказ А-001/)
  const chat = await owner(route)
  const answer = chat.messages[1]
  assert.equal(answer.parts.find(part => part.type === 'text').text, 'Поток доставлен')
  await owner(route + '/votes', { method: 'POST', body: { messageId: answer.id, isUpvoted: true } })
  await reader(route, { status: 404 })
  await reader(file.url, { status: 404 })
  await owner(route + '/visibility', { method: 'PATCH', body: { visibility: 'public' } })
  assert.equal((await reader(route)).isOwner, false)
  assert.equal(await reader(file.url), 'Заказ А-001')
  await reader(route + '/title', { method: 'PATCH', body: { title: 'Изменение' }, status: 404 })
  await owner(route + '/visibility', { method: 'PATCH', body: { visibility: 'private' } })
  await reader(file.url, { status: 404 })
  await stop()
  await start()
  assert.equal((await owner(route)).messages[1].id, answer.id)
  assert.equal((await owner(route + '/votes'))[0].isUpvoted, true)
})
