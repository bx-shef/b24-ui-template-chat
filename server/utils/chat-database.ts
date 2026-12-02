import { drizzle } from 'drizzle-orm/libsql'
import { createClient } from '@libsql/client'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as schema from '../db/schema'

export { schema }

async function openDatabase() {
  const dir = resolve(process.env.CHAT_DATA_DIR || '.data/chat')
  await mkdir(dir, { recursive: true })
  const client = createClient({ url: pathToFileURL(resolve(dir, 'chat.sqlite')).href })
  await client.execute('PRAGMA foreign_keys = ON')
  await client.execute('PRAGMA journal_mode = WAL')
  await client.execute('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)')
  const migrations = useStorage('assets:server')
  const names = (await migrations.getKeys('migrations')).filter(key => key.endsWith('.sql')).sort()
  if (!names.length) throw new Error('SQL migrations missing from the server image')
  for (const name of names) {
    const sql = await migrations.getItem<string>(name)
    if (!sql) throw new Error('Missing migration ' + name)
    const transaction = await client.transaction('write')
    try {
      const applied = await transaction.execute({ sql: 'SELECT name FROM migrations WHERE name = ?', args: [name] })
      if (!applied.rows.length) {
        for (const statement of sql.split('--> statement-breakpoint')) await transaction.execute(statement.trim())
        await transaction.execute({ sql: 'INSERT INTO migrations (name) VALUES (?)', args: [name] })
      }
      await transaction.commit()
    } finally {
      transaction.close()
    }
  }
  return drizzle(client, { schema })
}

let ready: ReturnType<typeof openDatabase> | undefined
export function getChatDatabase() {
  return ready ??= openDatabase().catch(error => {
    ready = undefined
    throw error
  })
}
