// Sanity checks on dist/: every app present, no external (CDN) resources, JS size budget.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join, extname } from 'node:path'
import { DIST_DIR, PUBLIC_DIR, listApps } from './lib/apps.ts'

const errors: string[] = []
const BOARD_JS_BUDGET = 120 * 1024 // gzip bytes per board app

if (!existsSync(join(DIST_DIR, 'server/index.js'))) errors.push('missing dist/server/index.js')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

const EXTERNAL =
  /(?:src|href)\s*=\s*["']https?:\/\/|url\(\s*["']?https?:\/\/|@import\s+["']https?:\/\//i

for (const app of listApps().filter((a) => a.kind !== 'server')) {
  const dir = join(PUBLIC_DIR, app.base.replace(/^\//, ''))
  if (!existsSync(join(dir, 'index.html'))) {
    errors.push(`missing ${app.base}index.html`)
    continue
  }
  if (app.kind === 'docs') continue
  let jsGzip = 0
  for (const f of walk(join(dir, 'assets'))) {
    const ext = extname(f)
    if (!['.js', '.css', '.html'].includes(ext)) continue
    const text = readFileSync(f, 'utf8')
    if (EXTERNAL.test(text)) errors.push(`${f}: references an external URL`)
    if (ext === '.js') jsGzip += gzipSync(text).length
  }
  if (app.kind === 'board' && jsGzip > BOARD_JS_BUDGET)
    errors.push(`${app.name}: JS ${Math.round(jsGzip / 1024)} KB gzip exceeds budget`)
  console.log(`check-dist: ${app.name} js ${(jsGzip / 1024).toFixed(1)} KB gzip`)
}

if (errors.length) {
  console.error(errors.map((e) => `  ✗ ${e}`).join('\n'))
  process.exit(1)
}
console.log('check-dist: ok')
