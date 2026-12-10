import * as v from 'valibot'
import type { MessageParam, MessageRef } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext } from '../../types/controls.ts'
import type { GameScore } from '../shared/games.ts'

/**
 * Baseball and softball: a line score by inning with R / H / E, the ball–strike–out count and
 * the bases. The visitors (away) bat in the top half, the home team in the bottom half.
 *
 * Rules applied automatically: four balls force the batter to first, three strikes are an out,
 * three outs end the half-inning; the home team does not bat in the last inning when it already
 * leads, and wins as soon as it leads in the bottom of the last or an extra inning (walk-off).
 * Run (mercy) rules differ by league and are left to the operator.
 */
export interface BaseballOptions {
  /** Scheduled innings: 9 baseball, 7 softball / high school, 6 or 5 youth. */
  innings: 5 | 6 | 7 | 9
  /** Extra innings start with runners: MLB regular season on 2nd, WBSC on 1st and 2nd. */
  extraRunner: 'none' | 'second' | 'firstSecond'
}

export type Bases = [boolean, boolean, boolean]

export interface BaseballState {
  options: BaseballOptions
  /** 0 = top of the 1st, 1 = bottom of the 1st, 2 = top of the 2nd… */
  half: number
  /** Runs per inning (index 0 = 1st inning). */
  runs: Record<TeamSide, number[]>
  hits: GameScore
  errors: GameScore
  balls: number
  strikes: number
  outs: number
  bases: Bases
}

export const inningOf = (s: BaseballState) => Math.floor(s.half / 2) + 1
export const isTop = (s: BaseballState) => s.half % 2 === 0
export const batting = (s: BaseballState): TeamSide => (isTop(s) ? 'away' : 'home')
export const totalRuns = (s: BaseballState, side: TeamSide) =>
  s.runs[side].reduce((a, b) => a + b, 0)

/** Over: home leads in (or before) the bottom of the last inning, or an inning ended untied. */
export function gameOver(s: BaseballState): TeamSide | null {
  const home = totalRuns(s, 'home')
  const away = totalRuns(s, 'away')
  const n = inningOf(s)
  if (!isTop(s) && n >= s.options.innings && home > away) return 'home'
  if (isTop(s) && n > s.options.innings && home !== away) return home > away ? 'home' : 'away'
  return null
}

/** Innings shown in the line score: the scheduled ones, more in extra innings. */
export const inningsShown = (s: BaseballState) => Math.max(s.options.innings, inningOf(s))

const side = v.picklist(['home', 'away'])
const MAX_HALF = 2 * 30
const zero = (): GameScore => ({ home: 0, away: 0 })
const team = (state: BoardState<BaseballState>, t: TeamSide): MessageParam =>
  state.teams?.[t].name || { key: t === 'home' ? 'common.home' : 'common.away' }

function addRuns(s: BaseballState, t: TeamSide, n: number): BaseballState {
  const i = inningOf(s) - 1
  const list = [...s.runs[t]]
  while (list.length <= i) list.push(0)
  list[i] = Math.max(0, list[i]! + n)
  return { ...s, runs: { ...s.runs, [t]: list } }
}

/** Starts half-inning `half`: empty count, no outs, bases cleared (or extra-inning runners). */
function startHalf(s: BaseballState, half: number): BaseballState {
  const next = { ...s, half, balls: 0, strikes: 0, outs: 0, bases: [false, false, false] as Bases }
  const extra = inningOf(next) > s.options.innings
  if (extra && s.options.extraRunner === 'second') next.bases = [false, true, false]
  if (extra && s.options.extraRunner === 'firstSecond') next.bases = [true, true, false]
  // Make sure the line score has a cell for the team now batting.
  return addRuns(next, batting(next), 0)
}

function out(s: BaseballState): BaseballState {
  const outs = s.outs + 1
  if (outs < 3) return { ...s, outs, balls: 0, strikes: 0 }
  return startHalf({ ...s, outs }, s.half + 1)
}

/** Batter to first; runners move up only when forced; a run scores with the bases loaded. */
function walk(s: BaseballState): BaseballState {
  const [b1, b2, b3] = s.bases
  let next: BaseballState = { ...s, balls: 0, strikes: 0 }
  if (b1 && b2 && b3) next = addRuns(next, batting(s), 1)
  next.bases = [true, b1 || b2, (b1 && b2) || b3]
  return next
}

