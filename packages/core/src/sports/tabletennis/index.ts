import { defineRacketSport, type RacketOptions, type RacketState } from '../shared/racket.ts'

export {
  alternatingServer,
  currentGame,
  currentGameWinner,
  gamesWonBy,
  matchWinner,
} from '../shared/racket.ts'
export type TableTennisOptions = RacketOptions
export type TableTennisState = RacketState

export const tabletennis = defineRacketSport({
  id: 'tabletennis',
  icon: 'IconPingPong',
  defaultLayout: 'tabletennis-classic',
  defaultOptions: { pointsToWin: 11, cap: null, gamesToWin: 3, serveRule: 'alternate' },
  presets: [
    {
      id: 'bo5',
      label: { key: 'tabletennis.presets.bo5' },
      options: { pointsToWin: 11, cap: null, gamesToWin: 3, serveRule: 'alternate' },
    },
    {
      id: 'bo7',
      label: { key: 'tabletennis.presets.bo7' },
      options: { pointsToWin: 11, cap: null, gamesToWin: 4, serveRule: 'alternate' },
    },
    {
      id: 'bo3',
      label: { key: 'tabletennis.presets.bo3' },
      options: { pointsToWin: 11, cap: null, gamesToWin: 2, serveRule: 'alternate' },
    },
  ],
})
