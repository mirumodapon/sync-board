import * as v from 'valibot'
import type { MessageParam } from '../../i18n/types.ts'
import { defineSport } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import { emptyGame, gameWinner, gamesWon, type GameRule, type GameScore } from '../shared/games.ts'

/**
 * Rally-point racket sports. Badminton and table tennis differ only in options:
 * - badminton: 21 points, cap 30, the rally winner serves
 * - table tennis: 11 points, no cap, serve alternates every 2 points (every point from 10-10)
 */
export interface BadmintonOptions {
  pointsToWin: number
  /** Next point wins at this score (badminton 30); null = no cap. */
  cap: number | null
  gamesToWin: number
  serveRule: 'winner' | 'alternate'
}

export interface BadmintonState {
  options: BadmintonOptions
  /** Every game so far; the last one is the current game. */
  games: GameScore[]
  serving: TeamSide
  /** Who served first in the current game. */
  firstServer: TeamSide
}

const other = (s: TeamSide): TeamSide => (s === 'home' ? 'away' : 'home')

export const rule = (o: BadmintonOptions): GameRule => ({
  target: o.pointsToWin,
  winBy: 2,
  cap: o.cap,
})
export const currentGame = (s: BadmintonState) => s.games[s.games.length - 1]!
export const gamesWonBy = (s: BadmintonState) => gamesWon(s.games, () => rule(s.options))
export const currentGameWinner = (s: BadmintonState) => gameWinner(currentGame(s), rule(s.options))
export function matchWinner(s: BadmintonState): TeamSide | null {
  const w = gamesWonBy(s)
  return w.home >= s.options.gamesToWin ? 'home' : w.away >= s.options.gamesToWin ? 'away' : null
}

/** Table tennis: who serves at this score, given who served first. */
export function alternatingServer(
  score: GameScore,
  first: TeamSide,
  pointsToWin: number,
): TeamSide {
  const total = score.home + score.away
  const deuce = pointsToWin - 1
  const turn =
    score.home >= deuce && score.away >= deuce ? deuce + (total - 2 * deuce) : Math.floor(total / 2)
  return turn % 2 === 0 ? first : other(first)
}

/** Badminton: the server stands in the right court on an even score. */
export const serveCourt = (s: BadmintonState): 'right' | 'left' =>
  currentGame(s)[s.serving] % 2 === 0 ? 'right' : 'left'

const team = (state: BoardState<BadmintonState>, side: TeamSide): MessageParam =>
  state.teams?.[side].name || { key: side === 'home' ? 'common.home' : 'common.away' }

const point = (side: TeamSide, delta: 1 | -1) => () => ({
  type: 'point.add',
  payload: { side, delta },
})
const finished = (s: BadmintonState) => Boolean(currentGameWinner(s) || matchWinner(s))

