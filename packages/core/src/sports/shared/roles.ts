import type { ControlRole } from '../../engine/sport.ts'

/**
 * The usual split of a control panel without clocks: one person keeps the score, another runs
 * the match (next set / game, new match, the signal buttons).
 */
export const scorerAndMatch = (match: string[], score: string[] = ['score']): ControlRole[] => [
  { id: 'scorer', label: { key: 'roles.scorer' }, sections: score },
  { id: 'match', label: { key: 'roles.match' }, sections: [...match, 'signal'] },
]
