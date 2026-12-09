import * as v from 'valibot'
import type { MessageParam } from '../../i18n/types.ts'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { BoardState } from '../../types/board.ts'

/**
 * A leaderboard: any number of entries (players, teams, houses…) with a score, ranked live.
 * Ties share a rank (1, 2, 2, 4). The operator adds, renames and scores entries.
 */
export interface LeaderboardOptions {
  /** Which way ranks: `desc` = highest score first (points), `asc` = lowest first (time, strokes). */
  order: 'desc' | 'asc'
  /** Size of one −/+ step and of one swipe. */
  step: 1 | 5 | 10
}

export interface LeaderboardEntry {
  id: string
  /** Order of creation: the default name ("Entry 3") and the tie-breaker. */
  no: number
  /** Empty: shown as "Entry <no>". */
  name: string
  color: string
  score: number
}

export interface LeaderboardState {
  options: LeaderboardOptions
  title: string
  entries: LeaderboardEntry[]
  /** Spotlighted entry, highlighted on the display. */
  highlight: string | null
  nextNo: number
}

export interface RankedEntry extends LeaderboardEntry {
  rank: number
}

export const MAX_ENTRIES = 40
export const MAX_SCORE = 999_999
const PALETTE = [
  '#1e66f5',
  '#d20f39',
  '#40a02b',
  '#df8e1d',
  '#8839ef',
  '#179299',
  '#fe640b',
  '#ea76cb',
]
export const entryColor = (no: number) => PALETTE[(no - 1) % PALETTE.length]!

const clamp = (n: number) => Math.max(-MAX_SCORE, Math.min(MAX_SCORE, Math.round(n)))
const entry = (no: number): LeaderboardEntry => ({
  id: `e${no}`,
  no,
  name: '',
  color: entryColor(no),
  score: 0,
})

/** Entries in ranking order with their rank; ties share the rank and keep creation order. */
export function ranked(s: LeaderboardState): RankedEntry[] {
  const sign = s.options.order === 'asc' ? 1 : -1
  const sorted = [...s.entries].sort((a, b) => sign * (a.score - b.score) || a.no - b.no)
  let rank = 0
  return sorted.map((e, i) => {
    if (i === 0 || e.score !== sorted[i - 1]!.score) rank = i + 1
    return { ...e, rank }
  })
}

export const entryName = (e: LeaderboardEntry): MessageParam =>
  e.name || { key: 'leaderboard.entryN', params: { n: e.no } }

