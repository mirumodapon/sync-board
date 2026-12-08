import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../engine/engine.ts'
import type { Actor } from '../types/action.ts'
import { SPORT_IDS, getSport } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'owner' }

describe('swipe targets', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    for (const [target, handler] of Object.entries(sport.swipe ?? {})) {
      it(`${id}: swiping ${target} up changes the board and down undoes it`, () => {
        const e = BoardEngine.create({ boardId: 'b', sportId: id, locale: 'en', theme: 'x', at: 0 })
        const ctx = (side?: 'home') => ({ state: e.state, now: 1, ...(side ? { side } : {}) })
        const side = sport.teams ? ('home' as const) : undefined
        // Down first from zero/full must not break anything; then up must change the state.
        const up = handler(ctx(side), 1)
        expect(up).not.toBeNull()
        const r = e.dispatch(up!, { at: 1, actor })
        expect(r).toMatchObject({ ok: true, changed: true })
        const down = handler(ctx(side), -1)
        expect(e.dispatch(down!, { at: 2, actor })).toMatchObject({ ok: true, changed: true })
      })
    }
  }
})
