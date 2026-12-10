// The board fonts, shared by every app: the index build emits them once under assets/fonts/,
// and every page declares them with an inline @font-face pointing there.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { ROOT, SITE_BASE } from './apps.ts'

const THEME_MODULES = join(ROOT, 'packages/theme/node_modules')

interface FontDef {
  family: string
  weight: number
  display: 'swap' | 'block'
  file: string
}

const FONTS: FontDef[] = [600, 700].map((weight) => ({
  family: 'Barlow Condensed',
  weight,
  display: 'swap',
  file: join(
    THEME_MODULES,
    `@fontsource/barlow-condensed/files/barlow-condensed-latin-${weight}-normal.woff2`,
  ),
}))
FONTS.push({
  family: 'DSEG7 Classic',
  weight: 700,
  // Seven-segment digits must not flash in another font.
  display: 'block',
  file: join(THEME_MODULES, 'dseg/fonts/DSEG7-Classic/DSEG7Classic-Bold.woff2'),
})

export interface SharedFont extends FontDef {
  /** Path inside the index build, e.g. assets/fonts/x-1a2b3c4d.woff2 */
  fileName: string
  source: Buffer
}

let cache: SharedFont[] | undefined

export function sharedFonts(): SharedFont[] {
  cache ??= FONTS.map((f) => {
    const source = readFileSync(f.file)
    const hash = createHash('sha256').update(source).digest('hex').slice(0, 8)
    const fileName = `assets/fonts/${basename(f.file, '.woff2')}-${hash}.woff2`
    return { ...f, fileName, source }
  })
  return cache
}

export const fontFaceCss = () =>
  sharedFonts()
    .map(
      (f) =>
        `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${f.weight};` +
        `font-display:${f.display};src:url(${SITE_BASE}${f.fileName}) format('woff2')}`,
    )
    .join('')
