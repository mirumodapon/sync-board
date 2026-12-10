import * as v from 'valibot'
import type { MessageParam, MessageRef } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import type { GameScore } from '../shared/games.ts'
import { scorerAndMatch } from '../shared/roles.ts'

/**
 * Pickleball. The operator records who won each rally; the rules decide whether that is a
 * point or a side out (and, in doubles, the server number). Games start the next one by
 * themselves once won.
 */
export interface PickleballOptions {
  pointsToWin: 11 | 15 | 21
  /** Games needed to win: 1 = one game, 2 = best of three. */
  gamesToWin: 1 | 2 | 3
  doubles: boolean
  /** Rally scoring: every rally scores (otherwise only the serving side scores). */
  rally: boolean
}

export interface PickleballState {
  options: PickleballOptions
  rallies: TeamSide[]
  /** Serves first in game one; the sides alternate in later games. */
  firstServer: TeamSide
}

export interface PickleballScore {
  /** Finished games. */
  games: GameScore[]
  score: GameScore
  serving: TeamSide
  /** Doubles: 1 or 2 (the first serve of a game is "2"). Singles: always 1. */
  serverNo: 1 | 2
  winner: TeamSide | null
}

const other = (s: TeamSide): TeamSide => (s === 'home' ? 'away' : 'home')
const zero = (): GameScore => ({ home: 0, away: 0 })

export function pickleballScore(s: PickleballState): PickleballScore {
  const o = s.options
  const games: GameScore[] = []
  let score = zero()
  let gameFirst = s.firstServer
  let serving = gameFirst
  // Side-out doubles: the first serving side of a game has only one server ("0–0–2").
  const startNo = (): 1 | 2 => (o.doubles && !o.rally ? 2 : 1)
  let serverNo = startNo()
  let winner: TeamSide | null = null
  const won = () => {
    const w = zero()
    for (const g of games) w[g.home > g.away ? 'home' : 'away']++
    return w
  }
  for (const r of s.rallies) {
    if (winner) break
    if (o.rally || r === serving) {
      score = { ...score, [r]: score[r] + 1 }
      if (r !== serving) {
        serving = r
        serverNo = 1
      }
    } else if (o.doubles && serverNo === 1) {
      serverNo = 2
    } else {
      serving = other(serving)
      serverNo = 1
    }
    const lead = score[r] - score[other(r)]
    if (score[r] >= o.pointsToWin && lead >= 2) {
      games.push(score)
      score = zero()
      if (won()[r] >= o.gamesToWin) winner = r
      gameFirst = other(gameFirst)
      serving = gameFirst
      serverNo = startNo()
    }
  }
  return { games, score, serving, serverNo, winner }
}

export const gamesWon = (sc: PickleballScore): GameScore => {
  const w = zero()
  for (const g of sc.games) w[g.home > g.away ? 'home' : 'away']++
  return w
}

/** The score as called before a serve: "4–2–1" (doubles) or "4–2" (serving side first). */
export function callout(s: PickleballState): string {
  const sc = pickleballScore(s)
  const base = `${sc.score[sc.serving]}–${sc.score[other(sc.serving)]}`
  return s.options.doubles && !s.options.rally ? `${base}–${sc.serverNo}` : base
}

export function pickleballStatus(state: BoardState<PickleballState>): MessageRef {
  const sc = pickleballScore(state.sport)
  if (sc.winner) return { key: 'pickleball.matchWon', params: { team: team(state, sc.winner) } }
  return { key: 'pickleball.gameN', params: { n: sc.games.length + 1 } }
}

const team = (state: BoardState<PickleballState>, side: TeamSide): MessageParam =>
  state.teams?.[side].name || { key: side === 'home' ? 'common.home' : 'common.away' }
const side = v.picklist(['home', 'away'])
const MAX_RALLIES = 3000

const rally = (s: TeamSide) => () => ({ type: 'rally.won', payload: { side: s } })
const undo = ({ state }: ControlContext<PickleballState>) =>
  state.sport.rallies.length ? { type: 'rally.undo', payload: {} } : null