export const badminton = defineSport<BadmintonState, BadmintonOptions>({
  id: 'badminton',
  version: 1,
  teams: true,
  icon: 'IconPingPong',
  defaultLayout: 'badminton-classic',
  optionsSchema: v.object({
    pointsToWin: v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(50)),
    cap: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(60))),
    gamesToWin: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(5)),
    serveRule: v.picklist(['winner', 'alternate']),
  }),
  defaultOptions: { pointsToWin: 21, cap: 30, gamesToWin: 2, serveRule: 'winner' },
  presets: [
    {
      id: 'badminton',
      label: { key: 'badminton.presets.badminton' },
      options: { pointsToWin: 21, cap: 30, gamesToWin: 2, serveRule: 'winner' },
    },
    {
      id: 'tableTennis5',
      label: { key: 'badminton.presets.tableTennis5' },
      options: { pointsToWin: 11, cap: null, gamesToWin: 3, serveRule: 'alternate' },
    },
    {
      id: 'tableTennis7',
      label: { key: 'badminton.presets.tableTennis7' },
      options: { pointsToWin: 11, cap: null, gamesToWin: 4, serveRule: 'alternate' },
    },
  ],
  createInitialState: (options) => ({
    sport: { options, games: [emptyGame()], serving: 'home', firstServer: 'home' },
    timers: {},
  }),
  actions: {
    'point.add': {
      schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: p.delta > 0 ? 'badminton.history.point' : 'badminton.history.pointRemoved',
        params: { team: team(state, p.side) },
      }),
    },
    'serve.set': {
      schema: v.object({ side: v.picklist(['home', 'away']) }),
      describe: (p, state) => ({
        key: 'badminton.history.serve',
        params: { team: team(state, p.side) },
      }),
    },
    'game.next': {
      schema: v.object({}),
      describe: (_p, state) => ({
        key: 'badminton.history.nextGame',
        params: { n: state.sport.games.length + 1 },
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const p = action.payload as { side: TeamSide; delta: 1 | -1 }
    const o = s.options
    const with_ = (patch: Partial<BadmintonState>) => ({ ...state, sport: { ...s, ...patch } })
    switch (action.type) {
      case 'point.add': {
        if (p.delta > 0 && finished(s)) return state
        const cur = currentGame(s)
        const next = { ...cur, [p.side]: Math.max(0, cur[p.side] + p.delta) }
        if (next[p.side] === cur[p.side]) return state
        const games = [...s.games.slice(0, -1), next]
        const serving =
          o.serveRule === 'alternate'
            ? alternatingServer(next, s.firstServer, o.pointsToWin)
            : p.delta > 0
              ? p.side
              : s.serving
        return with_({ games, serving })
      }
      case 'serve.set': {
        if (s.serving === p.side) return state
        // Alternating serve: choose the first server so the rotation lands on this side now.
        const firstServer =
          o.serveRule === 'alternate'
            ? alternatingServer(currentGame(s), 'home', o.pointsToWin) === p.side
              ? 'home'
              : 'away'
            : s.firstServer
        return with_({ serving: p.side, firstServer })
      }
      case 'game.next': {
        const winner = currentGameWinner(s)
        if (!winner || matchWinner(s)) return state
        // Badminton: the winner of a game serves first in the next; table tennis alternates.
        const first = o.serveRule === 'winner' ? winner : other(s.firstServer)
        return with_({ games: [...s.games, emptyGame()], serving: first, firstServer: first })
      }
      default:
        return state
    }
  },
  controls: [
    {
      id: 'score',
      layout: 'teams',
      items: [
        {
          kind: 'value',
          label: '',
          big: true,
          value: ({ state, side }) => currentGame(state.sport)[side!],
        },
        {
          kind: 'button',
          label: '+1',
          variant: 'team',
          size: 'xl',
          disabled: ({ state }) => finished(state.sport),
          action: ({ side }) => ({ type: 'point.add', payload: { side, delta: 1 } }),
        },
        {
          kind: 'button',
          label: '−1',
          variant: 'ghost',
          size: 'md',
          action: ({ side }) => ({ type: 'point.add', payload: { side, delta: -1 } }),
        },
        {
          kind: 'button',
          label: { key: 'badminton.serve' },
          icon: 'IconBallTennis',
          size: 'md',
          active: ({ state, side }) => state.sport.serving === side,
          action: ({ side }) => ({ type: 'serve.set', payload: { side } }),
        },
      ],
    },
    {
      id: 'games',
      layout: 'row',
      items: [
        {
          kind: 'value',
          label: ({ state }) => ({
            key: 'badminton.gameN',
            params: { n: state.sport.games.length },
          }),
          value: ({ state }) => {
            const w = gamesWonBy(state.sport)
            return `${w.home} – ${w.away}`
          },
        },
        {
          kind: 'button',
          label: { key: 'badminton.nextGame' },
          icon: 'IconPlayerTrackNext',
          guard: 'longPress',
          size: 'lg',
          disabled: ({ state }) =>
            !currentGameWinner(state.sport) || Boolean(matchWinner(state.sport)),
          action: () => ({ type: 'game.next', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'badminton.newMatch' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: 'badminton.shortcuts.point' },
      group: 'score',
      run: point('home', 1),
    },
    {
      keys: ['ArrowRight'],
      label: { key: 'badminton.shortcuts.point' },
      group: 'score',
      run: point('away', 1),
    },
    {
      keys: ['Shift+ArrowLeft'],
      label: { key: 'badminton.shortcuts.minus' },
      group: 'score',
      run: point('home', -1),
    },
    {
      keys: ['Shift+ArrowRight'],
      label: { key: 'badminton.shortcuts.minus' },
      group: 'score',
      run: point('away', -1),
    },
    {
      keys: ['KeyN'],
      label: { key: 'badminton.shortcuts.next' },
      group: 'game',
      hold: true,
      run: ({ state }: ControlContext<BadmintonState>) =>
        currentGameWinner(state.sport) && !matchWinner(state.sport)
          ? { type: 'game.next', payload: {} }
          : null,
    },
  ],
})
