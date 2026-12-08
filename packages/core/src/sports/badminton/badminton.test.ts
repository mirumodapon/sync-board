import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import type { TeamSide } from '../../types/common.ts'
import {
  badminton,
  currentGameWinner,
  gamesWonBy,
  matchWinner,
  serveCourt,
  type BadmintonState,
} from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function play(preset: string) {
  const options = {
    ...badminton.defaultOptions,
    ...badminton.presets!.find((p) => p.id === preset)!.options,
  }
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'badminton',
    options,
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as BadmintonState
  const points = (side: TeamSide, n: number) => {
    for (let i = 0; i < n; i++) run('point.add', { side, delta: 1 })
  }
  /** Alternate points: a b a b ... */
  const rally = (n: number) => {
    for (let i = 0; i < n; i++) run('point.add', { side: i % 2 ? 'away' : 'home', delta: 1 })
  }
  return { run, s, points, rally }
}

describe('badminton', () => {
  it('21 with a two-point lead', () => {
    const { s, points } = play('bo3')
    points('home', 20)
    points('away', 20)
    points('home', 1)
    expect(currentGameWinner(s())).toBeNull()
    points('home', 1)
    expect(currentGameWinner(s())).toBe('home')
  })

  it('capped at 30: 30-29 wins', () => {
    const { s, rally, points } = play('bo3')
    rally(58) // 29-29
    expect(currentGameWinner(s())).toBeNull()
    points('away', 1)
    expect(currentGameWinner(s())).toBe('away')
  })

  it('rally winner serves; court follows the server score', () => {
    const { s, points } = play('bo3')
    expect(s().serving).toBe('home')
    expect(serveCourt(s())).toBe('right')
    points('home', 1)
    expect(serveCourt(s())).toBe('left')
    points('away', 1)
    expect(s().serving).toBe('away')
  })

  it('game winner serves first in the next game; best of three', () => {
    const { s, points, run } = play('bo3')
    points('away', 21)
    run('game.next')
    expect(s().serving).toBe('away')
    points('home', 21)
    run('game.next')
    points('home', 21)
    expect(gamesWonBy(s())).toEqual({ home: 2, away: 1 })
    expect(matchWinner(s())).toBe('home')
  })
})

describe('badminton games won correction', () => {
  it('−/+ corrects games won', () => {
    const { run, s } = play('bo3')
    run('games.adjust', { side: 'away', delta: 1 })
    expect(gamesWonBy(s())).toEqual({ home: 0, away: 1 })
    run('games.adjust', { side: 'away', delta: 1 })
    expect(matchWinner(s())).toBe('away')
    run('games.adjust', { side: 'away', delta: -1 })
    expect(matchWinner(s())).toBeNull()
  })
})
