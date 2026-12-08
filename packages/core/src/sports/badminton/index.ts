import {
  currentGame,
  defineRacketSport,
  type RacketOptions,
  type RacketState,
} from '../shared/racket.ts'

export {
  alternatingServer,
  currentGame,
  currentGameWinner,
  gamesWonBy,
  matchWinner,
  rule,
} from '../shared/racket.ts'
export type BadmintonOptions = RacketOptions
export type BadmintonState = RacketState

/** The server stands in the right court on an even score. */
export const serveCourt = (s: BadmintonState): 'right' | 'left' =>
  currentGame(s)[s.serving] % 2 === 0 ? 'right' : 'left'

export const badminton = defineRacketSport({
  id: 'badminton',
  icon: 'IconFeather',
  defaultLayout: 'badminton-classic',
  defaultOptions: { pointsToWin: 21, cap: 30, gamesToWin: 2, serveRule: 'winner' },
  presets: [
    {
      id: 'bo3',
      label: { key: 'badminton.presets.bo3' },
      options: { pointsToWin: 21, cap: 30, gamesToWin: 2, serveRule: 'winner' },
    },
    {
      id: 'single',
      label: { key: 'badminton.presets.single' },
      options: { pointsToWin: 21, cap: 30, gamesToWin: 1, serveRule: 'winner' },
    },
    {
      id: 'short15',
      label: { key: 'badminton.presets.short15' },
      options: { pointsToWin: 15, cap: 21, gamesToWin: 2, serveRule: 'winner' },
    },
  ],
})
