// Both "node server/index.mjs" and Docker must initialise sessions before Nitro reads runtimeConfig.
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, linkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const directory = resolve(process.env.CHAT_DATA_DIR || '.data/chat')

function readOrCreate(name, bytes) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const path = join(directory, name)
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const temporary = path + '.' + randomBytes(12).toString('hex')
  writeFileSync(temporary, randomBytes(bytes).toString('hex'), { flag: 'wx', mode: 0o600 })
  try {
    // A simultaneous startup can use only the complete, winning key.
    linkSync(temporary, path)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  } finally {
    unlinkSync(temporary)
  }
  return readFileSync(path, 'utf8')
}

for (const [name, bytes] of [['NUXT_APP_SECRET', 48], ['NUXT_CSURF_ENCRYPT_SECRET', 16]]) {
  if (!process.env[name]) process.env[name] = readOrCreate(name, bytes)
}
