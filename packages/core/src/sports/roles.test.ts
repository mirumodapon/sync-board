import { describe, expect, it } from 'vite-plus/test'
import { createTranslator } from '../i18n/translate.ts'
import { SPORT_IDS, getSport } from './index.ts'

// Not ball games: one person runs them, nothing to split.
const UNSPLIT = new Set(['timer', 'leaderboard', 'avalon'])

describe('control panel views (timekeeper / scorer…)', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    it(`${id}: ${UNSPLIT.has(id) ? 'has no views' : 'views name real sections, each once'}`, () => {
      if (UNSPLIT.has(id)) return expect(sport.controlRoles).toBeUndefined()
      const roles = sport.controlRoles!
      expect(roles.length).toBeGreaterThanOrEqual(2)
      const ids = new Set([...sport.controls.map((s) => s.id), 'signal'])
      const listed = roles.flatMap((r) => r.sections)
      for (const s of listed) expect(ids, `${id}: unknown section ${s}`).toContain(s)
      expect(new Set(listed).size, `${id}: a section in two views`).toBe(listed.length)
      // Every section belongs somewhere, so no view repeats leftovers
      expect([...ids].filter((s) => !listed.includes(s))).toEqual([])
      for (const locale of ['zh-TW', 'en'] as const) {
        const t = createTranslator(locale)
        for (const r of roles) expect(t.ref(r.label)).not.toMatch(/^roles\./)
      }
    })
  }
})
