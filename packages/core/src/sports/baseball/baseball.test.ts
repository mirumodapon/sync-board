import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import { batting, gameOver, inningOf, isTop, totalRuns, type BaseballState } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function game(options?: object) {
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'baseball',
    options,
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as BaseballState
  const outs = (n: number) => {
    for (let i = 0; i < n; i++) run('play.out')
  }
  return { run, s, outs }
}

describe('baseball', () => {
  it('starts in the top of the 1st with the visitors batting', () => {
    const { s } = game()
    expect([inningOf(s()), isTop(s()), batting(s())]).toEqual([1, true, 'away'])
  })

  it('four balls walk the batter; runners advance only when forced', () => {
    const { run, s } = game()
    run('base.toggle', { base: 1 }) // runner on 2nd
    for (let i = 0; i < 4; i++) run('pitch.ball')
    expect(s().bases).toEqual([true, true, false])
    expect(s().balls).toBe(0)
    // Bases loaded: a walk forces in a run
    run('base.toggle', { base: 2 })
    run('play.walk')
    expect(totalRuns(s(), 'away')).toBe(1)
    expect(s().bases).toEqual([true, true, true])
  })

  it('three strikes are an out; a foul never makes the third strike', () => {
    const { run, s } = game()
    run('pitch.foul')
    run('pitch.foul')
    run('pitch.foul')
    expect(s().strikes).toBe(2)
    expect(s().outs).toBe(0)
    run('pitch.strike')
    expect(s().outs).toBe(1)
    expect(s().strikes).toBe(0)
  })

  it('three outs switch sides and clear the bases', () => {
    const { run, s, outs } = game()
    run('base.toggle', { base: 0 })
    outs(3)
    expect([inningOf(s()), isTop(s()), batting(s())]).toEqual([1, false, 'home'])
    expect(s().bases).toEqual([false, false, false])
    expect(s().outs).toBe(0)
  })

  it('home leading after the top of the last inning: game over without batting', () => {
    const { run, s, outs } = game({ innings: 7, extraRunner: 'none' })
    run('runs.add', { side: 'home', delta: 1 })
    for (let i = 0; i < 13; i++) outs(3) // through the top of the 7th
    expect([inningOf(s()), isTop(s())]).toEqual([7, false])
    expect(gameOver(s())).toBe('home')
    expect(run('pitch.ball')).toMatchObject({ changed: false })
  })

  it('walk-off: home takes the lead in the bottom of the last inning', () => {
    const { run, s, outs } = game({ innings: 7, extraRunner: 'none' })
    run('runs.add', { side: 'away', delta: 1 })
    for (let i = 0; i < 13; i++) outs(3)
    expect(gameOver(s())).toBeNull()
    run('runs.add', { side: 'home', delta: 1 })
    expect(gameOver(s())).toBeNull() // tied
    run('runs.add', { side: 'home', delta: 1 })
    expect(gameOver(s())).toBe('home')
  })

  it('a tie goes to extra innings with the chosen runners; an untied inning ends it', () => {
    const { run, s, outs } = game({ innings: 7, extraRunner: 'second' })
    for (let i = 0; i < 14; i++) outs(3)
    expect([inningOf(s()), isTop(s())]).toEqual([8, true])
    expect(gameOver(s())).toBeNull()
    expect(s().bases).toEqual([false, true, false])
    run('runs.add', { side: 'away', delta: 1 })
    outs(3)
    outs(3)
    expect(gameOver(s())).toBe('away')
  })

  it('records runs in the inning they score and removes corrections from the latest', () => {
    const { run, s, outs } = game()
    run('runs.add', { side: 'away', delta: 1 })
    outs(3)
    outs(3)
    run('runs.add', { side: 'away', delta: 1 })
    run('runs.add', { side: 'away', delta: 1 })
    expect(s().runs.away).toEqual([1, 2])
    run('runs.add', { side: 'away', delta: -1 })
    expect(s().runs.away).toEqual([1, 1])
  })
})
