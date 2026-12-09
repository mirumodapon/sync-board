import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine, describeAction } from '../../engine/engine.ts'
import { createTranslator } from '../../i18n/translate.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import type { Actor } from '../../types/action.ts'
import type { BoardState } from '../../types/board.ts'
import {
  basketball,
  inBonus,
  shotClockVisible,
  type BasketballOptions,
  type BasketballState,
} from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function game(preset = 'fiba', at = 0) {
  const options = {
    ...basketball.defaultOptions,
    ...basketball.presets!.find((p) => p.id === preset)!.options,
  }
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'basketball',
    options,
    locale: 'en',
    theme: 'catppuccin-mocha',
    at,
  })
  const run = (type: string, payload: unknown, when: number) => {
    const r = e.dispatch({ type, payload }, { at: when, actor })
    if (!r.ok) throw new Error(`${type}: ${r.code}`)
    return r
  }
  const s = () => e.state as BoardState<BasketballState>
  return { e, run, s }
}

describe('basketball', () => {
  it('starts with FIBA defaults', () => {
    const { s } = game()
    expect(s().sport).toMatchObject({
      period: 1,
      score: { home: 0, away: 0 },
      timeoutsLeft: { home: 2, away: 2 },
      possession: null,
    })
    expect(s().timers.game!.durationMs).toBe(600_000)
    expect(s().timers.shot!.durationMs).toBe(24_000)
  })

  it('scores, never below zero', () => {
    const { run, s } = game()
    run('score.add', { side: 'home', points: 3 }, 1)
    run('score.add', { side: 'away', points: 2 }, 2)
    run('score.add', { side: 'home', points: -1 }, 3)
    expect(s().sport.score).toEqual({ home: 2, away: 2 })
    const r = run('score.add', { side: 'home', points: -3 }, 4)
    expect(s().sport.score.home).toBe(0)
    expect(r.changed).toBe(true)
    expect(run('score.add', { side: 'home', points: -1 }, 5).changed).toBe(false)
  })

  it('rejects invalid payloads', () => {
    const { e } = game()
    expect(
      e.dispatch({ type: 'score.add', payload: { side: 'home', points: 0 } }, { at: 1, actor }).ok,
    ).toBe(false)
    expect(
      e.dispatch({ type: 'score.add', payload: { side: 'nobody', points: 2 } }, { at: 1, actor })
        .ok,
    ).toBe(false)
  })

  it('counts team fouls and signals the bonus from the 4th (5th is penalised)', () => {
    const { run, s } = game()
    for (let i = 0; i < 4; i++) run('foul.add', { side: 'away', delta: 1 }, i + 1)
    expect(s().sport.teamFouls.away).toBe(4)
    expect(inBonus(s().sport, 'away')).toBe(true)
    expect(inBonus(s().sport, 'home')).toBe(false)
    run('foul.add', { side: 'away', delta: -1 }, 10)
    expect(inBonus(s().sport, 'away')).toBe(false)
  })

  it('a timeout stops both clocks and uses one timeout', () => {
    const { run, s } = game()
    run('timer.start', { ids: ['game', 'shot'] }, 0)
    run('timeout.take', { side: 'home' }, 5_000)
    expect(isRunning(s().timers.game!)).toBe(false)
    expect(isRunning(s().timers.shot!)).toBe(false)
    expect(displayMsAt(s().timers.game!, 99_000)).toBe(595_000)
    expect(s().sport.timeoutsLeft.home).toBe(1)
    run('timeout.take', { side: 'home' }, 6_000)
    expect(run('timeout.take', { side: 'home' }, 7_000).changed).toBe(false)
  })

  it('shot clock resets to 24 / 14 and keeps running only during live play', () => {
    const { run, s } = game()
    run('shot.reset', { ms: 14_000 }, 0)
    expect(displayMsAt(s().timers.shot!, 50_000)).toBe(14_000)
    expect(isRunning(s().timers.shot!)).toBe(false)
    run('timer.start', { ids: ['game', 'shot'] }, 1_000)
    run('shot.reset', { ms: 24_000 }, 5_000)
    expect(isRunning(s().timers.shot!)).toBe(true)
    expect(displayMsAt(s().timers.shot!, 6_000)).toBe(23_000)
  })

  it('shot clock expiry does not stop the game clock (decision Q12)', () => {
    const { e, run, s } = game()
    run('timer.start', { ids: ['game', 'shot'] }, 0)
    e.expireDue(30_000)
    expect(s().timers.shot!.expiredAt).toBe(24_000)
    expect(isRunning(s().timers.game!)).toBe(true)
    expect(displayMsAt(s().timers.game!, 30_000)).toBe(570_000)
  })

  it('optionally stops the game clock on shot clock expiry', () => {
    const options: BasketballOptions = {
      ...basketball.defaultOptions,
      shotClockExpiryStopsGameClock: true,
    }
    const e = BoardEngine.create({
      boardId: 'b',
      sportId: 'basketball',
      options,
      locale: 'en',
      theme: 'x',
      at: 0,
    })
    e.dispatch({ type: 'timer.start', payload: { ids: ['game', 'shot'] } }, { at: 0, actor })
    e.expireDue(30_000)
    expect(isRunning(e.state.timers.game!)).toBe(false)
    expect(displayMsAt(e.state.timers.game!, 30_000)).toBe(576_000)
  })

  it('game clock expiry ends the period and stops the shot clock', () => {
    const { e, run, s } = game()
    run('timer.set', { id: 'game', ms: 10_000 }, 0)
    run('timer.start', { ids: ['game', 'shot'] }, 0)
    e.expireDue(11_000)
    expect(s().sport.phase).toBe('break')
    expect(isRunning(s().timers.shot!)).toBe(false)
    expect(displayMsAt(s().timers.shot!, 20_000)).toBe(14_000)
  })

  it('moves through periods: fouls reset, timeouts refill for the second half, overtime', () => {
    const { run, s } = game()
    run('foul.add', { side: 'home', delta: 1 }, 1)
    run('timeout.take', { side: 'home' }, 2)
    run('period.next', {}, 3)
    expect(s().sport).toMatchObject({
      period: 2,
      teamFouls: { home: 0, away: 0 },
      timeoutsLeft: { home: 1, away: 2 },
    })
    run('period.next', {}, 4)
    expect(s().sport.timeoutsLeft).toEqual({ home: 3, away: 3 })
    run('period.next', {}, 5)
    run('foul.add', { side: 'away', delta: 1 }, 6)
    run('period.next', {}, 7)
    expect(s().sport.period).toBe(5)
    expect(s().timers.game!.durationMs).toBe(300_000)
    expect(s().sport.teamFouls.away).toBe(1) // overtime continues the 4th period's fouls
    expect(s().sport.timeoutsLeft).toEqual({ home: 1, away: 1 })
  })

  it('declares the game final when the last period ends with a winner', () => {
    const { e, run, s } = game()
    for (let i = 0; i < 3; i++) run('period.next', {}, i)
    run('score.add', { side: 'home', points: 2 }, 10)
    run('timer.start', { ids: ['game'] }, 100)
    e.expireDue(700_000)
    expect(s().sport.phase).toBe('final')
  })

  it('3x3 preset: one period, 12-second shot clock, no overtime clock', () => {
    const { run, s } = game('threeByThree')
    expect(s().timers.shot!.durationMs).toBe(12_000)
    expect(s().sport.options.pointValues).toEqual([1, 2])
    expect(run('period.next', {}, 1).changed).toBe(false)
  })

  it('NBA preset uses per-game timeouts that carry over halftime', () => {
    const { run, s } = game('nba')
    expect(s().sport.timeoutsLeft.home).toBe(7)
    run('timeout.take', { side: 'home' }, 1)
    run('period.next', {}, 2)
    run('period.next', {}, 3)
    expect(s().sport.timeoutsLeft.home).toBe(6)
  })

  it('possession arrow and action descriptions', () => {
    const { e, run, s } = game()
    run('team.update', { side: 'away', patch: { name: 'Tigers' } }, 1)
    run('possession.set', { side: 'away' }, 2)
    expect(s().sport.possession).toBe('away')
    const t = createTranslator('en')
    const describe = (type: string, payload: unknown) =>
      t.ref(describeAction(e.state, { type, payload })!)
    expect(describe('possession.set', { side: 'away' })).toBe('Possession → Tigers')
    expect(describe('score.add', { side: 'home', points: 3 })).toBe('Home +3')
  })

  it('undo of an old score keeps the running clock', () => {
    const { e, run, s } = game()
    run('score.add', { side: 'home', points: 2 }, 0)
    run('timer.start', { ids: ['game', 'shot'] }, 1_000)
    run('score.add', { side: 'away', points: 3 }, 2_000)
    // undo the away basket while the clock runs
    e.undo(5_000)
    expect(s().sport.score).toEqual({ home: 2, away: 0 })
    expect(isRunning(s().timers.game!)).toBe(true)
    expect(displayMsAt(s().timers.game!, 6_000)).toBe(595_000)
  })

  it('every shortcut key maps to one definition', () => {
    const keys = basketball.shortcuts.flatMap((d) => (d.hidden ? d.keys : []))
    const first = (k: string) => basketball.shortcuts.find((d) => d.keys.includes(k))!
    for (const k of keys) expect(first(k).hidden).toBe(true)
  })
})

