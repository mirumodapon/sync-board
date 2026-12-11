// pnpm build:static: frontend only, no server. Every app is built with VITE_SB_STATIC=1, so only
// offline (solo) boards exist, and the result in dist-static/ can be served by any static host
// (it must be served from the site root: apps live at /, /board-…/ and /docs/).
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT, SITE_BASE, listApps } from './lib/apps.ts'
import { shownReleases } from './lib/changelog.ts'
import { layoutsJson } from './lib/layouts.ts'
import { run } from './lib/run.ts'

const OUT = join(ROOT, 'dist-static')
const t0 = Date.now()
process.env.SB_BUILD_ID ??= new Date().toISOString()
const env = { ...process.env, VITE_SB_STATIC: '1' }
// GitHub Pages and other static hosts may serve the site from a sub-path (SB_BASE=/repo/);
// .nojekyll keeps Pages from hiding files that start with an underscore.

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
await run('pnpm', ['--filter', '@sync-board/theme', 'run', 'gen'], { cwd: ROOT })
await run(
  'pnpm',
  [
    '-r',
    '--workspace-concurrency=4',
    '--filter',
    './apps/*',
    '--filter',
    '!./apps/server',
    'run',
    'build',
  ],
  { cwd: ROOT, env },
)

for (const app of listApps()) {
  if (app.kind === 'server') continue
  const out = app.kind === 'docs' ? join(app.dir, '.vitepress/dist') : join(app.dir, 'dist')
  if (!existsSync(out)) throw new Error(`build:static: ${app.name} has no build output at ${out}`)
  cpSync(out, join(OUT, app.base.slice(SITE_BASE.length)), { recursive: true })
}

let commit = 'unknown'
try {
  commit = execSync('git rev-parse --short HEAD', {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .toString()
    .trim()
} catch {}
const pkg = (await import(join(ROOT, 'package.json'), { with: { type: 'json' } })).default as {
  version: string
}
writeFileSync(
  join(OUT, 'version.json'),
  JSON.stringify(
    {
      version: pkg.version,
      commit,
      build: process.env.SB_BUILD_ID,
      builtAt: new Date().toISOString(),
      static: true,
    },
    null,
    2,
  ),
)
writeFileSync(join(OUT, 'changelog.json'), JSON.stringify(shownReleases(), null, 2))
writeFileSync(join(OUT, '.nojekyll'), '')
writeFileSync(join(OUT, 'layouts.json'), JSON.stringify(await layoutsJson(), null, 2))
await run('node', ['scripts/build-sw.ts'], {
  cwd: ROOT,
  env: { ...process.env, SB_PUBLIC_DIR: OUT },
})
console.log(
  `build:static: done in ${((Date.now() - t0) / 1000).toFixed(1)}s — serve dist-static/ at ${SITE_BASE}`,
)
