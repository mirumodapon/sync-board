import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'
import { SPORT_IDS, getSport } from '../packages/core/src/index.ts'
import { APPS_DIR } from './lib/apps.ts'

// A gesture target the layout does not mark would silently do nothing on a solo board.
describe('gesture targets exist on the default layout', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    const targets = new Set([
      ...Object.keys(sport.swipe ?? {}),
      ...Object.keys(sport.swipeX ?? {}),
      ...Object.keys(sport.tap ?? {}),
      ...Object.keys(sport.doubleTap ?? {}),
    ])
    if (targets.size === 0) continue
    it(`${id}: board-${sport.defaultLayout} marks every target`, () => {
      const dir = join(APPS_DIR, `board-${sport.defaultLayout}`, 'src')
      const src = readdirSync(dir)
        .filter((f) => f.endsWith('.tsx'))
        .map((f) => readFileSync(join(dir, f), 'utf8'))
        .join('\n')
      // data-swipe="x" on an element, or swipe="x" passed to a component that sets it
      const marked = new Set([...src.matchAll(/swipe="([a-zA-Z]+)"/g)].map((m) => m[1]))
      expect([...targets].filter((t) => !marked.has(t))).toEqual([])
    })
  }
})
