import * as v from 'valibot'
import type { MessageParam } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import {
  emptyGame,
  gameWinner,
  gamesWon,
  type GameRule,
  type GameScore,
  withAdjust,
} from '../shared/games.ts'
import { scorerAndMatch } from '../shared/roles.ts'

export interface VolleyballOptions {
  /** Sets needed to win the match (3 = best of five). */
  setsToWin: number
  pointsPerSet: number
  /** The deciding set (5th in best of five). */
  decidingSetPoints: number
  timeoutsPerSet: number
}

export interface VolleyballState {
  options: VolleyballOptions
  /** Every set played so far; the last one is the current set. */
  sets: GameScore[]
  serving: TeamSide | null
  /** Who served first in the current set (the other team starts the next one). */
  firstServer: TeamSide | null
  timeoutsLeft: Record<TeamSide, number>
  /** Manual −/+ on sets won, on top of the finished sets. */
  setsAdjust?: GameScore
}

const other = (s: TeamSide): TeamSide => (s === 'home' ? 'away' : 'home')

export function setRule(o: VolleyballOptions, index: number): GameRule {
  const deciding = index === o.setsToWin * 2 - 2
  return { target: deciding ? o.decidingSetPoints : o.pointsPerSet, winBy: 2, cap: null }
}

export function currentSet(s: VolleyballState): GameScore {
  return s.sets[s.sets.length - 1]!
}
export function setsWon(s: VolleyballState): GameScore {
  return withAdjust(
    gamesWon(s.sets, (i) => setRule(s.options, i)),
    s.setsAdjust,
  )
}
export function currentSetWinner(s: VolleyballState): TeamSide | null {
  return gameWinner(currentSet(s), setRule(s.options, s.sets.length - 1))
}
export function matchWinner(s: VolleyballState): TeamSide | null {
  const won = setsWon(s)
  return won.home >= s.options.setsToWin ? 'home' : won.away >= s.options.setsToWin ? 'away' : null
}

const team = (state: BoardState<VolleyballState>, side: TeamSide): MessageParam =>
  state.teams?.[side].name || { key: side === 'home' ? 'common.home' : 'common.away' }

const point = (side: TeamSide, delta: 1 | -1) => () => ({
  type: 'point.add',
  payload: { side, delta },
})

