import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import type { TeamSide } from '../../types/common.ts'
import {
  currentSet,
  currentSetWinner,
  matchWinner,
  setsWon,
  type VolleyballState,
} from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function match(options?: object) {
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'volleyball',
    options,
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as VolleyballState
  const points = (side: TeamSide, n: number) => {
    for (let i = 0; i < n; i++) run('point.add', { side, delta: 1 })
  }
  return { e, run, s, points }
}

describe('volleyball', () => {
  it('wins a set at 25 with a two-point lead', () => {
    const { s, points } = match()
    points('home', 24)
    points('away', 23)
    expect(currentSetWinner(s())).toBeNull()
    points('home', 1)
    expect(currentSetWinner(s())).toBe('home')
  })

  it('goes past 25 until someone leads by two', () => {
    const { s, points, run } = match()
    points('home', 24)
    points('away', 24)
    points('home', 1) // 25-24
    expect(currentSetWinner(s())).toBeNull()
    points('away', 2) // 25-26
    expect(currentSetWinner(s())).toBeNull()
    points('away', 1) // 25-27
    expect(currentSetWinner(s())).toBe('away')
    // no more points once the set is over
    expect(run('point.add', { side: 'home', delta: 1 })).toMatchObject({ ok: true, changed: false })
  })

  it('the rally winner serves (side-out changes serve)', () => {
    const { s, points } = match()
    points('home', 1)
    expect(s().serving).toBe('home')
    points('away', 1)
    expect(s().serving).toBe('away')
    expect(s().firstServer).toBe('home')
  })

  it('next set: the other team serves first, timeouts refill', () => {
    const { s, points, run } = match()
    run('timeout.take', { side: 'home' })
    points('home', 25)
    run('set.next')
    expect(s().sets).toHaveLength(2)
    expect(currentSet(s())).toEqual({ home: 0, away: 0 })
    expect(s().serving).toBe('away')
    expect(s().timeoutsLeft.home).toBe(2)
  })

  it('set.next is refused while the set is still being played', () => {
    const { s, points, run } = match()
    points('home', 10)
    expect(run('set.next')).toMatchObject({ ok: true, changed: false })
    expect(s().sets).toHaveLength(1)
  })

  it('deciding set goes to 15, match ends at 3 sets', () => {
    const { s, points, run } = match()
    for (const side of ['home', 'away', 'home', 'away'] as const) {
      points(side, 25)
      run('set.next')
    }
    expect(setsWon(s())).toEqual({ home: 2, away: 2 })
    points('home', 14)
    points('away', 13)
    expect(currentSetWinner(s())).toBeNull()
    points('home', 1)
    expect(currentSetWinner(s())).toBe('home')
    expect(matchWinner(s())).toBe('home')
    expect(run('set.next')).toMatchObject({ changed: false })
  })

  it('beach preset: best of three to 21, third set to 15', () => {
    const { s, points, run } = match({
      setsToWin: 2,
      pointsPerSet: 21,
      decidingSetPoints: 15,
      timeoutsPerSet: 1,
    })
    points('home', 21)
    run('set.next')
    points('away', 21)
    run('set.next')
    points('away', 15)
    expect(matchWinner(s())).toBe('away')
  })

  it('removing a point reopens a finished set', () => {
    const { s, points, run } = match()
    points('home', 25)
    run('point.add', { side: 'home', delta: -1 })
    expect(currentSetWinner(s())).toBeNull()
  })
})

describe('volleyball sets won correction', () => {
  it('−/+ corrects sets won, never below zero or past the match', () => {
    const { run, s } = match()
    expect(run('sets.adjust', { side: 'home', delta: -1 })).toMatchObject({ changed: false })
    run('sets.adjust', { side: 'home', delta: 1 })
    run('sets.adjust', { side: 'home', delta: 1 })
    expect(setsWon(s())).toEqual({ home: 2, away: 0 })
    run('sets.adjust', { side: 'home', delta: 1 })
    expect(matchWinner(s())).toBe('home')
    expect(run('sets.adjust', { side: 'home', delta: 1 })).toMatchObject({ changed: false })
    run('sets.adjust', { side: 'home', delta: -1 })
    expect(matchWinner(s())).toBeNull()
  })
})
