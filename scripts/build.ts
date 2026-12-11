// pnpm build: clean -> theme gen -> build all apps -> collect -> service worker -> checks
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/apps.ts'
import { run } from './lib/run.ts'

const t0 = Date.now()
// One id for every app of this build and version.json: the About dialog compares them.
process.env.SB_BUILD_ID ??= new Date().toISOString()
await run('node', ['scripts/clean.ts'], { cwd: ROOT })
await run('pnpm', ['--filter', '@sync-board/theme', 'run', 'gen'], { cwd: ROOT })
await run('pnpm', ['-r', '--workspace-concurrency=4', '--filter', './apps/*', 'run', 'build'], {
  cwd: ROOT,
})
await run('node', ['scripts/collect.ts'], { cwd: ROOT })
if (existsSync(join(ROOT, 'scripts/build-sw.ts')))
  await run('node', ['scripts/build-sw.ts'], { cwd: ROOT })
await run('node', ['scripts/check-dist.ts'], { cwd: ROOT })
console.log(`build: done in ${((Date.now() - t0) / 1000).toFixed(1)}s — run \`pnpm start\``)
