import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import type { Actor } from '../../types/action.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

describe('__id__', () => {
  it('adds points', () => {
    const e = BoardEngine.create({ boardId: 'b', sportId: '__id__', locale: 'en', theme: 'catppuccin-mocha', at: 0 })
    e.dispatch({ type: 'score.add', payload: { side: 'home', points: 1 } }, { at: 1, actor })
    expect((e.state.sport as { score: { home: number } }).score.home).toBe(1)
  })
})
