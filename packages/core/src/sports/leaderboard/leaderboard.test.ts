import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'
import { ranked, type LeaderboardState } from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function board(options?: object) {
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'leaderboard',
    options,
    locale: 'en',
    theme: 'x',
    at: 0,
  })
  let at = 1
  const run = (type: string, payload: unknown = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as LeaderboardState
  return { run, s }
}

describe('leaderboard', () => {
  it('starts with four entries, all ranked first', () => {
    const { s } = board()
    expect(s().entries).toHaveLength(4)
    expect(ranked(s()).map((e) => e.rank)).toEqual([1, 1, 1, 1])
  })

  it('ranks by score; ties share a rank and keep creation order', () => {
    const { run, s } = board()
    run('entry.score', { id: 'e3', delta: 5 })
    run('entry.score', { id: 'e2', delta: 2 })
    run('entry.score', { id: 'e4', delta: 2 })
    expect(ranked(s()).map((e) => [e.id, e.rank])).toEqual([
      ['e3', 1],
      ['e2', 2],
      ['e4', 2],
      ['e1', 4],
    ])
  })

  it('lowest-first order puts the smallest value on top', () => {
    const { run, s } = board({ order: 'asc', step: 1 })
    run('entry.set', { id: 'e1', score: 90 })
    run('entry.set', { id: 'e2', score: 75 })
    run('entry.set', { id: 'e3', score: 80 })
    run('entry.set', { id: 'e4', score: 100 })
    expect(ranked(s()).map((e) => e.id)).toEqual(['e2', 'e3', 'e1', 'e4'])
  })

  it('adds, renames, recolours and removes entries; the spotlight follows', () => {
    const { run, s } = board()
    run('entry.add')
    expect(s().entries.at(-1)).toMatchObject({ id: 'e5', no: 5, name: '' })
    run('entry.rename', { id: 'e5', name: '  Owls  ' })
    expect(s().entries.at(-1)!.name).toBe('Owls')
    run('entry.color', { id: 'e5', color: '#ABCDEF' })
    expect(s().entries.at(-1)!.color).toBe('#abcdef')
    run('entry.highlight', { id: 'e5' })
    expect(s().highlight).toBe('e5')
    run('entry.remove', { id: 'e5' })
    expect(s().entries).toHaveLength(4)
    expect(s().highlight).toBeNull()
    // Numbers are not reused
    run('entry.add')
    expect(s().entries.at(-1)!.id).toBe('e6')
  })

  it('ignores unknown entries and no-op changes', () => {
    const { run } = board()
    expect(run('entry.score', { id: 'nope', delta: 1 })).toMatchObject({ changed: false })
    expect(run('entry.rename', { id: 'e1', name: '' })).toMatchObject({ changed: false })
    expect(run('scores.reset')).toMatchObject({ changed: false })
  })

  it('resets every score and changes options', () => {
    const { run, s } = board()
    run('entry.score', { id: 'e1', delta: 10 })
    run('scores.reset')
    expect(s().entries.every((e) => e.score === 0)).toBe(true)
    run('options.set', { step: 5 })
    expect(s().options).toEqual({ order: 'desc', step: 5 })
  })

  it('caps the number of entries', () => {
    const { run, s } = board()
    for (let i = 0; i < 50; i++) run('entry.add')
    expect(s().entries).toHaveLength(40)
  })
})
