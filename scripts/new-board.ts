// Usage: pnpm new:board <sport> <layout>     e.g. pnpm new:board volleyball classic
// Creates apps/board-<sport>-<layout>/ from scripts/templates/board.
import { join } from 'node:path'
import { APPS_DIR, listApps, RESERVED_NAMES, ROOT } from './lib/apps.ts'
import { copyTemplate, exists, fail, pascal, TEMPLATES } from './lib/scaffold.ts'
import { run } from './lib/run.ts'

const [sport, layout] = process.argv.slice(2)
if (!sport || !layout || !/^[a-z][a-z0-9]*$/.test(sport) || !/^[a-z][a-z0-9-]*$/.test(layout))
  fail('usage: pnpm new:board <sport> <layout>  (e.g. volleyball classic)')
if (!exists(join(ROOT, 'packages/core/src/sports', sport)))
  fail(`unknown sport "${sport}": create it first with pnpm new:sport ${sport}`)

const app = `board-${sport}-${layout}`
if (RESERVED_NAMES.has(app)) fail(`"${app}" is reserved`)
const dir = join(APPS_DIR, app)
if (exists(dir)) fail(`${dir} already exists`)

const ports = listApps().map((a) => a.devPort ?? 0)
const devPort = Math.max(5100, ...ports.filter((p) => p < 5199)) + 1

const files = copyTemplate(join(TEMPLATES, 'board'), dir, {
  app,
  sport,
  layoutId: `${sport}-${layout}`,
  Component: `${pascal(sport)}${pascal(layout)}`,
  devPort,
})
console.log(`✔ ${app} created (dev port ${devPort}):`)
for (const f of files) console.log(`  ${f.replace(`${ROOT}/`, '')}`)

await run('pnpm', ['install', '--silent'], { cwd: ROOT })
console.log(`\nNext: edit apps/${app}/src/Layout.tsx and layout.meta.ts, then pnpm dev`)
console.log(`  → http://localhost:3000/${app}/#/preview`)