describe('basketball shot clock controls', () => {
  it('holding 24 shows 24 and waits; releasing starts the countdown with a live game clock', () => {
    const { run, s } = game()
    run('timer.start', { ids: ['game', 'shot'] }, 1000)
    run('shot.reset', { ms: 24_000, hold: true }, 6000)
    expect(isRunning(s().timers.shot!)).toBe(false)
    expect(displayMsAt(s().timers.shot!, 9000)).toBe(24_000)
    run('shot.release', {}, 9000)
    expect(isRunning(s().timers.shot!)).toBe(true)
    expect(displayMsAt(s().timers.shot!, 10_000)).toBe(23_000)
    // A stray release changes nothing
    expect(run('shot.release', {}, 10_500).changed).toBe(false)
  })

  it('releasing with the game clock stopped waits for the start', () => {
    const { run, s } = game()
    run('shot.reset', { ms: 14_000, hold: true }, 1000)
    run('shot.release', {}, 2000)
    expect(isRunning(s().timers.shot!)).toBe(false)
    expect(displayMsAt(s().timers.shot!, 3000)).toBe(14_000)
  })

  it('switched off: hidden, not started with the game clock, silent', () => {
    const { run, s } = game()
    run('shot.toggle', { on: false }, 1000)
    expect(shotClockVisible(s(), 1000)).toBe(false)
    expect(basketball.silentTimers!(s(), 1000)).toEqual(['shot'])
    const start = basketball.shortcuts.find((d) => d.keys.includes('Space'))!
    const action = (start.run as (c: unknown) => { payload: { ids: string[] } })({
      state: s(),
      now: 2000,
    })
    expect(action.payload.ids).toEqual(['game'])
    run('shot.toggle', { on: true }, 3000)
    expect(shotClockVisible(s(), 3000)).toBe(true)
    expect(displayMsAt(s().timers.shot!, 3000)).toBe(24_000)
  })

  it('auto-off hides the shot clock once the game clock shows less', () => {
    const { run, s } = game()
    run('timer.set', { id: 'game', ms: 20_000 }, 1000)
    expect(shotClockVisible(s(), 1000)).toBe(false)
    run('shot.autoOff', { on: false }, 2000)
    expect(shotClockVisible(s(), 2000)).toBe(true)
    run('shot.autoOff', { on: true }, 3000)
    run('timer.set', { id: 'game', ms: 30_000 }, 4000)
    expect(shotClockVisible(s(), 4000)).toBe(true)
  })
})

