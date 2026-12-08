import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import { formatClock } from '../../timer/format.ts'
import type { Actor } from '../../types/action.ts'
import { timerDisplay, type TimerSportState } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

describe('timer display options', () => {
  it('defaults to plain display and stores changes', () => {
    const e = BoardEngine.create({
      boardId: 'b',
      sportId: 'timer',
      locale: 'en',
      theme: 'x',
      at: 0,
    })
    const s = () => e.state.sport as TimerSportState
    expect(timerDisplay(s())).toEqual({ hideMinutes: false, gradient: false, flashBelowMs: 0 })
    e.dispatch(
      { type: 'display.set', payload: { gradient: true, flashBelowMs: 10_000 } },
      { at: 1, actor },
    )
    expect(timerDisplay(s())).toEqual({ hideMinutes: false, gradient: true, flashBelowMs: 10_000 })
    // Same values again: nothing changes
    expect(
      e.dispatch({ type: 'display.set', payload: { gradient: true } }, { at: 2, actor }),
    ).toMatchObject({ changed: false })
    // Only the listed thresholds are accepted
    expect(
      e.dispatch({ type: 'display.set', payload: { flashBelowMs: 7_000 } }, { at: 3, actor }),
    ).toMatchObject({ ok: false })
  })

  it('drops the minutes below the threshold', () => {
    const fmt = { direction: 'down' as const, secondsBelowMs: 60_000 }
    expect(formatClock(61_000, fmt)).toBe('1:01')
    expect(formatClock(59_100, fmt)).toBe('60')
    expect(formatClock(45_000, fmt)).toBe('45')
    expect(formatClock(0, fmt)).toBe('0')
    // With tenths in the last minute the minutes are already gone
    expect(formatClock(45_300, { direction: 'down', tenthsBelowMs: 60_000 })).toBe('45.3')
  })
})

describe('signal', () => {
  it('counts signals with their sound and is not part of undo', () => {
    const e = BoardEngine.create({
      boardId: 'b',
      sportId: 'timer',
      locale: 'en',
      theme: 'x',
      at: 0,
    })
    expect(e.state.signal).toBeUndefined()
    e.dispatch({ type: 'signal.sound', payload: { kind: 'buzzer' } }, { at: 5, actor })
    e.dispatch({ type: 'signal.sound', payload: { kind: 'horn' } }, { at: 6, actor })
    expect(e.state.signal).toEqual({ n: 2, kind: 'horn', at: 6 })
    expect(
      e.dispatch({ type: 'signal.sound', payload: { kind: 'siren' } }, { at: 7, actor }),
    ).toMatchObject({ ok: false })
  })
})
