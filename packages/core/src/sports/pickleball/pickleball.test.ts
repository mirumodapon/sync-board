import { describe, expect, it } from 'vite-plus/test'
import type { TeamSide } from '../../types/common.ts'
import {
  callout,
  gamesWon,
  pickleballScore,
  type PickleballOptions,
  type PickleballState,
} from './index.ts'

const H: TeamSide = 'home'
const A: TeamSide = 'away'
const st = (rallies: TeamSide[], o: Partial<PickleballOptions> = {}): PickleballState => ({
  options: { pointsToWin: 11, gamesToWin: 2, doubles: true, rally: false, ...o },
  rallies,
  firstServer: H,
})
const rep = (side: TeamSide, n: number) => Array<TeamSide>(n).fill(side)

describe('pickleball', () => {
  it('starts doubles at 0–0–2 and only the serving side scores', () => {
    expect(callout(st([]))).toBe('0–0–2')
    let sc = pickleballScore(st([H, H]))
    expect(sc.score).toEqual({ home: 2, away: 0 })
    // Serving side loses with server 2 at the start: side out to away, server 1
    sc = pickleballScore(st([H, H, A]))
    expect(sc.score).toEqual({ home: 2, away: 0 })
    expect(sc.serving).toBe(A)
    expect(sc.serverNo).toBe(1)
    expect(callout(st([H, H, A]))).toBe('0–2–1')
    // Away loses with server 1: server 2; loses again: side out
    expect(pickleballScore(st([H, H, A, H])).serverNo).toBe(2)
    expect(pickleballScore(st([H, H, A, H, H])).serving).toBe(H)
  })

  it('singles: every lost serve is a side out', () => {
    const sc = pickleballScore(st([H, A], { doubles: false }))
    expect(sc.serving).toBe(A)
    expect(sc.score).toEqual({ home: 1, away: 0 })
    expect(callout(st([H, A], { doubles: false }))).toBe('0–1')
  })

  it('rally scoring: every rally scores and the winner serves', () => {
    const sc = pickleballScore(st([A, A, H], { rally: true }))
    expect(sc.score).toEqual({ home: 1, away: 2 })
    expect(sc.serving).toBe(H)
  })

  it('wins a game by two, the other side serves first next game, then the match', () => {
    let sc = pickleballScore(st(rep(H, 11)))
    expect(sc.games).toEqual([{ home: 11, away: 0 }])
    expect(sc.serving).toBe(A)
    expect(sc.serverNo).toBe(2)
    // Away serves first in game two and wins it 11–0; home serves first in game three and wins
    sc = pickleballScore(st([...rep(H, 11), ...rep(A, 11), ...rep(H, 11)]))
    expect(gamesWon(sc)).toEqual({ home: 2, away: 1 })
    expect(sc.winner).toBe(H)
  })

  it('needs a two-point lead', () => {
    const r = st([...rep(H, 10), ...rep(A, 10), H], { rally: true })
    const sc = pickleballScore(r)
    expect(sc.games).toHaveLength(0)
    expect(sc.score).toEqual({ home: 11, away: 10 })
  })
})
