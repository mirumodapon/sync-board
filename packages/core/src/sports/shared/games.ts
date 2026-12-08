import type { TeamSide } from '../../types/common.ts'

/** Points of one set / game. */
export type GameScore = Record<TeamSide, number>

export interface GameRule {
  /** Points needed (25 volleyball, 21 badminton, 11 table tennis). */
  target: number
  /** Lead required to win (usually 2). */
  winBy: number
  /** Hard cap where the next point wins regardless of lead (badminton: 30). */
  cap: number | null
}

/** Winner of a single set / game, or null while it is still being played. */
export function gameWinner(score: GameScore, rule: GameRule): TeamSide | null {
  const { home, away } = score
  const top = Math.max(home, away)
  if (rule.cap !== null && top >= rule.cap) return home > away ? 'home' : 'away'
  if (top >= rule.target && Math.abs(home - away) >= rule.winBy)
    return home > away ? 'home' : 'away'
  return null
}

/** Sets / games won by each side among finished ones. */
export function gamesWon(games: GameScore[], ruleOf: (index: number) => GameRule): GameScore {
  const won = { home: 0, away: 0 }
  games.forEach((g, i) => {
    const w = gameWinner(g, ruleOf(i))
    if (w) won[w]++
  })
  return won
}

export const emptyGame = (): GameScore => ({ home: 0, away: 0 })

/** Adds a manual correction (−/+ on sets / games won) to the computed count, never below zero. */
export function withAdjust(won: GameScore, adjust: GameScore | undefined): GameScore {
  if (!adjust) return won
  return { home: Math.max(0, won.home + adjust.home), away: Math.max(0, won.away + adjust.away) }
}
