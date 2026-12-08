import * as v from 'valibot'
import type { MessageParam, MessageRef } from '../../i18n/types.ts'
import { defineSport, type ReduceContext } from '../../engine/sport.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import { createTimer, type TimerState } from '../../timer/types.ts'
import type { BoardState } from '../../types/board.ts'
import type { TeamSide } from '../../types/common.ts'
import type { ControlContext, ShortcutDef } from '../../types/controls.ts'

export interface BasketballOptions {
  periods: number
  periodLengthMs: number
  /** 0 = no overtime (e.g. 3x3 goes to "first to 2"). */
  overtimeLengthMs: number
  shotClockMs: number
  shotClockResetShortMs: number
  /** Team fouls from which every foul is penalised with free throws (FIBA: 5th). */
  teamFoulLimit: number
  /** FIBA-style: [first half, second half]. null = timeoutsPerGame. */
  timeoutsPerHalf: [number, number] | null
  timeoutsPerGame: number
  timeoutsPerOvertime: number
  /** Points buttons offered (3x3: 1 and 2). */
  pointValues: number[]
  /** Decision Q12: off by default, the game clock keeps running. */
  shotClockExpiryStopsGameClock: boolean
}

export type BasketballPhase = 'live' | 'break' | 'final'

export interface BasketballState {
  options: BasketballOptions
  /** 1..periods, then overtime periods. */
  period: number
  score: Record<TeamSide, number>
  /** This period (overtime keeps counting from the last regular period, as in FIBA). */
  teamFouls: Record<TeamSide, number>
  timeoutsLeft: Record<TeamSide, number>
  possession: TeamSide | null
  phase: BasketballPhase
}

const MIN = 60_000
const SIDES = ['home', 'away'] as const
const both = <T>(value: T): Record<TeamSide, T> => ({ home: value, away: value })

export const FIBA: BasketballOptions = {
  periods: 4,
  periodLengthMs: 10 * MIN,
  overtimeLengthMs: 5 * MIN,
  shotClockMs: 24_000,
  shotClockResetShortMs: 14_000,
  teamFoulLimit: 5,
  timeoutsPerHalf: [2, 3],
  timeoutsPerGame: 5,
  timeoutsPerOvertime: 1,
  pointValues: [1, 2, 3],
  shotClockExpiryStopsGameClock: false,
}

const optionsSchema = v.object({
  periods: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(8)),
  periodLengthMs: v.pipe(v.number(), v.integer(), v.minValue(MIN), v.maxValue(60 * MIN)),
  overtimeLengthMs: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(30 * MIN)),
  shotClockMs: v.pipe(v.number(), v.integer(), v.minValue(5_000), v.maxValue(60_000)),
  shotClockResetShortMs: v.pipe(v.number(), v.integer(), v.minValue(5_000), v.maxValue(60_000)),
  teamFoulLimit: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(20)),
  timeoutsPerHalf: v.nullable(v.tuple([v.number(), v.number()])),
  timeoutsPerGame: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(20)),
  timeoutsPerOvertime: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10)),
  pointValues: v.pipe(
    v.array(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4))),
    v.minLength(1),
  ),
  shotClockExpiryStopsGameClock: v.boolean(),
})

const side = v.picklist(SIDES)

// ---- helpers -------------------------------------------------------------

export function isOvertime(s: BasketballState): boolean {
  return s.period > s.options.periods
}

export function periodLabel(s: BasketballState): MessageRef {
  return isOvertime(s)
    ? { key: 'basketball.overtimeN', params: { n: s.period - s.options.periods } }
    : { key: 'basketball.periodN', params: { n: s.period } }
}

/** "Bonus": the next foul (or this one) gives free throws. */
export function inBonus(s: BasketballState, team: TeamSide): boolean {
  return s.teamFouls[team] >= s.options.teamFoulLimit - 1
}

function timeoutsFor(o: BasketballOptions, period: number): number {
  if (period > o.periods) return o.timeoutsPerOvertime
  if (!o.timeoutsPerHalf) return o.timeoutsPerGame
  return period <= Math.ceil(o.periods / 2) ? o.timeoutsPerHalf[0] : o.timeoutsPerHalf[1]
}

