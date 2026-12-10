import * as v from 'valibot'
import type { MessageKey, MessageParam } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g, type SportPreset } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import {
  emptyGame,
  gameWinner,
  gamesWon,
  withAdjust,
  type GameRule,
  type GameScore,
} from './games.ts'
import { scorerAndMatch } from './roles.ts'

/**
 * Shared engine for rally-point racket sports (badminton, table tennis). They differ in options:
 * - badminton: 21 points, cap 30, the rally winner serves
 * - table tennis: 11 points, no cap, serve alternates every 2 points (every point from 10-10)
 */
export interface RacketOptions {
  pointsToWin: number
  /** Next point wins at this score (badminton 30); null = no cap. */
  cap: number | null
  gamesToWin: number
  serveRule: 'winner' | 'alternate'
}

export interface RacketState {
  options: RacketOptions
  /** Every game so far; the last one is the current game. */
  games: GameScore[]
  serving: TeamSide
  /** Who served first in the current game. */
  firstServer: TeamSide
  /** Manual −/+ on games won, on top of the finished games. */
  gamesAdjust?: GameScore
}

const other = (s: TeamSide): TeamSide => (s === 'home' ? 'away' : 'home')

export const rule = (o: RacketOptions): GameRule => ({
  target: o.pointsToWin,
  winBy: 2,
  cap: o.cap,
})
export const currentGame = (s: RacketState) => s.games[s.games.length - 1]!
export const gamesWonBy = (s: RacketState) =>
  withAdjust(
    gamesWon(s.games, () => rule(s.options)),
    s.gamesAdjust,
  )