export const volleyball = defineSport<VolleyballState, VolleyballOptions>({
  id: 'volleyball',
  version: 1,
  teams: true,
  icon: 'IconBallVolleyball',
  category: 'sports',
  defaultLayout: 'volleyball-classic',
  optionsSchema: v.object({
    setsToWin: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(5)),
    pointsPerSet: v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(50)),
    decidingSetPoints: v.pipe(v.number(), v.integer(), v.minValue(5), v.maxValue(50)),
    timeoutsPerSet: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(5)),
  }),
  defaultOptions: { setsToWin: 3, pointsPerSet: 25, decidingSetPoints: 15, timeoutsPerSet: 2 },
  presets: [
    { id: 'bo5', label: { key: 'volleyball.presets.bo5' }, options: { setsToWin: 3 } },
    { id: 'bo3', label: { key: 'volleyball.presets.bo3' }, options: { setsToWin: 2 } },
    {
      id: 'beach',
      label: { key: 'volleyball.presets.beach' },
      options: { setsToWin: 2, pointsPerSet: 21, decidingSetPoints: 15, timeoutsPerSet: 1 },
    },
  ],
  createInitialState: (options) => ({
    sport: {
      options,
      sets: [emptyGame()],
      serving: null,
      firstServer: null,
      timeoutsLeft: { home: options.timeoutsPerSet, away: options.timeoutsPerSet },
    },
    timers: {},
  }),
  actions: {
    'point.add': {
      schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: p.delta > 0 ? 'volleyball.history.point' : 'volleyball.history.pointRemoved',
        params: { team: team(state, p.side) },
      }),
    },
    'serve.set': {
      schema: v.object({ side: v.picklist(['home', 'away']) }),
      describe: (p, state) => ({
        key: 'volleyball.history.serve',
        params: { team: team(state, p.side) },
      }),
    },
    'sets.adjust': {
      schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'volleyball.history.setsAdjust',
        params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
      }),
    },
    'timeout.adjust': {
      schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'volleyball.history.timeoutAdjust',
        params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
      }),
    },
    'timeout.reset': {
      schema: v.object({ side: v.picklist(['home', 'away']) }),
      describe: (p, state) => ({
        key: 'volleyball.history.timeoutReset',
        params: { team: team(state, p.side) },
      }),
    },
    'timeout.take': {
      schema: v.object({ side: v.picklist(['home', 'away']) }),
      describe: (p, state) => ({
        key: 'volleyball.history.timeout',
        params: { team: team(state, p.side) },
      }),
    },
    'set.next': {
      schema: v.object({}),
      describe: (_p, state) => ({
        key: 'volleyball.history.nextSet',
        params: { n: state.sport.sets.length + 1 },
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const p = action.payload as { side: TeamSide; delta: 1 | -1 }
    const with_ = (patch: Partial<VolleyballState>) => ({ ...state, sport: { ...s, ...patch } })
    switch (action.type) {
      case 'timeout.reset':
        // All of this set's timeouts available again.
        return s.timeoutsLeft[p.side] === s.options.timeoutsPerSet
          ? state
          : with_({ timeoutsLeft: { ...s.timeoutsLeft, [p.side]: s.options.timeoutsPerSet } })
      case 'point.add': {
        const cur = currentSet(s)
        if (p.delta > 0 && (currentSetWinner(s) || matchWinner(s))) return state
        const next = { ...cur, [p.side]: Math.max(0, cur[p.side] + p.delta) }
        if (next[p.side] === cur[p.side]) return state
        const sets = [...s.sets.slice(0, -1), next]
        // Rally point scoring: the team that wins the rally serves next.
        return p.delta > 0
          ? with_({ sets, serving: p.side, firstServer: s.firstServer ?? p.side })
          : with_({ sets })
      }
      case 'serve.set':
        return s.serving === p.side
          ? state
          : with_({ serving: p.side, firstServer: s.firstServer ?? p.side })
      case 'sets.adjust': {
        const q = action.payload as { side: TeamSide; delta: 1 | -1 }
        const won = setsWon(s)[q.side]
        if (won + q.delta < 0 || won + q.delta > s.options.setsToWin) return state
        const adj = s.setsAdjust ?? { home: 0, away: 0 }
        return with_({ setsAdjust: { ...adj, [q.side]: adj[q.side] + q.delta } })
      }
      case 'timeout.adjust': {
        const q = action.payload as { side: TeamSide; delta: 1 | -1 }
        const n = Math.max(0, Math.min(5, s.timeoutsLeft[q.side] + q.delta))
        return n === s.timeoutsLeft[q.side]
          ? state
          : with_({ timeoutsLeft: { ...s.timeoutsLeft, [q.side]: n } })
      }
      case 'timeout.take':
        if (s.timeoutsLeft[p.side] <= 0) return state
        return with_({ timeoutsLeft: { ...s.timeoutsLeft, [p.side]: s.timeoutsLeft[p.side] - 1 } })
      case 'set.next': {
        if (!currentSetWinner(s) || matchWinner(s)) return state
        const firstServer = s.firstServer ? other(s.firstServer) : null
        return with_({
          sets: [...s.sets, emptyGame()],
          serving: firstServer,
          firstServer,
          timeoutsLeft: { home: s.options.timeoutsPerSet, away: s.options.timeoutsPerSet },
        })
      }
      default:
        return state
    }
  },
  controlRoles: scorerAndMatch(['sets']),
  controls: [
    {
      id: 'score',
      layout: 'teams',
      items: [
        {
          kind: 'value',
          label: '',
          big: true,
          value: ({ state, side }) => currentSet(state.sport)[side!],
        },
        {
          kind: 'button',
          label: '+1',
          variant: 'team',
          size: 'xl',
          disabled: ({ state }) =>
            Boolean(currentSetWinner(state.sport) || matchWinner(state.sport)),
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
          label: { key: 'volleyball.serve' },
          icon: 'IconBallVolleyball',
          size: 'md',
          active: ({ state, side }) => state.sport.serving === side,
          action: ({ side }) => ({ type: 'serve.set', payload: { side } }),
        },
        {
          kind: 'stepper',
          label: { key: 'volleyball.sets' },
          value: ({ state, side }) => setsWon(state.sport)[side!],
          dec: ({ side }) => ({ type: 'sets.adjust', payload: { side, delta: -1 } }),
          inc: ({ side }) => ({ type: 'sets.adjust', payload: { side, delta: 1 } }),
        },
        {
          // − takes a timeout; + gives one back.
          kind: 'stepper',
          label: { key: 'volleyball.timeouts' },
          value: ({ state, side }) => state.sport.timeoutsLeft[side!],
          dec: ({ state, side }) =>
            state.sport.timeoutsLeft[side!] > 0
              ? { type: 'timeout.take', payload: { side } }
              : null,
          inc: ({ side }) => ({ type: 'timeout.adjust', payload: { side, delta: 1 } }),
        },
      ],
    },
    {
      id: 'sets',
      layout: 'row',
      items: [
        {
          kind: 'value',
          label: ({ state }) => ({
            key: 'volleyball.setN',
            params: { n: state.sport.sets.length },
          }),
          value: ({ state }) => {
            const w = setsWon(state.sport)
            return `${w.home} – ${w.away}`
          },
        },
        {
          kind: 'button',
          label: { key: 'volleyball.nextSet' },
          icon: 'IconPlayerTrackNext',
          guard: 'longPress',
          size: 'lg',
          disabled: ({ state }) =>
            !currentSetWinner(state.sport) || Boolean(matchWinner(state.sport)),
          action: () => ({ type: 'set.next', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'volleyball.newMatch' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  // Solo board: tap a score for the point, a team name to give them the serve, the timeout
  // lights to take a timeout (then clear them once all are used); swipe the status left for
  // the next set once this one is won.
  gestureHelp: [
    g('tap', 'scoreTap'),
    g('tap', 'serveTap'),
    g('vertical', 'numbers'),
    g('left', 'nextSet'),
    g('tap', 'timeoutsTap'),
    g('vertical', 'timeoutsSwipe'),
  ],
  tap: {
    score: ({ side }) => (side ? { type: 'point.add', payload: { side, delta: 1 } } : null),
    serve: ({ side }) => (side ? { type: 'serve.set', payload: { side } } : null),
    timeouts: ({ state, side }) =>
      !side
        ? null
        : state.sport.timeoutsLeft[side] > 0
          ? { type: 'timeout.take', payload: { side } }
          : { type: 'timeout.reset', payload: { side } },
  },
  swipeX: {
    status: (_c, dir) => (dir < 0 ? { type: 'set.next', payload: {} } : null),
  },
  swipe: {
    sets: ({ side }, dir) => (side ? { type: 'sets.adjust', payload: { side, delta: dir } } : null),
    timeouts: ({ state, side }, dir) => {
      if (!side) return null
      const left = state.sport.timeoutsLeft[side]
      if (dir > 0) return left > 0 ? { type: 'timeout.take', payload: { side } } : null
      return left < state.sport.options.timeoutsPerSet
        ? { type: 'timeout.adjust', payload: { side, delta: 1 } }
        : null
    },
    score: ({ side }, dir) => (side ? { type: 'point.add', payload: { side, delta: dir } } : null),
  },
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: 'volleyball.shortcuts.point' },
      group: 'score',
      run: point('home', 1),
    },
    {
      keys: ['ArrowRight'],
      label: { key: 'volleyball.shortcuts.point' },
      group: 'score',
      run: point('away', 1),
    },
    {
      keys: ['Shift+ArrowLeft'],
      label: { key: 'volleyball.shortcuts.minus' },
      group: 'score',
      run: point('home', -1),
    },
    {
      keys: ['Shift+ArrowRight'],
      label: { key: 'volleyball.shortcuts.minus' },
      group: 'score',
      run: point('away', -1),
    },
    {
      keys: ['KeyN'],
      label: { key: 'volleyball.shortcuts.next' },
      group: 'game',
      hold: true,
      run: ({ state }: ControlContext<VolleyballState>) =>
        currentSetWinner(state.sport) && !matchWinner(state.sport)
          ? { type: 'set.next', payload: {} }
          : null,
    },
  ],
})
