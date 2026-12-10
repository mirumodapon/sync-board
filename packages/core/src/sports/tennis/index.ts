import * as v from 'valibot'
import type { MessageParam, MessageRef } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import type { GameScore } from '../shared/games.ts'
import { scorerAndMatch } from '../shared/roles.ts'

/**
 * Tennis. The state is the list of who won each point; games, sets, tiebreaks and the server
 * are derived from it, so removing the last point is always exact.
 */
export interface TennisOptions {
  /** Sets needed to win: 2 = best of three, 3 = best of five. */
  setsToWin: 1 | 2 | 3
  /** No-ad scoring: at 40–40 the next point wins the game. */
  noAd: boolean
  /** Deciding set: a normal set with a tiebreak at 6–6, or a match tiebreak to 10. */
  finalSet: 'tiebreak' | 'super'
}

export interface TennisState {
  options: TennisOptions
  points: TeamSide[]
  /** Who served the first game. */
  firstServer: TeamSide
}

export interface TennisScore {
  /** Finished sets (games each; a match tiebreak counts as 1–0). */
  sets: GameScore[]
  /** Games in the current set. */
  games: GameScore
  /** Points in the current game or tiebreak. */
  points: GameScore
  tiebreak: false | 'set' | 'match'
  server: TeamSide
  winner: TeamSide | null
}

const other = (s: TeamSide): TeamSide => (s === 'home' ? 'away' : 'home')
const zero = (): GameScore => ({ home: 0, away: 0 })

/** Replays the points into the current score. */
export function tennisScore(s: TennisState): TennisScore {
  const o = s.options
  const sets: GameScore[] = []
  let games = zero()
  let points = zero()
  let gameServer = s.firstServer
  let tbFirst: TeamSide = gameServer
  let winner: TeamSide | null = null
  const setsWon = () => {
    const w = zero()
    for (const st of sets) w[st.home > st.away ? 'home' : 'away']++
    return w
  }
  const deciding = () => {
    const w = setsWon()
    return w.home === o.setsToWin - 1 && w.away === o.setsToWin - 1
  }
  const tiebreakNow = (): TennisScore['tiebreak'] =>
    deciding() && o.finalSet === 'super' && o.setsToWin > 1
      ? 'match'
      : games.home === 6 && games.away === 6
        ? 'set'
        : false
  const endSet = (w: TeamSide, score: GameScore) => {
    sets.push(score)
    games = zero()
    if (setsWon()[w] >= o.setsToWin) winner = w
  }

  for (const p of s.points) {
    if (winner) break
    const tb = tiebreakNow()
    if (tb && points.home === 0 && points.away === 0) tbFirst = gameServer
    points = { ...points, [p]: points[p] + 1 }
    const lead = points[p] - points[other(p)]
    if (tb) {
      const target = tb === 'match' ? 10 : 7
      if (points[p] >= target && lead >= 2) {
        points = zero()
        // The player who received first in the tiebreak serves the next set.
        gameServer = other(tbFirst)
        if (tb === 'match') endSet(p, { home: p === 'home' ? 1 : 0, away: p === 'away' ? 1 : 0 })
        else endSet(p, { ...games, [p]: 7 })
      }
      continue
    }
    const won = o.noAd ? points[p] >= 4 && lead >= 1 : points[p] >= 4 && lead >= 2
    if (!won) continue
    points = zero()
    gameServer = other(gameServer)
    games = { ...games, [p]: games[p] + 1 }
    const g = games[p]
    const og = games[other(p)]
    if ((g >= 6 && g - og >= 2) || g === 7) endSet(p, games)
  }

  const tiebreak = winner ? false : tiebreakNow()
  let server = gameServer
  if (tiebreak) {
    const first = points.home === 0 && points.away === 0 ? gameServer : tbFirst
    // First point by one player, then two each.
    const n = points.home + points.away
    server = n === 0 ? first : Math.floor((n - 1) / 2) % 2 === 0 ? other(first) : first
  }
  return { sets, games, points, tiebreak, server, winner }
}

/** "0", "15", "30", "40", "AD" (or the plain count in a tiebreak). */
export function pointLabel(score: TennisScore, side: TeamSide, noAd: boolean): string {
  const p = score.points[side]
  if (score.tiebreak) return String(p)
  const q = score.points[other(side)]
  if (p >= 3 && q >= 3 && !noAd) {
    if (p > q) return 'AD'
    if (q > p) return '40'
    return '40'
  }
  return ['0', '15', '30', '40'][Math.min(p, 3)]!
}

/** "Deuce", "Advantage Lions", "Tiebreak"… for the centre of the board. */
export function tennisStatus(state: BoardState<TennisState>): MessageRef | null {
  const s = state.sport
  const sc = tennisScore(s)
  if (sc.winner) return { key: 'tennis.matchWon', params: { team: team(state, sc.winner) } }
  if (sc.tiebreak === 'match') return { key: 'tennis.matchTiebreak' }
  if (sc.tiebreak) return { key: 'tennis.tiebreak' }
  const { home, away } = sc.points
  if (home >= 3 && away >= 3) {
    if (s.options.noAd) return { key: 'tennis.decidingPoint' }
    if (home === away) return { key: 'tennis.deuce' }
    return { key: 'tennis.advantage', params: { team: team(state, home > away ? 'home' : 'away') } }
  }
  return null
}

