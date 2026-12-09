import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../engine/engine.ts'
import { createTranslator } from '../i18n/translate.ts'
import { displayMsAt } from '../timer/math.ts'
import type { Actor } from '../types/action.ts'
import { SPORT_IDS, getSport } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'owner' }

describe('swipe targets', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    for (const [target, handler] of Object.entries(sport.swipe ?? {})) {
      it(`${id}: swiping ${target} up changes the board and down undoes it`, () => {
        const e = BoardEngine.create({ boardId: 'b', sportId: id, locale: 'en', theme: 'x', at: 0 })
        // List sports (leaderboard) swipe a row: use the first entry's id when there is one.
        const first = (e.state.sport as { entries?: Array<{ id: string }> }).entries?.[0]?.id
        const ctx = (side?: 'home') => ({
          state: e.state,
          now: 1,
          ...(side ? { side } : {}),
          ...(first ? { item: first } : {}),
        })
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

describe('tap, double tap and horizontal swipe targets', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    const handlers = [
      ...Object.entries(sport.tap ?? {}).map(([t, h]) => ['tap', t, (c: never) => h(c)] as const),
      ...Object.entries(sport.doubleTap ?? {}).map(
        ([t, h]) => ['double tap', t, (c: never) => h(c)] as const,
      ),
      ...Object.entries(sport.swipeX ?? {}).flatMap(([t, h]) => [
        ['left', t, (c: never) => h(c, -1)] as const,
        ['right', t, (c: never) => h(c, 1)] as const,
      ]),
    ]
    for (const [gesture, target, run] of handlers) {
      it(`${id}: ${gesture} on ${target} dispatches a valid action`, () => {
        const e = BoardEngine.create({ boardId: 'b', sportId: id, locale: 'en', theme: 'x', at: 0 })
        const first = (e.state.sport as { entries?: Array<{ id: string }> }).entries?.[0]?.id
        const ctx = {
          state: e.state,
          now: 1,
          ...(sport.teams ? { side: 'home' as const } : {}),
          ...(first ? { item: first } : target === 'base' ? { item: '1' } : {}),
        }
        const a = run(ctx as never)
        if (a === null) return
        for (const one of Array.isArray(a) ? a : [a])
          expect(e.dispatch(one, { at: 1, actor })).toMatchObject({ ok: true })
      })
    }
  }
})

describe('swiping a clock', () => {
  for (const [id, target, timer] of [
    ['timer', 'main', 'main'],
    ['basketball', 'game', 'game'],
  ] as const) {
    it(`${id}: the minutes move a minute, the seconds a second`, () => {
      const e = BoardEngine.create({ boardId: 'b', sportId: id, locale: 'en', theme: 'x', at: 0 })
      const swipe = getSport(id)!.swipe![target]!
      const ms = () => displayMsAt(e.state.timers[timer]!, 10)
      const start = ms()
      const go = (item: string | undefined, dir: 1 | -1, at: number) =>
        e.dispatch(swipe({ state: e.state, now: at, ...(item ? { item } : {}) }, dir)!, {
          at,
          actor,
        })
      go('min', 1, 1)
      expect(ms()).toBe(start + 60_000)
      go('sec', -1, 2)
      expect(ms()).toBe(start + 59_000)
      go(undefined, -1, 3) // a seconds-only display
      expect(ms()).toBe(start + 58_000)
    })
  }
})

describe('gesture help', () => {
  for (const id of SPORT_IDS) {
    const sport = getSport(id)!
    const any = [sport.swipe, sport.swipeX, sport.tap, sport.doubleTap].some(
      (m) => m && Object.keys(m).length > 0,
    )
    if (!any) continue
    it(`${id}: explains its gestures in both languages`, () => {
      expect(sport.gestureHelp?.length).toBeGreaterThan(0)
      for (const locale of ['zh-TW', 'en'] as const) {
        const t = createTranslator(locale)
        for (const g of sport.gestureHelp!) expect(t.ref(g.label)).not.toBe(g.label.key)
      }
    })
  }
})
