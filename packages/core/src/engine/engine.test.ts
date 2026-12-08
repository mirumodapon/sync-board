import fc from 'fast-check'
import { describe, expect, it } from 'vite-plus/test'
import { displayMsAt } from '../timer/math.ts'
import type { Actor } from '../types/action.ts'
import { BoardEngine, applyAction } from './engine.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }
const meta = (at: number) => ({ at, actor })

function timerEngine(at = 0) {
  return BoardEngine.create({
    boardId: 'b1',
    sportId: 'timer',
    options: { direction: 'down', durationMs: 60_000 },
    locale: 'zh-TW',
    theme: 'catppuccin-mocha',
    at,
  })
}

describe('BoardEngine', () => {
  it('validates action payloads', () => {
    const e = timerEngine()
    expect(e.dispatch({ type: 'nope', payload: {} }, meta(1))).toMatchObject({
      ok: false,
      code: 'INVALID_ACTION',
    })
    expect(e.dispatch({ type: 'timer.start', payload: { ids: [] } }, meta(1))).toMatchObject({
      ok: false,
      code: 'INVALID_ACTION',
    })
  })

  it('clients cannot dispatch system actions', () => {
    const e = timerEngine()
    expect(e.dispatch({ type: 'timer.expire', payload: { id: 'main' } }, meta(1))).toMatchObject({
      ok: false,
      code: 'FORBIDDEN',
    })
  })

  it('bumps version only on change; repeated start is a no-op', () => {
    const e = timerEngine()
    const v0 = e.state.version
    expect(e.dispatch({ type: 'timer.start', payload: { ids: ['main'] } }, meta(1))).toMatchObject({
      changed: true,
    })
    expect(e.state.version).toBe(v0 + 1)
    expect(e.dispatch({ type: 'timer.start', payload: { ids: ['main'] } }, meta(2))).toMatchObject({
      changed: false,
    })
    expect(e.state.version).toBe(v0 + 1)
  })

  it('rejects stale absolute updates', () => {
    const e = timerEngine()
    const r = e.dispatch(
      { type: 'timer.set', payload: { id: 'main', ms: 1000 } },
      { ...meta(1), baseVersion: 0 },
    )
    expect(r).toMatchObject({ ok: false, code: 'STALE_VERSION' })
  })

  it('expires timers at the exact expiry time', () => {
    const e = timerEngine()
    e.dispatch({ type: 'timer.start', payload: { ids: ['main'] } }, meta(1_000))
    expect(e.nextExpiry()).toEqual({ id: 'main', at: 61_000 })
    const done = e.expireDue(70_000)
    expect(done).toHaveLength(1)
    expect(done[0]!.action.at).toBe(61_000)
    expect(e.state.timers.main!.expiredAt).toBe(61_000)
    expect(e.nextExpiry()).toBeNull()
  })

  it('undo of a timer setting keeps the running clock intact', () => {
    const e = timerEngine()
    e.dispatch({ type: 'timer.start', payload: { ids: ['main'] } }, meta(0))
    e.dispatch({ type: 'title.set', payload: { title: 'Final' } }, meta(5_000))
    e.dispatch({ type: 'timer.adjust', payload: { ids: ['main'], deltaMs: 30_000 } }, meta(10_000))
    expect(displayMsAt(e.state.timers.main!, 20_000)).toBe(70_000)
    e.undo(20_000) // undoes the +30s, not the start
    expect(e.state.timers.main!.startedAt).not.toBeNull()
    expect(displayMsAt(e.state.timers.main!, 20_000)).toBe(40_000)
    expect(e.state.sport).toMatchObject({ title: 'Final' })
    e.redo(21_000)
    expect(displayMsAt(e.state.timers.main!, 20_000)).toBe(70_000)
  })

  it('a new undoable action clears redo', () => {
    const e = timerEngine()
    e.dispatch({ type: 'title.set', payload: { title: 'A' } }, meta(1))
    e.undo(2)
    expect(e.canRedo).toBe(true)
    e.dispatch({ type: 'title.set', payload: { title: 'B' } }, meta(3))
    expect(e.canRedo).toBe(false)
    expect(e.redo(4)).toMatchObject({ ok: false, code: 'NOTHING_TO_REDO' })
  })

  it('state equals a replay of the snapshot log; undo+redo is identity (property)', () => {
    const action = fc.oneof(
      fc.constant({ type: 'timer.start', payload: { ids: ['main'] } }),
      fc.constant({ type: 'timer.pause', payload: { ids: ['main'] } }),
      fc.integer({ min: -20_000, max: 20_000 }).map((deltaMs) => ({
        type: 'timer.adjust',
        payload: { ids: ['main'], deltaMs },
      })),
      fc.string({ maxLength: 5 }).map((title) => ({ type: 'title.set', payload: { title } })),
    )
    fc.assert(
      fc.property(
        fc.array(fc.tuple(action, fc.integer({ min: 0, max: 3_000 })), { maxLength: 40 }),
        (steps) => {
          const e = timerEngine()
          let now = 0
          for (const [a, dt] of steps) e.dispatch(a, meta((now += dt)))
          const snap = e.snapshot()
          let replayed = snap.checkpoint
          for (const entry of snap.log)
            if (!entry.reverted) replayed = applyAction(replayed, entry.action)
          const strip = (s: typeof replayed) => ({ ...s, version: 0, updatedAt: 0 })
          expect(strip(replayed)).toEqual(strip(e.state))
          if (e.canUndo) {
            const before = strip(e.state)
            e.undo(now + 1)
            e.redo(now + 2)
            expect(strip(e.state)).toEqual(before)
          }
        },
      ),
    )
  })

  it('board.reset restores the initial sport state', () => {
    const e = timerEngine()
    e.dispatch({ type: 'timer.start', payload: { ids: ['main'] } }, meta(0))
    e.dispatch({ type: 'board.reset', payload: {} }, meta(5_000))
    expect(e.state.timers.main).toMatchObject({
      startedAt: null,
      accumulatedMs: 0,
      durationMs: 60_000,
    })
  })
})