const team = (state: BoardState<TennisState>, side: TeamSide): MessageParam =>
  state.teams?.[side].name || { key: side === 'home' ? 'common.home' : 'common.away' }
const side = v.picklist(['home', 'away'])
const MAX_POINTS = 2000

const point = (s: TeamSide) => () => ({ type: 'point.add', payload: { side: s } })
const undoPoint = ({ state }: ControlContext<TennisState>) =>
  state.sport.points.length ? { type: 'point.undo', payload: {} } : null

export const tennis = defineSport<TennisState, TennisOptions>({
  id: 'tennis',
  version: 1,
  teams: true,
  icon: 'IconBallTennis',
  category: 'sports',
  defaultLayout: 'tennis-classic',
  optionsSchema: v.object({
    setsToWin: v.picklist([1, 2, 3]),
    noAd: v.boolean(),
    finalSet: v.picklist(['tiebreak', 'super']),
  }),
  defaultOptions: { setsToWin: 2, noAd: false, finalSet: 'tiebreak' },
  presets: [
    { id: 'bo3', label: { key: 'tennis.presets.bo3' }, options: { setsToWin: 2 } },
    { id: 'bo5', label: { key: 'tennis.presets.bo5' }, options: { setsToWin: 3 } },
    {
      id: 'doubles',
      label: { key: 'tennis.presets.doubles' },
      options: { setsToWin: 2, noAd: true, finalSet: 'super' },
    },
    { id: 'oneSet', label: { key: 'tennis.presets.oneSet' }, options: { setsToWin: 1 } },
  ],
  createInitialState: (options) => ({
    sport: { options, points: [], firstServer: 'home' },
    timers: {},
  }),
  actions: {
    'point.add': {
      schema: v.object({ side }),
      describe: (p, state) => ({
        key: 'tennis.history.point',
        params: { team: team(state, p.side) },
      }),
    },
    'point.undo': {
      schema: v.object({}),
      describe: () => ({ key: 'tennis.history.undo' }),
    },
    'serve.set': {
      schema: v.object({ side }),
      describe: (p, state) => ({
        key: 'tennis.history.serve',
        params: { team: team(state, p.side) },
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const sport = (patch: Partial<TennisState>) => ({ ...state, sport: { ...s, ...patch } })
    const p = action.payload as { side: TeamSide }
    switch (action.type) {
      case 'point.add':
        if (tennisScore(s).winner || s.points.length >= MAX_POINTS) return state
        return sport({ points: [...s.points, p.side] })
      case 'point.undo':
        return s.points.length ? sport({ points: s.points.slice(0, -1) }) : state
      case 'serve.set':
        // The rotation is fixed by who served first: flip it so this side serves now.
        return tennisScore(s).server === p.side
          ? state
          : sport({ firstServer: other(s.firstServer) })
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
          value: ({ state, side: t }) =>
            pointLabel(tennisScore(state.sport), t!, state.sport.options.noAd),
        },
        {
          kind: 'button',
          label: { key: 'tennis.point' },
          variant: 'team',
          size: 'xl',
          disabled: ({ state }) => Boolean(tennisScore(state.sport).winner),
          action: ({ side: t }) => ({ type: 'point.add', payload: { side: t } }),
        },
        {
          kind: 'value',
          label: { key: 'tennis.games' },
          value: ({ state, side: t }) => tennisScore(state.sport).games[t!],
        },
        {
          kind: 'button',
          label: { key: 'tennis.serve' },
          icon: 'IconBallTennis',
          size: 'md',
          active: ({ state, side: t }) => tennisScore(state.sport).server === t,
          action: ({ side: t }) => ({ type: 'serve.set', payload: { side: t } }),
        },
      ],
    },
    {
      id: 'match',
      layout: 'row',
      items: [
        {
          kind: 'value',
          label: { key: 'tennis.sets' },
          value: ({ state }) => {
            const sc = tennisScore(state.sport)
            return sc.sets.length ? sc.sets.map((x) => `${x.home}–${x.away}`).join('  ') : '—'
          },
        },
        {
          kind: 'button',
          label: { key: 'tennis.undoPoint' },
          icon: 'IconArrowBackUp',
          size: 'lg',
          disabled: ({ state }) => state.sport.points.length === 0,
          action: () => ({ type: 'point.undo', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'tennis.newMatch' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  // Solo board: tap a score for the point, a name to correct the server.
  gestureHelp: [g('tap', 'rallyTap'), g('tap', 'serveTap'), g('vertical', 'numbers')],
  tap: {
    score: ({ side: t }) => (t ? { type: 'point.add', payload: { side: t } } : null),
    serve: ({ side: t }) => (t ? { type: 'serve.set', payload: { side: t } } : null),
  },
  swipe: {
    // Up: point to this side. Down: remove the last point if it was theirs.
    score: ({ state, side: t }, dir) =>
      !t
        ? null
        : dir > 0
          ? { type: 'point.add', payload: { side: t } }
          : state.sport.points.at(-1) === t
            ? { type: 'point.undo', payload: {} }
            : null,
  },
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: 'tennis.shortcuts.point' },
      group: 'score',
      run: point('home'),
    },
    {
      keys: ['ArrowRight'],
      label: { key: 'tennis.shortcuts.point' },
      group: 'score',
      run: point('away'),
    },
    {
      keys: ['Backspace'],
      label: { key: 'tennis.shortcuts.undo' },
      group: 'score',
      run: undoPoint,
    },
  ],
})
