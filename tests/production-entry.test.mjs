import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const run = promisify(execFile)

test('the Node server loads stable session secrets before its imported runtime evaluates', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'chat-entry-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const data = join(dir, 'data')
  const entry = join(dir, 'index.mjs')
  await writeFile(entry, "import './runtime.mjs'\n")
  await writeFile(join(dir, 'runtime.mjs'), `
    import { createHash } from 'node:crypto'
    const app = process.env.NUXT_APP_SECRET
    const csrf = process.env.NUXT_CSURF_ENCRYPT_SECRET
    if (!app || app.length < 32 || csrf?.length !== 32) throw new Error('runtime started without secrets')
    console.log(createHash('sha256').update(app + csrf).digest('hex'))
  `)
  const packageServer = fileURLToPath(new URL('../scripts/package-server.mjs', import.meta.url))
  await run(process.execPath, [packageServer, dir])
  const env = { ...process.env, CHAT_DATA_DIR: data, NUXT_APP_SECRET: '', NUXT_CSURF_ENCRYPT_SECRET: '' }
  const start = () => run(process.execPath, [entry], { env }).then(r => r.stdout.trim())
  const outcomes = await Promise.all([start(), start(), start()])
  assert.equal(new Set(outcomes).size, 1)
  assert.equal(await start(), outcomes[0])
  if (process.platform !== 'win32') {
    assert.equal((await stat(join(data, 'NUXT_APP_SECRET'))).mode & 0o777, 0o600)
  }
})
