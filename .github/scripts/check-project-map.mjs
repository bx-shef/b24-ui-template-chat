import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const read = path => readFileSync(path, 'utf8')
const map = read('docs/project-map.md')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))

for (const file of ['README.md', 'AGENTS.md']) {
  assert.ok(read(file).split('\n')[0].includes('](docs/project-map.md)'), file)
}
for (const [, link] of map.matchAll(/\]\(([^)]+)\)/g)) {
  if (link.startsWith('https://') || link.startsWith('#')) continue
  const path = realpathSync(resolve('docs', decodeURIComponent(link.split('#')[0])))
  assert.ok(path.startsWith(process.cwd() + sep), link)
}
for (const [, command] of map.matchAll(/npm run ([\w:-]+)/g)) {
  assert.ok(Object.hasOwn(pkg.scripts, command), command)
}
for (const name of ['@bxshefby/b24ui-nuxt', '@bxshefby/icons-json']) {
  const version = lock.packages['node_modules/' + name].version
  assert.equal(pkg.dependencies[name], version)
  assert.ok(map.includes('`' + name + '@' + version + '`'), name)
}
const date = map.match(/Последняя сверка — (\d{4}-\d{2}-\d{2})\./)?.[1]
assert.ok(date && new Date(date).toISOString().startsWith(date), 'Missing review date')
if (Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(date) > 14 * 86400000) {
  console.warn('::warning file=docs/project-map.md::Карта проекта требует повторной сверки')
}