export function baseballStatus(state: BoardState<BaseballState>): MessageRef {
  const s = state.sport
  const w = gameOver(s)
  if (w) return { key: 'baseball.final' }
  return {
    key: isTop(s) ? 'baseball.topN' : 'baseball.bottomN',
    params: { n: inningOf(s) },
  }
}

const pitch =
  (type: string) =>
  ({ state }: ControlContext<BaseballState>) =>
    gameOver(state.sport) ? null : { type, payload: {} }

export const baseball = defineSport<BaseballState, BaseballOptions>({
  id: 'baseball',
  version: 1,
  teams: true,
  icon: 'IconBallBaseball',
  category: 'sports',
  defaultLayout: 'baseball-classic',
  optionsSchema: v.object({
    innings: v.picklist([5, 6, 7, 9]),
    extraRunner: v.picklist(['none', 'second', 'firstSecond']),
  }),
  defaultOptions: { innings: 9, extraRunner: 'none' },
  presets: [
    { id: 'baseball', label: { key: 'baseball.presets.baseball' }, options: { innings: 9 } },
    {
      id: 'mlb',
      label: { key: 'baseball.presets.mlb' },
      options: { innings: 9, extraRunner: 'second' },
    },
    {
      id: 'softball',
      label: { key: 'baseball.presets.softball' },
      options: { innings: 7, extraRunner: 'second' },
    },
    { id: 'youth', label: { key: 'baseball.presets.youth' }, options: { innings: 6 } },
  ],
  createInitialState: (options) => ({
    sport: {
      options,
      half: 0,
      runs: { away: [0], home: [] },
      hits: zero(),
      errors: zero(),
      balls: 0,
      strikes: 0,
      outs: 0,
      bases: [false, false, false],
    },
    timers: {},
  }),
  actions: {
    'pitch.ball': { schema: v.object({}), describe: () => ({ key: 'baseball.history.ball' }) },
    'pitch.strike': { schema: v.object({}), describe: () => ({ key: 'baseball.history.strike' }) },
    'pitch.foul': { schema: v.object({}), describe: () => ({ key: 'baseball.history.foul' }) },
    'play.out': { schema: v.object({}), describe: () => ({ key: 'baseball.history.out' }) },
    'play.walk': { schema: v.object({}), describe: () => ({ key: 'baseball.history.walk' }) },
    'count.adjust': {
      schema: v.object({
        field: v.picklist(['balls', 'strikes', 'outs']),
        delta: v.picklist([1, -1]),
      }),
      describe: () => ({ key: 'baseball.history.count' }),
    },
    'runs.add': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'baseball.history.runs',
        params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
      }),
    },
    'hits.add': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'baseball.history.hits',
        params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
      }),
    },
    'errors.add': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'baseball.history.errors',
        params: { team: team(state, p.side), delta: p.delta > 0 ? '+1' : '−1' },
      }),
    },
    'base.toggle': {
      schema: v.object({ base: v.picklist([0, 1, 2]) }),
      describe: (p) => ({ key: 'baseball.history.base', params: { n: p.base + 1 } }),
    },
    'half.step': {
      schema: v.object({ delta: v.picklist([1, -1]) }),
      describe: (p) => ({
        key: p.delta > 0 ? 'baseball.history.nextHalf' : 'baseball.history.prevHalf',
      }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const done = (next: BaseballState) =>
      JSON.stringify(next) === JSON.stringify(s) ? state : { ...state, sport: next }
    const p = action.payload as {
      side: TeamSide
      delta: 1 | -1
      field: 'balls' | 'strikes' | 'outs'
      base: 0 | 1 | 2
    }
    const over = Boolean(gameOver(s))
    switch (action.type) {
      case 'pitch.ball':
        if (over) return state
        return done(s.balls >= 3 ? walk(s) : { ...s, balls: s.balls + 1 })
      case 'pitch.strike':
        if (over) return state
        return done(s.strikes >= 2 ? out(s) : { ...s, strikes: s.strikes + 1 })
      case 'pitch.foul':
        // A foul is a strike, except that it never makes the third strike.
        if (over || s.strikes >= 2) return state
        return done({ ...s, strikes: s.strikes + 1 })
      case 'play.out':
        return over ? state : done(out(s))
      case 'play.walk':
        return over ? state : done(walk(s))
      case 'count.adjust': {
        const max = { balls: 3, strikes: 2, outs: 2 }[p.field]
        const n = Math.max(0, Math.min(max, s[p.field] + p.delta))
        return done({ ...s, [p.field]: n })
      }
      case 'runs.add':
        if (p.delta < 0 && totalRuns(s, p.side) === 0) return state
        // Runs go to the current inning; a correction below zero takes from earlier innings.
        if (p.delta < 0) {
          const list = [...s.runs[p.side]]
          const i = list.findLastIndex((r) => r > 0)
          list[i] = list[i]! - 1
          return done({ ...s, runs: { ...s.runs, [p.side]: list } })
        }
        return done(addRuns(s, p.side, 1))
      case 'hits.add':
        return done({ ...s, hits: { ...s.hits, [p.side]: Math.max(0, s.hits[p.side] + p.delta) } })
      case 'errors.add':
        return done({
          ...s,
          errors: { ...s.errors, [p.side]: Math.max(0, s.errors[p.side] + p.delta) },
        })
      case 'base.toggle': {
        const bases = [...s.bases] as Bases
        bases[p.base] = !bases[p.base]
        return done({ ...s, bases })
      }
      case 'half.step': {
        const half = s.half + p.delta
        if (half < 0 || half > MAX_HALF) return state
        if (p.delta < 0) {
          // Back a half-inning (a correction): keep the runs, clear the count.
          return done({ ...s, half, balls: 0, strikes: 0, outs: 0, bases: [false, false, false] })
        }
        return done(startHalf(s, half))
      }
      default:
        return state
    }
  },
  controlRoles: [
    {
      id: 'count',
      label: { key: 'roles.countKeeper' },
      sections: ['pitch', 'count', 'bases'],
    },
    { id: 'scorer', label: { key: 'roles.scorer' }, sections: ['teams', 'inning', 'signal'] },
  ],
  controls: [
    {
      id: 'pitch',
      layout: 'grid',
      items: [
        {
          kind: 'button',
          label: { key: 'baseball.ball' },
          size: 'xl',
          variant: 'primary',
          disabled: ({ state }) => Boolean(gameOver(state.sport)),
          action: pitch('pitch.ball'),
        },
        {
          kind: 'button',
          label: { key: 'baseball.strike' },
          size: 'xl',
          variant: 'accent',
          disabled: ({ state }) => Boolean(gameOver(state.sport)),
          action: pitch('pitch.strike'),
        },
        {
          kind: 'button',
          label: { key: 'baseball.foul' },
          size: 'lg',
          disabled: ({ state }) => Boolean(gameOver(state.sport)) || state.sport.strikes >= 2,
          action: pitch('pitch.foul'),
        },
        {
          kind: 'button',
          label: { key: 'baseball.out' },
          size: 'lg',
          variant: 'neutral',
          disabled: ({ state }) => Boolean(gameOver(state.sport)),
          action: pitch('play.out'),
        },
      ],
    },
    {
      id: 'count',
      layout: 'row',
      items: (['balls', 'strikes', 'outs'] as const).map((field) => ({
        kind: 'stepper' as const,
        compact: true,
        label: { key: `baseball.${field}` as const },
        value: ({ state }: ControlContext<BaseballState>) => state.sport[field],
        dec: () => ({ type: 'count.adjust', payload: { field, delta: -1 } }),
        inc: () => ({ type: 'count.adjust', payload: { field, delta: 1 } }),
      })),
    },
    {
      id: 'bases',
      layout: 'row',
      items: [
        ...(
          [
            [0, 'baseball.base1'],
            [1, 'baseball.base2'],
            [2, 'baseball.base3'],
          ] as const
        ).map(([base, key]) => ({
          kind: 'button' as const,
          label: { key },
          size: 'md' as const,
          active: ({ state }: ControlContext<BaseballState>) => state.sport.bases[base],
          action: () => ({ type: 'base.toggle', payload: { base } }),
        })),
        {
          kind: 'button',
          label: { key: 'baseball.walk' },
          size: 'md',
          disabled: ({ state }) => Boolean(gameOver(state.sport)),
          action: pitch('play.walk'),
        },
      ],
    },
    {
      id: 'teams',
      layout: 'teams',
      items: [
        {
          kind: 'value',
          label: '',
          big: true,
          value: ({ state, side: t }) => totalRuns(state.sport, t!),
        },
        {
          kind: 'button',
          label: { key: 'baseball.run' },
          variant: 'team',
          size: 'xl',
          action: ({ side: t }) => ({ type: 'runs.add', payload: { side: t, delta: 1 } }),
        },
        {
          kind: 'button',
          label: '−1',
          variant: 'ghost',
          size: 'md',
          action: ({ side: t }) => ({ type: 'runs.add', payload: { side: t, delta: -1 } }),
        },
        {
          kind: 'stepper',
          label: { key: 'baseball.hits' },
          value: ({ state, side: t }) => state.sport.hits[t!],
          dec: ({ side: t }) => ({ type: 'hits.add', payload: { side: t, delta: -1 } }),
          inc: ({ side: t }) => ({ type: 'hits.add', payload: { side: t, delta: 1 } }),
        },
        {
          kind: 'stepper',
          label: { key: 'baseball.errors' },
          value: ({ state, side: t }) => state.sport.errors[t!],
          dec: ({ side: t }) => ({ type: 'errors.add', payload: { side: t, delta: -1 } }),
          inc: ({ side: t }) => ({ type: 'errors.add', payload: { side: t, delta: 1 } }),
        },
      ],
    },
    {
      id: 'inning',
      layout: 'row',
      items: [
        {
          kind: 'stepper',
          label: { key: 'baseball.inning' },
          value: ({ state }) => baseballStatus(state),
          dec: () => ({ type: 'half.step', payload: { delta: -1 } }),
          inc: () => ({ type: 'half.step', payload: { delta: 1 } }),
        },
        {
          kind: 'button',
          label: { key: 'baseball.newGame' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  swipe: {
    runs: ({ side: t }, dir) => (t ? { type: 'runs.add', payload: { side: t, delta: dir } } : null),
    hits: ({ side: t }, dir) => (t ? { type: 'hits.add', payload: { side: t, delta: dir } } : null),
    errors: ({ side: t }, dir) =>
      t ? { type: 'errors.add', payload: { side: t, delta: dir } } : null,
    balls: (_c, dir) => ({ type: 'count.adjust', payload: { field: 'balls', delta: dir } }),
    strikes: (_c, dir) => ({ type: 'count.adjust', payload: { field: 'strikes', delta: dir } }),
    outs: (_c, dir) => ({ type: 'count.adjust', payload: { field: 'outs', delta: dir } }),
  },
  // Solo board: tap B / S / O for a ball, strike or out (walks, strikeouts and side changes
  // follow), R / H / E to add one; swipe the inning left for the next half-inning, right back.
  swipeX: {
    inning: (_c, dir) => ({ type: 'half.step', payload: { delta: dir < 0 ? 1 : -1 } }),
  },
  gestureHelp: [
    g('tap', 'countTap'),
    g('tap', 'statsTap'),
    g('tap', 'baseTap'),
    g('vertical', 'numbers'),
    g('horizontal', 'inningSwipe'),
  ],
  tap: {
    balls: pitch('pitch.ball'),
    strikes: pitch('pitch.strike'),
    outs: pitch('play.out'),
    runs: ({ side: t }) => (t ? { type: 'runs.add', payload: { side: t, delta: 1 } } : null),
    hits: ({ side: t }) => (t ? { type: 'hits.add', payload: { side: t, delta: 1 } } : null),
    errors: ({ side: t }) => (t ? { type: 'errors.add', payload: { side: t, delta: 1 } } : null),
    base: ({ item }) =>
      item ? { type: 'base.toggle', payload: { base: Number(item) as 0 | 1 | 2 } } : null,
  },
  shortcuts: [
    { keys: ['KeyB'], label: { key: 'baseball.ball' }, group: 'game', run: pitch('pitch.ball') },
    {
      keys: ['KeyS'],
      label: { key: 'baseball.strike' },
      group: 'game',
      run: pitch('pitch.strike'),
    },
    { keys: ['KeyF'], label: { key: 'baseball.foul' }, group: 'game', run: pitch('pitch.foul') },
    { keys: ['KeyO'], label: { key: 'baseball.out' }, group: 'game', run: pitch('play.out') },
    {
      keys: ['KeyR'],
      label: { key: 'baseball.shortcuts.run' },
      group: 'score',
      run: ({ state }) => ({
        type: 'runs.add',
        payload: { side: batting(state.sport), delta: 1 },
      }),
    },
  ],
})
