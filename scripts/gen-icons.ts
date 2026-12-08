// pnpm gen:icons: app icons from the Tabler "scoreboard" icon (MIT) into apps/index/public/icons.
// The output is committed; rerun after changing the colours below.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import sharp from 'sharp'
import { ROOT } from './lib/apps.ts'

// Catppuccin Mocha: base background, yellow strokes (the board's default theme).
const BG = '#1e1e2e'
const FG = '#f9e2af'

const require = createRequire(import.meta.url)
const source = readFileSync(require.resolve('@tabler/icons/outline/scoreboard.svg'), 'utf8')
const paths = [...source.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]!)

/** A square icon; `pad` is the share of the size left around the glyph (maskable icons need more). */
function svg(pad: number, rounded: boolean): string {
  const scale = (1 - pad * 2) * (512 / 24)
  const offset = pad * 512
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="${BG}"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})" fill="none" stroke="${FG}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    ${paths.map((d) => `<path d="${d}"/>`).join('\n    ')}
  </g>
</svg>
`
}

const out = join(ROOT, 'apps/index/public/icons')
mkdirSync(out, { recursive: true })
const favicon = svg(0.14, true)
writeFileSync(join(out, 'favicon.svg'), favicon)
const png = (s: string, size: number, file: string) =>
  sharp(Buffer.from(s)).resize(size, size).png({ compressionLevel: 9 }).toFile(join(out, file))
await Promise.all([
  png(svg(0.14, false), 180, 'apple-touch-icon.png'),
  png(svg(0.14, true), 192, 'icon-192.png'),
  png(svg(0.14, true), 512, 'icon-512.png'),
  png(svg(0.24, false), 512, 'maskable-512.png'),
])
console.log(`gen-icons: wrote ${out.replace(`${ROOT}/`, '')}`)