function periodTimer(o: BasketballOptions, period: number): TimerState {
  return createTimer('down', period > o.periods ? o.overtimeLengthMs : o.periodLengthMs)
}

export const canStartNextPeriod = (s: BasketballState) =>
  !(s.period >= s.options.periods && s.options.overtimeLengthMs === 0)

function teamParam(state: BoardState<BasketballState>, team: TeamSide): MessageParam {
  return state.teams?.[team].name || { key: team === 'home' ? 'common.home' : 'common.away' }
}
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

// ---- sport -----------------------------------------------------------------

const toggleClocks = ({ state, now }: ControlContext<BasketballState>) => {
  const game = state.timers.game!
  if (isRunning(game)) return { type: 'timer.pause', payload: { ids: ['game', 'shot'] } }
  if (displayMsAt(game, now) === 0) return null
  return { type: 'timer.start', payload: { ids: ['game', 'shot'] } }
}
const score = (team: TeamSide, points: number) => () => ({
  type: 'score.add',
  payload: { side: team, points },
})
const foul = (team: TeamSide, delta: number) => () => ({
  type: 'foul.add',
  payload: { side: team, delta },
})
const shotReset =
  (short: boolean) =>
  ({ state }: ControlContext<BasketballState>) => ({
    type: 'shot.reset',
    payload: {
      ms: short ? state.sport.options.shotClockResetShortMs : state.sport.options.shotClockMs,
    },
  })

const shortcuts: ShortcutDef<BasketballState>[] = [
  {
    keys: ['Space'],
    label: { key: 'basketball.shortcuts.toggle' },
    group: 'timer',
    run: toggleClocks,
  },
  ...[1, 2, 3].flatMap((n, i): ShortcutDef<BasketballState>[] => [
    {
      keys: [['KeyQ', 'KeyW', 'KeyE'][i]!],
      label: { key: 'basketball.shortcuts.homeScore' },
      group: 'score',
      run: score('home', n),
      hidden: i > 0,
    },
    {
      keys: [['KeyI', 'KeyO', 'KeyP'][i]!],
      label: { key: 'basketball.shortcuts.awayScore' },
      group: 'score',
      run: score('away', n),
      hidden: i > 0,
    },
  ]),
  {
    keys: ['KeyA', 'KeyL'],
    label: { key: 'basketball.shortcuts.minus' },
    group: 'score',
    run: () => null,
  },
  {
    keys: ['KeyS', 'KeyK'],
    label: { key: 'basketball.shortcuts.foul' },
    group: 'game',
    run: () => null,
  },
  {
    keys: ['KeyD', 'KeyJ'],
    label: { key: 'basketball.shortcuts.timeout' },
    group: 'game',
    run: () => null,
  },
  {
    keys: ['KeyZ', 'KeyX'],
    label: { key: 'basketball.shortcuts.shot' },
    group: 'timer',
    run: () => null,
  },
  {
    keys: ['ArrowLeft', 'ArrowRight'],
    label: { key: 'basketball.shortcuts.possession' },
    group: 'game',
    run: () => null,
  },
  {
    keys: ['KeyN'],
    label: { key: 'basketball.shortcuts.next' },
    group: 'game',
    hold: true,
    run: ({ state }) =>
      canStartNextPeriod(state.sport) ? { type: 'period.next', payload: {} } : null,
  },
]

/**
 * Shortcuts with two keys (home / away) share one help line; expand them into one def per key
 * so each key does its own thing.
 */
