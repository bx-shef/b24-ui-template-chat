// The default Node entry point is also used by older Compose configurations.
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const directory = resolve(process.argv[2] || '.output/server')
const index = join(directory, 'index.mjs')
const bootstrap = "import './chat-secrets.mjs'\n"
const generated = await readFile(index, 'utf8')
await copyFile(new URL('./chat-secrets.mjs', import.meta.url), join(directory, 'chat-secrets.mjs'))
if (!generated.startsWith(bootstrap)) await writeFile(index, bootstrap + generated)
