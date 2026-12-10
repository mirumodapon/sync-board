import * as v from 'valibot'
import type { MessageParam } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import { scorerAndMatch } from '../shared/roles.ts'

/**
 * A general-purpose scoreboard: two teams with a score and games won, and a match number in
 * the middle. No rules: the operator decides when a game or a match is over.
 */
export interface ScoreboardOptions {
  /** Largest step offered on the + buttons (1 = only +1). */
  maxStep: 1 | 2 | 3
}

export interface ScoreboardState {
  options: ScoreboardOptions
  score: Record<TeamSide, number>
  /** Games / sets won. */
  games: Record<TeamSide, number>
  /** Match number shown in the middle (e.g. match 3 of a tournament). */
  match: number
}

const side = v.picklist(['home', 'away'])
const zero = () => ({ home: 0, away: 0 })
const MAX = 999

const team = (state: BoardState<ScoreboardState>, s: TeamSide): MessageParam =>
  state.teams?.[s].name || { key: s === 'home' ? 'common.home' : 'common.away' }
const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`)
const clamp = (n: number) => Math.max(0, Math.min(MAX, n))

export const scoreboard = defineSport<ScoreboardState, ScoreboardOptions>({
  id: 'scoreboard',
  version: 1,
  teams: true,
  icon: 'IconScoreboard',
  category: 'general',
  defaultLayout: 'scoreboard-classic',
  optionsSchema: v.object({ maxStep: v.picklist([1, 2, 3]) }),
  defaultOptions: { maxStep: 1 },
  presets: [
    { id: 'plain', label: { key: 'scoreboard.presets.plain' }, options: { maxStep: 1 } },
    { id: 'multi', label: { key: 'scoreboard.presets.multi' }, options: { maxStep: 3 } },
  ],
  createInitialState: (options) => ({
    sport: { options, score: zero(), games: zero(), match: 1 },
    timers: {},
  }),
  actions: {
    'score.add': {
      schema: v.object({ side, delta: v.picklist([1, 2, 3, -1]) }),
      describe: (p, state) => ({
        key: 'scoreboard.history.score',
        params: { team: team(state, p.side), delta: signed(p.delta) },
      }),
    },
    'games.add': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'scoreboard.history.games',
        params: { team: team(state, p.side), delta: signed(p.delta) },
      }),
    },
    'match.add': {
      schema: v.object({ delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'scoreboard.history.match',
        params: { n: clamp(state.sport.match + p.delta) },
      }),
    },
    'score.clear': {
      schema: v.object({}),
      describe: () => ({ key: 'scoreboard.history.clear' }),
    },
    'match.next': {
      schema: v.object({}),
      describe: (_p, state) => ({
        key: 'scoreboard.history.nextMatch',
        params: { n: state.sport.match + 1 },
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const p = action.payload as { side: TeamSide; delta: number }
    const sport = (patch: Partial<ScoreboardState>) => ({ ...state, sport: { ...s, ...patch } })
    switch (action.type) {
      case 'score.add': {
        const n = clamp(s.score[p.side] + p.delta)
        return n === s.score[p.side] ? state : sport({ score: { ...s.score, [p.side]: n } })
      }
      case 'games.add': {
        const n = clamp(s.games[p.side] + p.delta)
        return n === s.games[p.side] ? state : sport({ games: { ...s.games, [p.side]: n } })
      }
      case 'match.add': {
        const n = Math.max(1, Math.min(MAX, s.match + p.delta))
        return n === s.match ? state : sport({ match: n })
      }
      case 'score.clear':
        return s.score.home === 0 && s.score.away === 0 ? state : sport({ score: zero() })
      case 'match.next':
        return sport({ score: zero(), games: zero(), match: Math.min(MAX, s.match + 1) })
      default:
        return state
    }
  },
  controlRoles: scorerAndMatch(['match']),
  controls: [
    {
      id: 'score',
      layout: 'teams',
      items: [
        {
          kind: 'value',
          label: '',
          big: true,
          value: ({ state, side: t }) => state.sport.score[t!],
        },
        ...([1, 2, 3] as const).map((n) => ({
          kind: 'button' as const,
          label: `+${n}`,
          variant: 'team' as const,
          size: 'xl' as const,
          hidden: ({ state }: { state: BoardState<ScoreboardState> }) =>
            n > state.sport.options.maxStep,
          action: ({ side: t }: { side?: TeamSide }) => ({
            type: 'score.add',
            payload: { side: t, delta: n },
          }),
        })),
        {
          kind: 'button',
          label: '−1',
          variant: 'ghost',
          size: 'md',
          action: ({ side: t }) => ({ type: 'score.add', payload: { side: t, delta: -1 } }),
        },
        {
          kind: 'stepper',
          label: { key: 'scoreboard.games' },
          value: ({ state, side: t }) => state.sport.games[t!],
          inc: ({ side: t }) => ({ type: 'games.add', payload: { side: t, delta: 1 } }),
          dec: ({ side: t }) => ({ type: 'games.add', payload: { side: t, delta: -1 } }),
        },
      ],
    },
    {
      id: 'match',
      layout: 'row',
      items: [
        {
          kind: 'stepper',
          label: { key: 'scoreboard.match' },
          value: ({ state }) => state.sport.match,
          inc: () => ({ type: 'match.add', payload: { delta: 1 } }),
          dec: () => ({ type: 'match.add', payload: { delta: -1 } }),
        },
        {
          kind: 'button',
          label: { key: 'scoreboard.clear' },
          icon: 'IconEraser',
          guard: 'longPress',
          size: 'lg',
          action: () => ({ type: 'score.clear', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'scoreboard.nextMatch' },
          icon: 'IconPlayerTrackNext',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'match.next', payload: {} }),
        },
      ],
    },
  ],
  // Solo board: tap a score or the games to add one; swipe the match number left for the next match.
  gestureHelp: [
    g('tap', 'scoreTap'),
    g('tap', 'gamesTap'),
    g('vertical', 'numbers'),
    g('left', 'matchNext'),
  ],
  tap: {
    score: ({ side: t }) => (t ? { type: 'score.add', payload: { side: t, delta: 1 } } : null),
    games: ({ side: t }) => (t ? { type: 'games.add', payload: { side: t, delta: 1 } } : null),
  },
  swipeX: {
    match: (_c, dir) => (dir < 0 ? { type: 'match.next', payload: {} } : null),
  },
  swipe: {
    score: ({ side: t }, dir) =>
      t ? { type: 'score.add', payload: { side: t, delta: dir } } : null,
    games: ({ side: t }, dir) =>
      t ? { type: 'games.add', payload: { side: t, delta: dir } } : null,
    match: (_c, dir) => ({ type: 'match.add', payload: { delta: dir } }),
  },
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: 'scoreboard.shortcuts.point' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'home', delta: 1 } }),
    },
    {
      keys: ['ArrowRight'],
      label: { key: 'scoreboard.shortcuts.point' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'away', delta: 1 } }),
    },
    {
      keys: ['Shift+ArrowLeft'],
      label: { key: 'scoreboard.shortcuts.minus' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'home', delta: -1 } }),
    },
    {
      keys: ['Shift+ArrowRight'],
      label: { key: 'scoreboard.shortcuts.minus' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'away', delta: -1 } }),
    },
    {
      keys: ['ArrowUp'],
      label: { key: 'scoreboard.shortcuts.match' },
      group: 'game',
      run: () => ({ type: 'match.add', payload: { delta: 1 } }),
    },
    {
      keys: ['ArrowDown'],
      label: { key: 'scoreboard.shortcuts.match' },
      group: 'game',
      run: () => ({ type: 'match.add', payload: { delta: -1 } }),
    },
  ],
})