function expand(defs: ShortcutDef<BasketballState>[]): ShortcutDef<BasketballState>[] {
  const pairs: Record<
    string,
    [ShortcutDef<BasketballState>['run'], ShortcutDef<BasketballState>['run']]
  > = {
    'basketball.shortcuts.minus': [score('home', -1), score('away', -1)],
    'basketball.shortcuts.foul': [foul('home', 1), foul('away', 1)],
    'basketball.shortcuts.timeout': [
      () => ({ type: 'timeout.take', payload: { side: 'home' } }),
      () => ({ type: 'timeout.take', payload: { side: 'away' } }),
    ],
    'basketball.shortcuts.shot': [shotReset(false), shotReset(true)],
    'basketball.shortcuts.possession': [
      () => ({ type: 'possession.set', payload: { side: 'home' } }),
      () => ({ type: 'possession.set', payload: { side: 'away' } }),
    ],
  }
  return defs.flatMap((d) => {
    const pair = pairs[d.label.key]
    if (!pair) return [d]
    // The hidden def comes first so its key wins; the visible one documents both keys.
    return [
      { ...d, keys: [d.keys[1]!], run: pair[1], hidden: true },
      { ...d, run: pair[0] },
    ]
  })
}

function reduce(
  state: BoardState<BasketballState>,
  action: { type: string; payload: unknown },
  ctx: ReduceContext,
): BoardState<BasketballState> {
  const s = state.sport
  const p = action.payload as any
  const sport = (patch: Partial<BasketballState>) => ({ ...state, sport: { ...s, ...patch } })
  switch (action.type) {
    case 'score.add': {
      const next = Math.max(0, s.score[p.side as TeamSide] + p.points)
      if (next === s.score[p.side as TeamSide]) return state
      return sport({ score: { ...s.score, [p.side]: next } })
    }
    case 'foul.add': {
      const next = Math.max(0, s.teamFouls[p.side as TeamSide] + p.delta)
      if (next === s.teamFouls[p.side as TeamSide]) return state
      return sport({ teamFouls: { ...s.teamFouls, [p.side]: next } })
    }
    case 'timeout.take': {
      if (s.timeoutsLeft[p.side as TeamSide] <= 0) return state
      // A timeout stops both clocks.
      const timers = Object.fromEntries(
        Object.entries(state.timers).map(([id, t]) => [id, ctx.timers.pause(t, ctx.now)]),
      )
      return {
        ...state,
        timers,
        sport: {
          ...s,
          timeoutsLeft: { ...s.timeoutsLeft, [p.side]: s.timeoutsLeft[p.side as TeamSide] - 1 },
        },
      }
    }
    case 'timeout.adjust': {
      const next = Math.max(0, Math.min(20, s.timeoutsLeft[p.side as TeamSide] + p.delta))
      if (next === s.timeoutsLeft[p.side as TeamSide]) return state
      return sport({ timeoutsLeft: { ...s.timeoutsLeft, [p.side]: next } })
    }
    case 'possession.set':
      return p.side === s.possession ? state : sport({ possession: p.side })
    case 'shot.reset': {
      const shot = state.timers.shot!
      const game = state.timers.game!
      // Keep running if the game clock is running (live ball), otherwise wait for the start.
      let next = ctx.timers.set(ctx.timers.reset(shot), p.ms, ctx.now)
      if (isRunning(game)) next = ctx.timers.start(next, ctx.now)
      return { ...state, timers: { ...state.timers, shot: next } }
    }
    case 'period.next': {
      if (!canStartNextPeriod(s)) return state
      const period = s.period + 1
      const o = s.options
      const half = Math.ceil(o.periods / 2)
      // Timeouts refill for the second half (FIBA) and for every overtime.
      const newHalf = period > o.periods || (o.timeoutsPerHalf !== null && period === half + 1)
      return {
        ...state,
        timers: { game: periodTimer(o, period), shot: createTimer('down', o.shotClockMs) },
        sport: {
          ...s,
          period,
          phase: 'live',
          // FIBA: fouls in overtime count as the 4th period.
          teamFouls: period > o.periods ? s.teamFouls : both(0),
          timeoutsLeft: newHalf ? both(timeoutsFor(o, period)) : s.timeoutsLeft,
        },
      }
    }
    default:
      return state
  }
}

