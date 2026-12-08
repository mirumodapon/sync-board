import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import type { TeamSide } from '../../types/common.ts'
import { currentGameWinner, matchWinner, tabletennis, type TableTennisState } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function play(preset: string) {
  const options = {
    ...tabletennis.defaultOptions,
    ...tabletennis.presets!.find((p) => p.id === preset)!.options,
  }
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'tabletennis',
    options,
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as TableTennisState
  const points = (side: TeamSide, n: number) => {
    for (let i = 0; i < n; i++) run('point.add', { side, delta: 1 })
  }
  /** Alternate points: a b a b ... */
  const rally = (n: number) => {
    for (let i = 0; i < n; i++) run('point.add', { side: i % 2 ? 'away' : 'home', delta: 1 })
  }
  return { run, s, points, rally }
}

describe('table tennis', () => {
  it('11 points with deuce', () => {
    const { s, rally, points } = play('bo5')
    rally(20) // 10-10
    points('home', 1)
    expect(currentGameWinner(s())).toBeNull()
    points('home', 1)
    expect(currentGameWinner(s())).toBe('home')
  })

  it('serve changes every two points', () => {
    const { s, points } = play('bo5')
    const servers: TeamSide[] = []
    for (let i = 0; i < 6; i++) {
      servers.push(s().serving)
      points('home', 1)
    }
    expect(servers).toEqual(['home', 'home', 'away', 'away', 'home', 'home'])
  })

  it('serve changes every point from 10-10', () => {
    const { s, rally, points } = play('bo5')
    rally(20) // 10-10
    const servers: TeamSide[] = []
    for (const side of ['home', 'away', 'home', 'away'] as const) {
      servers.push(s().serving)
      points(side, 1) // 11-10, 11-11, 12-11, 12-12
    }
    expect(servers).toEqual(['home', 'away', 'home', 'away'])
  })

  it('choosing the server keeps the rotation consistent', () => {
    const { s, points, run } = play('bo5')
    run('serve.set', { side: 'away' })
    expect(s().serving).toBe('away')
    points('home', 1)
    expect(s().serving).toBe('away')
    points('home', 1)
    expect(s().serving).toBe('home')
  })

  it('the other player serves first in the next game; best of five', () => {
    const { s, points, run } = play('bo5')
    points('home', 11)
    run('game.next')
    expect(s().serving).toBe('away')
    points('home', 11)
    run('game.next')
    points('home', 11)
    expect(matchWinner(s())).toBe('home')
    expect(run('game.next')).toMatchObject({ changed: false })
  })
})