describe('basketball period correction', () => {
  it('−/+ changes only the period number', () => {
    const { run, s } = game()
    run('score.add', { side: 'home', points: 2 }, 1)
    run('period.adjust', { delta: 1 }, 2)
    expect(s().sport).toMatchObject({ period: 2, score: { home: 2, away: 0 } })
    expect(s().timers.game!.durationMs).toBe(600_000)
    run('period.adjust', { delta: -1 }, 3)
    expect(run('period.adjust', { delta: -1 }, 4).changed).toBe(false)
    expect(s().sport.period).toBe(1)
  })
})

describe('basketball solo-board gestures', () => {
  const act = (
    g: ReturnType<typeof game>,
    a: { type: string; payload: unknown } | null,
    when: number,
  ) => {
    expect(a).not.toBeNull()
    return g.run(a!.type, a!.payload, when)
  }
  const ctx = (g: ReturnType<typeof game>, side?: 'home') => ({
    state: g.s(),
    now: 0,
    ...(side ? { side } : {}),
  })

  it('swiping the shot clock left resets it to 24, right to 14', () => {
    const g = game()
    g.run('timer.adjust', { ids: ['shot'], deltaMs: -10_000 }, 1)
    act(g, basketball.swipeX!.shot!(ctx(g), 1) as never, 2)
    expect(displayMsAt(g.s().timers.shot!, 2)).toBe(14_000)
    act(g, basketball.swipeX!.shot!(ctx(g), -1) as never, 3)
    expect(displayMsAt(g.s().timers.shot!, 3)).toBe(24_000)
  })

  it('tapping team fouls counts up to the penalty and starts again at 0', () => {
    const g = game()
    const seen: number[] = []
    for (let i = 0; i < 7; i++) {
      act(g, basketball.tap!.fouls!(ctx(g, 'home')) as never, i + 1)
      seen.push(g.s().sport.teamFouls.home)
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 0, 1])
  })

  it('tapping timeouts takes them (stopping the clocks), then clears them', () => {
    const g = game()
    g.run('timer.start', { ids: ['game', 'shot'] }, 1)
    act(g, basketball.tap!.timeouts!(ctx(g, 'home')) as never, 2)
    expect(isRunning(g.s().timers.game!)).toBe(false)
    act(g, basketball.tap!.timeouts!(ctx(g, 'home')) as never, 3)
    expect(g.s().sport.timeoutsLeft.home).toBe(0)
    act(g, basketball.tap!.timeouts!(ctx(g, 'home')) as never, 4)
    expect(g.s().sport.timeoutsLeft.home).toBe(2)
    // One undo brings the used timeouts back
    g.e.undo(5)
    expect(g.s().sport.timeoutsLeft.home).toBe(0)
  })
})