export const basketball = defineSport<BasketballState, BasketballOptions>({
  id: 'basketball',
  version: 1,
  teams: true,
  icon: 'IconBallBasketball',
  category: 'sports',
  defaultLayout: 'basketball-classic',
  optionsSchema,
  defaultOptions: FIBA,
  presets: [
    { id: 'fiba', label: { key: 'basketball.presets.fiba' }, options: FIBA },
    {
      id: 'nba',
      label: { key: 'basketball.presets.nba' },
      options: {
        periodLengthMs: 12 * MIN,
        timeoutsPerHalf: null,
        timeoutsPerGame: 7,
        timeoutsPerOvertime: 2,
      },
    },
    {
      id: 'threeByThree',
      label: { key: 'basketball.presets.threeByThree' },
      options: {
        periods: 1,
        periodLengthMs: 10 * MIN,
        overtimeLengthMs: 0,
        shotClockMs: 12_000,
        shotClockResetShortMs: 12_000,
        teamFoulLimit: 7,
        timeoutsPerHalf: null,
        timeoutsPerGame: 1,
        timeoutsPerOvertime: 0,
        pointValues: [1, 2],
      },
    },
    {
      id: 'school',
      label: { key: 'basketball.presets.school' },
      options: { periodLengthMs: 8 * MIN },
    },
  ],
  createInitialState: (options) => ({
    sport: {
      options,
      period: 1,
      score: both(0),
      teamFouls: both(0),
      timeoutsLeft: both(timeoutsFor(options, 1)),
      possession: null,
      phase: 'live',
    },
    timers: { game: periodTimer(options, 1), shot: createTimer('down', options.shotClockMs) },
  }),
  actions: {
    'score.add': {
      schema: v.object({
        side,
        points: v.pipe(v.number(), v.integer(), v.minValue(-3), v.maxValue(4), v.notValue(0)),
      }),
      describe: (p, state) => ({
        key: 'basketball.history.score',
        params: { team: teamParam(state, p.side), points: signed(p.points) },
      }),
    },
    'foul.add': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'basketball.history.foul',
        params: { team: teamParam(state, p.side), delta: signed(p.delta) },
      }),
    },
    'timeout.take': {
      schema: v.object({ side }),
      describe: (p, state) => ({
        key: 'basketball.history.timeout',
        params: { team: teamParam(state, p.side) },
      }),
    },
    'timeout.adjust': {
      schema: v.object({ side, delta: v.picklist([1, -1]) }),
      describe: (p, state) => ({
        key: 'basketball.history.timeoutAdjust',
        params: { team: teamParam(state, p.side), delta: signed(p.delta) },
      }),
    },
    'possession.set': {
      schema: v.object({ side: v.nullable(side) }),
      describe: (p, state) =>
        p.side
          ? { key: 'basketball.history.possession', params: { team: teamParam(state, p.side) } }
          : { key: 'basketball.history.possessionClear' },
    },
    'shot.reset': {
      schema: v.object({
        ms: v.pipe(v.number(), v.integer(), v.minValue(1000), v.maxValue(60_000)),
      }),
      describe: (p) => ({
        key: 'basketball.history.shotReset',
        params: { s: Math.round(p.ms / 1000) },
      }),
    },
    'period.next': {
      schema: v.object({}),
      describe: (_p, state) => ({
        key: 'basketball.history.nextPeriod',
        params: { period: periodLabel({ ...state.sport, period: state.sport.period + 1 }) },
      }),
    },
  },
  reduce,
  onTimerExpire(state, timerId, ctx) {
    const s = state.sport
    if (timerId === 'game') {
      const over = s.period >= s.options.periods && s.score.home !== s.score.away
      return {
        ...state,
        timers: { ...state.timers, shot: ctx.timers.pause(state.timers.shot!, ctx.now) },
        sport: { ...s, phase: over ? 'final' : 'break' },
      }
    }
    if (timerId === 'shot' && s.options.shotClockExpiryStopsGameClock)
      return {
        ...state,
        timers: { ...state.timers, game: ctx.timers.pause(state.timers.game!, ctx.now) },
      }
    return state
  },
  controls: [
    {
      id: 'game-clock',
      layout: 'stack',
      items: [
        {
          kind: 'timer',
          label: { key: 'basketball.gameClock' },
          timerIds: ['game'],
          runIds: ['game', 'shot'],
          adjust: [-10_000, -1_000, 1_000, 10_000],
          allowSet: true,
          allowReset: true,
          tenthsBelowMs: 60_000,
        },
      ],
    },
    {
      id: 'shot-clock',
      layout: 'row',
      items: [
        {
          kind: 'timer',
          label: { key: 'basketball.shotClock' },
          timerIds: ['shot'],
          compact: true,
          secondsOnly: true,
          adjust: [-1_000, 1_000],
          allowSet: true,
          tenthsBelowMs: 5_000,
        },
        {
          kind: 'button',
          label: ({ state }) => String(state.sport.options.shotClockMs / 1000),
          action: shotReset(false),
          variant: 'primary',
          size: 'xl',
        },
        {
          kind: 'button',
          label: ({ state }) => String(state.sport.options.shotClockResetShortMs / 1000),
          action: shotReset(true),
          variant: 'secondary',
          size: 'xl',
          disabled: ({ state }) =>
            state.sport.options.shotClockResetShortMs === state.sport.options.shotClockMs,
        },
      ],
    },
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
        ...[1, 2, 3].map((n) => ({
          kind: 'button' as const,
          label: `+${n}`,
          variant: 'team' as const,
          size: 'xl' as const,
          action: ({ side: t }: ControlContext<BasketballState>) => ({
            type: 'score.add',
            payload: { side: t, points: n },
          }),
          hidden: ({ state }: ControlContext<BasketballState>) =>
            !state.sport.options.pointValues.includes(n),
        })),
        {
          kind: 'button',
          label: { key: 'basketball.minusOne' },
          variant: 'ghost',
          size: 'md',
          action: ({ side: t }) => ({ type: 'score.add', payload: { side: t, points: -1 } }),
        },
        {
          kind: 'stepper',
          label: ({ state, side: t }) =>
            inBonus(state.sport, t!) ? { key: 'basketball.bonus' } : { key: 'basketball.fouls' },
          value: ({ state, side: t }) => state.sport.teamFouls[t!],
          inc: ({ side: t }) => ({ type: 'foul.add', payload: { side: t, delta: 1 } }),
          dec: ({ side: t }) => ({ type: 'foul.add', payload: { side: t, delta: -1 } }),
        },
        {
          kind: 'button',
          label: ({ state, side: t }) => ({
            key: 'basketball.timeoutsLeft',
            params: { n: state.sport.timeoutsLeft[t!] },
          }),
          icon: 'IconHandStop',
          guard: 'confirm',
          size: 'md',
          disabled: ({ state, side: t }) => state.sport.timeoutsLeft[t!] <= 0,
          action: ({ side: t }) => ({ type: 'timeout.take', payload: { side: t } }),
        },
        {
          kind: 'button',
          label: { key: 'basketball.possession' },
          icon: 'IconArrowsExchange',
          size: 'md',
          active: ({ state, side: t }) => state.sport.possession === t,
          action: ({ state, side: t }) => ({
            type: 'possession.set',
            payload: { side: state.sport.possession === t ? null : t },
          }),
        },
      ],
    },
    {
      id: 'period',
      layout: 'row',
      items: [
        {
          kind: 'value',
          label: { key: 'basketball.period' },
          value: ({ state }) => periodLabel(state.sport),
        },
        {
          kind: 'button',
          label: { key: 'basketball.nextPeriod' },
          icon: 'IconPlayerTrackNext',
          guard: 'longPress',
          size: 'lg',
          disabled: ({ state }) => !canStartNextPeriod(state.sport),
          action: () => ({ type: 'period.next', payload: {} }),
        },
        {
          kind: 'button',
          label: { key: 'basketball.newGame' },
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
    score: ({ side }, dir) => (side ? { type: 'score.add', payload: { side, points: dir } } : null),
    fouls: ({ side }, dir) => (side ? { type: 'foul.add', payload: { side, delta: dir } } : null),
    game: (_c, dir) => ({ type: 'timer.adjust', payload: { ids: ['game'], deltaMs: dir * 1000 } }),
    shot: (_c, dir) => ({ type: 'timer.adjust', payload: { ids: ['shot'], deltaMs: dir * 1000 } }),
  },
  shortcuts: expand(shortcuts),
})
