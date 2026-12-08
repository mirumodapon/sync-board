import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import type { ScoreboardState } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function board() {
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'scoreboard',
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as ScoreboardState
  return { run, s }
}

describe('scoreboard', () => {
  it('keeps scores and games at zero or above', () => {
    const { run, s } = board()
    run('score.add', { side: 'home', delta: 3 })
    run('score.add', { side: 'away', delta: -1 })
    run('games.add', { side: 'away', delta: 1 })
    expect(s().score).toEqual({ home: 3, away: 0 })
    expect(s().games).toEqual({ home: 0, away: 1 })
  })

  it('clears scores but keeps games; next match clears both and counts up', () => {
    const { run, s } = board()
    run('score.add', { side: 'home', delta: 2 })
    run('games.add', { side: 'home', delta: 1 })
    run('score.clear')
    expect(s().score).toEqual({ home: 0, away: 0 })
    expect(s().games.home).toBe(1)
    run('match.next')
    expect(s()).toMatchObject({ match: 2, games: { home: 0, away: 0 } })
  })

  it('match number never goes below 1', () => {
    const { run, s } = board()
    expect(run('match.add', { delta: -1 })).toMatchObject({ changed: false })
    run('match.add', { delta: 1 })
    expect(s().match).toBe(2)
  })
})
