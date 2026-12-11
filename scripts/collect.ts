// Copies every app's own build output into dist/: server -> dist/server, apps -> dist/public/<base>.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { DIST_DIR, PUBLIC_DIR, ROOT, SITE_BASE, listApps } from './lib/apps.ts'
import { shownReleases } from './lib/changelog.ts'
import { layoutsJson } from './lib/layouts.ts'

// The server always serves the site from "/"; SB_BASE is only for build:static.
if (SITE_BASE !== '/') throw new Error('collect: SB_BASE is only supported by build:static')

mkdirSync(PUBLIC_DIR, { recursive: true })
for (const app of listApps()) {
  const out = app.kind === 'docs' ? join(app.dir, '.vitepress/dist') : join(app.dir, 'dist')
  if (!existsSync(out)) throw new Error(`collect: ${app.name} has no build output at ${out}`)
  const dest =
    app.kind === 'server' ? join(DIST_DIR, 'server') : join(PUBLIC_DIR, app.base.replace(/^\//, ''))
  cpSync(out, dest, { recursive: true })
  console.log(`collect: ${app.name} -> ${dest.replace(ROOT + '/', '')}`)
}

// Docker builds have no .git: they pass the commit as a build argument instead.
let commit = process.env.SYNC_BOARD_COMMIT || 'unknown'
if (!process.env.SYNC_BOARD_COMMIT)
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
  join(PUBLIC_DIR, 'version.json'),
  JSON.stringify(
    {
      version: pkg.version,
      commit,
      build: process.env.SB_BUILD_ID ?? null,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  ),
)
writeFileSync(join(PUBLIC_DIR, 'changelog.json'), JSON.stringify(shownReleases(), null, 2))
writeFileSync(join(PUBLIC_DIR, 'layouts.json'), JSON.stringify(await layoutsJson(), null, 2))
console.log('collect: wrote version.json, changelog.json and layouts.json')
