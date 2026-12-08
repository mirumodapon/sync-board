import { describe, expect, it } from 'vite-plus/test'
import type { TeamSide } from '../../types/common.ts'
import { pointLabel, tennisScore, type TennisOptions, type TennisState } from './index.ts'

const H: TeamSide = 'home'
const A: TeamSide = 'away'
const opts = (o: Partial<TennisOptions> = {}): TennisOptions => ({
  setsToWin: 2,
  noAd: false,
  finalSet: 'tiebreak',
  ...o,
})
const st = (points: TeamSide[], o?: Partial<TennisOptions>): TennisState => ({
  options: opts(o),
  points,
  firstServer: H,
})
const rep = (side: TeamSide, n: number) => Array<TeamSide>(n).fill(side)
/** A game won by `side` to love. */
const game = (side: TeamSide) => rep(side, 4)

describe('tennis scoring', () => {
  it('counts 15/30/40 and wins a game at four points', () => {
    let sc = tennisScore(st([H, H, A]))
    expect(pointLabel(sc, H, false)).toBe('30')
    expect(pointLabel(sc, A, false)).toBe('15')
    sc = tennisScore(st(game(H)))
    expect(sc.games).toEqual({ home: 1, away: 0 })
    expect(sc.points).toEqual({ home: 0, away: 0 })
  })

  it('needs two clear points after deuce; no-ad decides at 40–40', () => {
    const deuce = [...rep(H, 3), ...rep(A, 3)]
    let sc = tennisScore(st([...deuce, H]))
    expect(pointLabel(sc, H, false)).toBe('AD')
    expect(sc.games.home).toBe(0)
    sc = tennisScore(st([...deuce, H, A, H, H]))
    expect(sc.games.home).toBe(1)
    sc = tennisScore(st([...deuce, A], { noAd: true }))
    expect(sc.games.away).toBe(1)
  })

  it('alternates the server every game', () => {
    expect(tennisScore(st([])).server).toBe(H)
    expect(tennisScore(st(game(A))).server).toBe(A)
    expect(tennisScore(st([...game(A), ...game(A)])).server).toBe(H)
  })

  it('wins a set 6–4 and plays a tiebreak at 6–6', () => {
    const sixFour = [
      ...rep(H, 0),
      ...Array.from({ length: 4 }, () => [...game(H), ...game(A)]).flat(),
      ...game(H),
      ...game(H),
    ]
    let sc = tennisScore(st(sixFour))
    expect(sc.sets).toEqual([{ home: 6, away: 4 }])
    const sixAll = Array.from({ length: 6 }, () => [...game(H), ...game(A)]).flat()
    sc = tennisScore(st(sixAll))
    expect(sc.tiebreak).toBe('set')
    // Twelve games alternate from home (home serves odd games): home opens the tiebreak.
    expect(sc.server).toBe(H)
    sc = tennisScore(st([...sixAll, ...rep(H, 7)]))
    expect(sc.sets).toEqual([{ home: 7, away: 6 }])
    // Tiebreak needs a two-point lead
    sc = tennisScore(st([...sixAll, ...rep(H, 6), ...rep(A, 6), H]))
    expect(sc.tiebreak).toBe('set')
    expect(sc.points).toEqual({ home: 7, away: 6 })
  })

  it('serves one point then two each in a tiebreak', () => {
    const sixAll = Array.from({ length: 6 }, () => [...game(H), ...game(A)]).flat()
    const servers = [0, 1, 2, 3, 4, 5].map((n) => tennisScore(st([...sixAll, ...rep(H, n)])).server)
    const first = servers[0]!
    const second = first === H ? A : H
    expect(servers).toEqual([first, second, second, first, first, second])
  })

  it('wins the match and ignores later points; a match tiebreak decides at one set all', () => {
    const set = (w: TeamSide) => rep(w, 24)
    let sc = tennisScore(st([...set(H), ...set(H)]))
    expect(sc.winner).toBe(H)
    sc = tennisScore(st([...set(H), ...set(A)], { finalSet: 'super' }))
    expect(sc.tiebreak).toBe('match')
    sc = tennisScore(st([...set(H), ...set(A), ...rep(A, 10)], { finalSet: 'super' }))
    expect(sc.winner).toBe(A)
    expect(sc.sets.at(-1)).toEqual({ home: 0, away: 1 })
  })
})