export const pickleball = defineSport<PickleballState, PickleballOptions>({
  id: 'pickleball',
  version: 1,
  teams: true,
  icon: 'IconCircleDotted',
  category: 'sports',
  defaultLayout: 'pickleball-classic',
  optionsSchema: v.object({
    pointsToWin: v.picklist([11, 15, 21]),
    gamesToWin: v.picklist([1, 2, 3]),
    doubles: v.boolean(),
    rally: v.boolean(),
  }),
  defaultOptions: { pointsToWin: 11, gamesToWin: 2, doubles: true, rally: false },
  presets: [
    { id: 'doubles', label: { key: 'pickleball.presets.doubles' }, options: { doubles: true } },
    { id: 'singles', label: { key: 'pickleball.presets.singles' }, options: { doubles: false } },
    {
      id: 'rally',
      label: { key: 'pickleball.presets.rally' },
      options: { rally: true, pointsToWin: 15, gamesToWin: 1 },
    },
    {
      id: 'single',
      label: { key: 'pickleball.presets.single' },
      options: { gamesToWin: 1, pointsToWin: 15 },
    },
  ],
  createInitialState: (options) => ({
    sport: { options, rallies: [], firstServer: 'home' },
    timers: {},
  }),
  actions: {
    'rally.won': {
      schema: v.object({ side }),
      describe: (p, state) => ({
        key: 'pickleball.history.rally',
        params: { team: team(state, p.side) },
      }),
    },
    'rally.undo': {
      schema: v.object({}),
      describe: () => ({ key: 'pickleball.history.undo' }),
    },
    'serve.set': {
      schema: v.object({ side }),
      describe: (p, state) => ({
        key: 'pickleball.history.serve',
        params: { team: team(state, p.side) },
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const sport = (patch: Partial<PickleballState>) => ({ ...state, sport: { ...s, ...patch } })
    const p = action.payload as { side: TeamSide }
    switch (action.type) {
      case 'rally.won':
        if (pickleballScore(s).winner || s.rallies.length >= MAX_RALLIES) return state
        return sport({ rallies: [...s.rallies, p.side] })
      case 'rally.undo':
        return s.rallies.length ? sport({ rallies: s.rallies.slice(0, -1) }) : state
      case 'serve.set':
        // Only before the first rally: who serves first.
        return s.rallies.length || s.firstServer === p.side ? state : sport({ firstServer: p.side })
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
          value: ({ state, side: t }) => pickleballScore(state.sport).score[t!],
        },
        {
          kind: 'button',
          label: { key: 'pickleball.rallyWon' },
          variant: 'team',
          size: 'xl',
          disabled: ({ state }) => Boolean(pickleballScore(state.sport).winner),
          action: ({ side: t }) => ({ type: 'rally.won', payload: { side: t } }),
        },
        {
          kind: 'value',
          label: { key: 'pickleball.games' },
          value: ({ state, side: t }) => gamesWon(pickleballScore(state.sport))[t!],
        },
        {
          kind: 'button',
          label: ({ state, side: t }) => {
            const sc = pickleballScore(state.sport)
            return sc.serving === t && state.sport.options.doubles && !state.sport.options.rally
              ? { key: 'pickleball.serverN', params: { n: sc.serverNo } }
              : { key: 'pickleball.serve' }
          },
          icon: 'IconCircleDotted',
          size: 'md',
          active: ({ state, side: t }) => pickleballScore(state.sport).serving === t,
          disabled: ({ state }) => state.sport.rallies.length > 0,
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
          label: { key: 'pickleball.callout' },
          value: ({ state }) => callout(state.sport),
        },
        {
          kind: 'button',
          label: { key: 'pickleball.undo' },
          icon: 'IconArrowBackUp',
          size: 'lg',
          disabled: ({ state }) => state.sport.rallies.length === 0,
          action: () => ({ type: 'rally.undo', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'pickleball.newMatch' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  // Solo board: tap a score when that side wins the rally, a name (before the first rally)
  // to choose who serves first.
  gestureHelp: [g('tap', 'rallyTap'), g('tap', 'serveTap'), g('vertical', 'numbers')],
  tap: {
    score: ({ side: t }) => (t ? { type: 'rally.won', payload: { side: t } } : null),
    serve: ({ side: t }) => (t ? { type: 'serve.set', payload: { side: t } } : null),
  },
  swipe: {
    score: ({ state, side: t }, dir) =>
      !t
        ? null
        : dir > 0
          ? { type: 'rally.won', payload: { side: t } }
          : state.sport.rallies.at(-1) === t
            ? { type: 'rally.undo', payload: {} }
            : null,
  },
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: 'pickleball.shortcuts.rally' },
      group: 'score',
      run: rally('home'),
    },
    {
      keys: ['ArrowRight'],
      label: { key: 'pickleball.shortcuts.rally' },
      group: 'score',
      run: rally('away'),
    },
    { keys: ['Backspace'], label: { key: 'pickleball.shortcuts.undo' }, group: 'score', run: undo },
  ],
})