export const currentGameWinner = (s: RacketState) => gameWinner(currentGame(s), rule(s.options))
export function matchWinner(s: RacketState): TeamSide | null {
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

const team = (state: BoardState<RacketState>, side: TeamSide): MessageParam =>
  state.teams?.[side].name || { key: side === 'home' ? 'common.home' : 'common.away' }

const point = (side: TeamSide, delta: 1 | -1) => () => ({
  type: 'point.add',
  payload: { side, delta },
})
const finished = (s: RacketState) => Boolean(currentGameWinner(s) || matchWinner(s))

export interface RacketSportConfig {
  /** Sport id; also the i18n namespace of its strings. */
  id: string
  icon: string
  defaultLayout: string
  defaultOptions: RacketOptions
  presets: SportPreset<RacketOptions>[]
}

/** Builds a racket sport; strings come from the `<id>.*` namespace. */
export function defineRacketSport({
  id,
  icon,
  defaultLayout,
  defaultOptions,
  presets,
}: RacketSportConfig) {
  // Both sports' dictionaries share these keys (see badminton/i18n.ts, tabletennis/i18n.ts).
  const k = (key: string) => `${id}.${key}` as MessageKey
  return defineSport<RacketState, RacketOptions>({
    id,
    version: 1,
    teams: true,
    icon,
    category: 'sports',
    defaultLayout,
    optionsSchema: v.object({
      pointsToWin: v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(50)),
      cap: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(60))),
      gamesToWin: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(5)),
      serveRule: v.picklist(['winner', 'alternate']),
    }),
    defaultOptions,
    presets,
    createInitialState: (options) => ({
      sport: { options, games: [emptyGame()], serving: 'home', firstServer: 'home' },
      timers: {},
    }),
    actions: {
      'point.add': {
        schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
        describe: (p, state) => ({
          key: p.delta > 0 ? k('history.point') : k('history.pointRemoved'),
          params: { team: team(state, p.side) },
        }),
      },
      'serve.set': {
        schema: v.object({ side: v.picklist(['home', 'away']) }),
        describe: (p, state) => ({
          key: k('history.serve'),
          params: { team: team(state, p.side) },
        }),
      },
      'games.adjust': {
        schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
        describe: (p, state) => ({
          key: k('history.gamesAdjust'),
          params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
        }),
      },
      'game.next': {
        schema: v.object({}),
        describe: (_p, state) => ({
          key: k('history.nextGame'),
          params: { n: state.sport.games.length + 1 },
        }),
      },
    },
    reduce(state, action) {
      const s = state.sport
      const p = action.payload as { side: TeamSide; delta: 1 | -1 }
      const o = s.options
      const with_ = (patch: Partial<RacketState>) => ({ ...state, sport: { ...s, ...patch } })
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
        case 'games.adjust': {
          const won = gamesWonBy(s)[p.side]
          if (won + p.delta < 0 || won + p.delta > o.gamesToWin) return state
          const adj = s.gamesAdjust ?? { home: 0, away: 0 }
          return with_({ gamesAdjust: { ...adj, [p.side]: adj[p.side] + p.delta } })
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
    controlRoles: scorerAndMatch(['games']),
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
            kind: 'stepper',
            label: { key: k('games') },
            value: ({ state, side }) => gamesWonBy(state.sport)[side!],
            dec: ({ side }) => ({ type: 'games.adjust', payload: { side, delta: -1 } }),
            inc: ({ side }) => ({ type: 'games.adjust', payload: { side, delta: 1 } }),
          },
          {
            kind: 'button',
            label: { key: k('serve') },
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
              key: k('gameN'),
              params: { n: state.sport.games.length },
            }),
            value: ({ state }) => {
              const w = gamesWonBy(state.sport)
              return `${w.home} – ${w.away}`
            },
          },
          {
            kind: 'button',
            label: { key: k('nextGame') },
            icon: 'IconPlayerTrackNext',
            guard: 'longPress',
            size: 'lg',
            disabled: ({ state }) =>
              !currentGameWinner(state.sport) || Boolean(matchWinner(state.sport)),
            action: () => ({ type: 'game.next', payload: {} }),
          },
          {
            kind: 'button',
            label: { key: k('newMatch') },
            icon: 'IconRefresh',
            guard: 'longPress',
            variant: 'danger',
            size: 'lg',
            action: () => ({ type: 'board.reset', payload: {} }),
          },
        ],
      },
    ],
    // Solo board: tap a score for the point, a name for the serve; swipe the games won to
    // correct them, and the status left for the next game once this one is won.
    gestureHelp: [
      g('tap', 'scoreTap'),
      g('tap', 'serveTap'),
      g('vertical', 'numbers'),
      g('left', 'nextSet'),
    ],
    tap: {
      score: ({ side }) => (side ? { type: 'point.add', payload: { side, delta: 1 } } : null),
      serve: ({ side }) => (side ? { type: 'serve.set', payload: { side } } : null),
    },
    swipeX: {
      status: (_c, dir) => (dir < 0 ? { type: 'game.next', payload: {} } : null),
    },
    swipe: {
      score: ({ side }, dir) =>
        side ? { type: 'point.add', payload: { side, delta: dir } } : null,
      games: ({ side }, dir) =>
        side ? { type: 'games.adjust', payload: { side, delta: dir } } : null,
    },
    shortcuts: [
      {
        keys: ['ArrowLeft'],
        label: { key: k('shortcuts.point') },
        group: 'score',
        run: point('home', 1),
      },
      {
        keys: ['ArrowRight'],
        label: { key: k('shortcuts.point') },
        group: 'score',
        run: point('away', 1),
      },
      {
        keys: ['Shift+ArrowLeft'],
        label: { key: k('shortcuts.minus') },
        group: 'score',
        run: point('home', -1),
      },
      {
        keys: ['Shift+ArrowRight'],
        label: { key: k('shortcuts.minus') },
        group: 'score',
        run: point('away', -1),
      },
      {
        keys: ['KeyN'],
        label: { key: k('shortcuts.next') },
        group: 'game',
        hold: true,
        run: ({ state }: ControlContext<RacketState>) =>
          currentGameWinner(state.sport) && !matchWinner(state.sport)
            ? { type: 'game.next', payload: {} }
            : null,
      },
    ],
  })
}