const find = (s: LeaderboardState, id: string) => s.entries.find((e) => e.id === id)
const label = (state: BoardState<LeaderboardState>, id: string): MessageParam => {
  const e = find(state.sport, id)
  return e ? entryName(e) : id
}
const id = v.pipe(v.string(), v.maxLength(16))
const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`)

export const leaderboard = defineSport<LeaderboardState, LeaderboardOptions>({
  id: 'leaderboard',
  version: 1,
  teams: false,
  icon: 'IconTrophy',
  category: 'general',
  defaultLayout: 'leaderboard-classic',
  optionsSchema: v.object({
    order: v.picklist(['desc', 'asc']),
    step: v.picklist([1, 5, 10]),
  }),
  defaultOptions: { order: 'desc', step: 1 },
  presets: [
    {
      id: 'points',
      label: { key: 'leaderboard.presets.points' },
      options: { order: 'desc', step: 1 },
    },
    { id: 'big', label: { key: 'leaderboard.presets.big' }, options: { order: 'desc', step: 10 } },
    {
      id: 'lowest',
      label: { key: 'leaderboard.presets.lowest' },
      options: { order: 'asc', step: 1 },
    },
  ],
  createInitialState: (options) => ({
    sport: { options, title: '', entries: [1, 2, 3, 4].map(entry), highlight: null, nextNo: 5 },
    timers: {},
  }),
  actions: {
    'entry.add': {
      schema: v.object({}),
      describe: (_p, state) => ({
        key: 'leaderboard.history.add',
        params: { name: { key: 'leaderboard.entryN', params: { n: state.sport.nextNo } } },
      }),
    },
    'entry.remove': {
      schema: v.object({ id }),
      describe: (p, state) => ({
        key: 'leaderboard.history.remove',
        params: { name: label(state, p.id) },
      }),
    },
    'entry.rename': {
      schema: v.object({ id, name: v.pipe(v.string(), v.maxLength(40)) }),
      describe: (p) => ({ key: 'leaderboard.history.rename', params: { name: p.name } }),
    },
    'entry.color': {
      schema: v.object({ id, color: v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i)) }),
      describe: (p, state) => ({
        key: 'leaderboard.history.color',
        params: { name: label(state, p.id) },
      }),
    },
    'entry.score': {
      schema: v.object({
        id,
        delta: v.pipe(v.number(), v.integer(), v.minValue(-1000), v.maxValue(1000)),
      }),
      describe: (p, state) => ({
        key: 'leaderboard.history.score',
        params: { name: label(state, p.id), delta: signed(p.delta) },
      }),
    },
    'entry.set': {
      schema: v.object({
        id,
        score: v.pipe(v.number(), v.integer(), v.minValue(-MAX_SCORE), v.maxValue(MAX_SCORE)),
      }),
      describe: (p, state) => ({
        key: 'leaderboard.history.set',
        params: { name: label(state, p.id), score: p.score },
      }),
    },
    'entry.highlight': {
      schema: v.object({ id: v.nullable(id) }),
      describe: (p, state) =>
        p.id
          ? { key: 'leaderboard.history.highlight', params: { name: label(state, p.id) } }
          : { key: 'leaderboard.history.unhighlight' },
    },
    'title.set': {
      schema: v.object({ title: v.pipe(v.string(), v.maxLength(60)) }),
      describe: (p) => ({ key: 'leaderboard.history.title', params: { title: p.title } }),
    },
    'scores.reset': {
      schema: v.object({}),
      describe: () => ({ key: 'leaderboard.history.reset' }),
    },
    'options.set': {
      schema: v.object({
        order: v.optional(v.picklist(['desc', 'asc'])),
        step: v.optional(v.picklist([1, 5, 10])),
      }),
      describe: () => ({ key: 'leaderboard.history.options' }),
    },
  },
  reduce(state, action) {
    const s = state.sport
    const sport = (patch: Partial<LeaderboardState>) => ({ ...state, sport: { ...s, ...patch } })
    const p = action.payload as Record<string, unknown> & { id: string }
    const update = (fn: (e: LeaderboardEntry) => LeaderboardEntry) => {
      const cur = find(s, p.id)
      if (!cur) return state
      const next = fn(cur)
      if (JSON.stringify(next) === JSON.stringify(cur)) return state
      return sport({ entries: s.entries.map((e) => (e.id === cur.id ? next : e)) })
    }
    switch (action.type) {
      case 'entry.add':
        if (s.entries.length >= MAX_ENTRIES) return state
        return sport({ entries: [...s.entries, entry(s.nextNo)], nextNo: s.nextNo + 1 })
      case 'entry.remove':
        if (!find(s, p.id)) return state
        return sport({
          entries: s.entries.filter((e) => e.id !== p.id),
          highlight: s.highlight === p.id ? null : s.highlight,
        })
      case 'entry.rename':
        return update((e) => ({ ...e, name: (p.name as string).trim() }))
      case 'entry.color':
        return update((e) => ({ ...e, color: (p.color as string).toLowerCase() }))
      case 'entry.score':
        return update((e) => ({ ...e, score: clamp(e.score + (p.delta as number)) }))
      case 'entry.set':
        return update((e) => ({ ...e, score: clamp(p.score as number) }))
      case 'entry.highlight': {
        const next = p.id && find(s, p.id) ? p.id : null
        return next === s.highlight ? state : sport({ highlight: next })
      }
      case 'title.set': {
        const title = (p as unknown as { title: string }).title.trim()
        return title === s.title ? state : sport({ title })
      }
      case 'scores.reset':
        if (s.entries.every((e) => e.score === 0)) return state
        return sport({ entries: s.entries.map((e) => ({ ...e, score: 0 })) })
      case 'options.set': {
        const q = action.payload as Partial<LeaderboardOptions>
        const options = { ...s.options, ...q }
        return options.order === s.options.order && options.step === s.options.step
          ? state
          : sport({ options })
      }
      default:
        return state
    }
  },
  controls: [
    {
      id: 'entries',
      layout: 'stack',
      items: [{ kind: 'custom', component: 'leaderboard.entries' }],
    },
  ],
  settings: [
    {
      id: 'ranking',
      layout: 'stack',
      items: [
        {
          kind: 'select',
          label: { key: 'leaderboard.order' },
          options: [
            { value: 'desc', label: { key: 'leaderboard.orderDesc' } },
            { value: 'asc', label: { key: 'leaderboard.orderAsc' } },
          ],
          value: ({ state }) => state.sport.options.order,
          action: (value) => ({ type: 'options.set', payload: { order: value } }),
        },
        {
          kind: 'select',
          label: { key: 'leaderboard.step' },
          options: [1, 5, 10].map((n) => ({ value: String(n), label: `±${n}` })),
          value: ({ state }) => String(state.sport.options.step),
          action: (value) => ({ type: 'options.set', payload: { step: Number(value) } }),
        },
      ],
    },
  ],
  // On a solo board: swipe a row to change its score, tap it to spotlight it.
  swipe: {
    entry: ({ state, item }, dir) =>
      item
        ? { type: 'entry.score', payload: { id: item, delta: dir * state.sport.options.step } }
        : null,
  },
  gestureHelp: [g('vertical', 'entrySwipe'), g('tap', 'entryTap')],
  tap: {
    entry: ({ state, item }) =>
      item
        ? { type: 'entry.highlight', payload: { id: state.sport.highlight === item ? null : item } }
        : null,
  },
  shortcuts: [
    {
      keys: ['KeyH'],
      label: { key: 'leaderboard.shortcuts.unhighlight' },
      group: 'score',
      run: ({ state }) =>
        state.sport.highlight ? { type: 'entry.highlight', payload: { id: null } } : null,
    },
  ],
})
