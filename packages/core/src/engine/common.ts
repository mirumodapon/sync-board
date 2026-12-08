// Actions every sport understands: timers, teams, display settings, new game.
import * as v from 'valibot'
import type { MessageRef } from '../i18n/types.ts'
import { formatClock } from '../timer/format.ts'
import type { TenthsMode, TimerState } from '../timer/types.ts'
import type { CommittedAction } from '../types/action.ts'
import type { BoardState, SettingKey } from '../types/board.ts'
import { LOCALES } from '../types/common.ts'
import { SOUND_KINDS, type ActionSpec, type ReduceContext, type SportDefinition } from './sport.ts'

const timerId = v.pipe(v.string(), v.regex(/^[a-z][a-zA-Z0-9]{0,15}$/))
const ms = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100 * 3600_000))
const signedMs = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(-100 * 3600_000),
  v.maxValue(100 * 3600_000),
)
const ids = v.pipe(v.array(timerId), v.minLength(1), v.maxLength(4))
const color = v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/))

const settingSchemas = {
  locale: v.picklist(LOCALES),
  theme: v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,40}$/)),
  sound: v.object({
    enabled: v.boolean(),
    volume: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
  }),
  appearance: v.object({
    fontScale: v.pipe(v.number(), v.minValue(0.5), v.maxValue(2)),
    digits: v.picklist(['barlow', 'dseg7']),
    highContrast: v.boolean(),
  }),
} satisfies Record<SettingKey, v.GenericSchema>

const time = (t: TimerState, value: number): string =>
  formatClock(value, { direction: t.direction })
const ref = (key: MessageRef['key'], params?: MessageRef['params']): MessageRef =>
  params ? { key, params } : { key }

export const commonActions = {
  'timer.start': {
    schema: v.object({ ids }),
    undoable: false,
    describe: () => ref('history.timerStart'),
  },
  'timer.pause': {
    schema: v.object({ ids }),
    undoable: false,
    describe: () => ref('history.timerPause'),
  },
  'timer.set': {
    schema: v.object({ id: timerId, ms }),
    describe: (p, s) =>
      ref('history.timerSet', { time: s.timers[p.id] ? time(s.timers[p.id]!, p.ms) : '' }),
  } satisfies ActionSpec<{ id: string; ms: number }>,
  'timer.adjust': {
    schema: v.object({ ids, deltaMs: signedMs }),
    describe: (p) =>
      ref('history.timerAdjust', {
        delta: `${p.deltaMs >= 0 ? '+' : '−'}${formatClock(Math.abs(p.deltaMs), { direction: 'up' })}`,
      }),
  } satisfies ActionSpec<{ ids: string[]; deltaMs: number }>,
  'timer.reset': {
    schema: v.object({ ids }),
    describe: () => ref('history.timerReset'),
  },
  'timer.configure': {
    schema: v.object({
      id: timerId,
      direction: v.picklist(['up', 'down']),
      durationMs: v.nullable(ms),
    }),
    describe: (p) =>
      ref('history.timerConfigure', { time: formatClock(p.durationMs ?? 0, { direction: 'up' }) }),
  } satisfies ActionSpec<{ id: string; direction: 'up' | 'down'; durationMs: number | null }>,
  'timer.tenths': {
    schema: v.object({ id: timerId, mode: v.picklist(['auto', 'never', 'lastMinute', 'always']) }),
    describe: () => ref('history.timerTenths'),
  } satisfies ActionSpec<{ id: string; mode: TenthsMode }>,
  'timer.expire': {
    schema: v.object({ id: timerId }),
    undoable: false,
    system: true,
    describe: () => ref('history.timerExpire'),
  },
  'team.update': {
    schema: v.object({
      side: v.picklist(['home', 'away']),
      patch: v.object({
        name: v.optional(v.pipe(v.string(), v.maxLength(32))),
        shortName: v.optional(v.pipe(v.string(), v.maxLength(4))),
        color: v.optional(color),
      }),
    }),
    describe: () => ref('history.teamUpdate'),
  },
  'settings.set': {
    schema: v.variant('key', [
      v.object({ key: v.literal('locale'), value: settingSchemas.locale }),
      v.object({ key: v.literal('theme'), value: settingSchemas.theme }),
      v.object({ key: v.literal('sound'), value: settingSchemas.sound }),
      v.object({ key: v.literal('appearance'), value: settingSchemas.appearance }),
    ]),
    undoable: false,
    describe: () => ref('history.settings'),
  },
  'board.reset': {
    schema: v.object({}),
    describe: () => ref('history.boardReset'),
  },
  // A buzzer / horn on demand (end of a break, a substitution…). Not part of undo.
  'signal.sound': {
    schema: v.object({ kind: v.picklist(SOUND_KINDS) }),
    undoable: false,
    describe: () => ref('history.signal'),
  },
} satisfies Record<string, ActionSpec>

export type CommonActionType = keyof typeof commonActions

export function isCommonAction(type: string): type is CommonActionType {
  return Object.hasOwn(commonActions, type)
}

function mapTimers(
  state: BoardState,
  ids: string[],
  fn: (t: TimerState) => TimerState,
): BoardState {
  let timers = state.timers
  for (const id of ids) {
    const t = timers[id]
    if (!t) continue
    const next = fn(t)
    if (next !== t) timers = { ...timers, [id]: next }
  }
  return timers === state.timers ? state : { ...state, timers }
}

export function commonReduce(
  state: BoardState,
  action: CommittedAction,
  ctx: ReduceContext,
  sport: SportDefinition,
): BoardState {
  const { timers: ops, now } = ctx
  const p = action.payload as any
  switch (action.type as CommonActionType) {
    case 'timer.start':
      return mapTimers(state, p.ids, (t) => ops.start(t, now))
    case 'timer.pause':
      return mapTimers(state, p.ids, (t) => ops.pause(t, now))
    case 'timer.set':
      return mapTimers(state, [p.id], (t) => ops.set(t, p.ms, now))
    case 'timer.adjust':
      return mapTimers(state, p.ids, (t) => ops.adjust(t, p.deltaMs, now))
    case 'timer.reset':
      return mapTimers(state, p.ids, (t) => ops.reset(t))
    case 'timer.configure':
      return mapTimers(state, [p.id], (t) => ops.configure(p.direction, p.durationMs, t))
    case 'timer.tenths':
      return mapTimers(state, [p.id], (t) => ops.tenths(t, p.mode))
    case 'timer.expire': {
      const next = mapTimers(state, [p.id], (t) => ops.expire(t, now))
      return next !== state && sport.onTimerExpire ? sport.onTimerExpire(next, p.id, ctx) : next
    }
    case 'team.update': {
      if (!state.teams) return state
      const cur = state.teams[p.side as 'home' | 'away']
      const patch = Object.fromEntries(
        Object.entries(p.patch).filter(([, val]) => val !== undefined),
      )
      if (Object.entries(patch).every(([k, val]) => cur[k as keyof typeof cur] === val))
        return state
      return { ...state, teams: { ...state.teams, [p.side]: { ...cur, ...patch } } }
    }
    case 'settings.set': {
      const key = p.key as SettingKey
      return {
        ...state,
        settings: { ...state.settings, [key]: { value: p.value, updatedAt: now } },
      }
    }
    case 'signal.sound':
      return { ...state, signal: { n: (state.signal?.n ?? 0) + 1, kind: p.kind, at: now } }
    case 'board.reset': {
      const fresh = sport.createInitialState((state.sport as { options: unknown }).options)
      return { ...state, sport: fresh.sport, timers: fresh.timers }
    }
  }
}