describe('basketball shot clock taps (solo board)', () => {
  it('a tap stops the shot clock alone and restarts it; a double tap switches it off and on', () => {
    const sport = basketball
    const e = BoardEngine.create({
      boardId: 'b',
      sportId: 'basketball',
      locale: 'en',
      theme: 'x',
      at: 0,
    })
    const owner: Actor = { kind: 'client', clientId: 'c', name: 'A', role: 'owner' }
    const go = (
      a: Parameters<typeof e.dispatch>[0] | Parameters<typeof e.dispatch>[0][] | null,
      at: number,
    ) => e.dispatch(a as Parameters<typeof e.dispatch>[0], { at, actor: owner })
    go({ type: 'timer.start', payload: { ids: ['game', 'shot'] } }, 1)
    const st = () => e.state as BoardState<BasketballState>
    const tap = () => sport.tap!.shot!({ state: st(), now: 2 })
    go(tap(), 2)
    expect(isRunning(e.state.timers.shot!)).toBe(false)
    expect(isRunning(e.state.timers.game!)).toBe(true)
    go(tap(), 3)
    expect(isRunning(e.state.timers.shot!)).toBe(true)

    const double = () => sport.doubleTap!.shot!({ state: st(), now: 4 })
    go(double(), 4)
    expect(st().sport.shotClockOn).toBe(false)
    go(double(), 5)
    expect(st().sport.shotClockOn).toBe(true)
  })
})
