import * as v from 'valibot'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import type { MessageRef } from '../../i18n/types.ts'
import { clockStep } from '../../timer/format.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import { createTimer } from '../../timer/types.ts'
import type { BoardState } from '../../types/board.ts'
import type { ControlContext } from '../../types/controls.ts'

// A table companion for a hidden-role quest game: only what every player may see (quests, the
// rejected-team track, the leader, the winner). Roles stay with the cards.

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 10
export const QUESTS = 5
/** Five rejected teams in a row hand the game to evil. */
export const MAX_REJECTS = 5

/** Team size of each quest, by player count. */
const TEAM_SIZES: Record<number, readonly number[]> = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
}
/** [good, evil] by player count. */
const SIDES: Record<number, readonly [number, number]> = {
  5: [3, 2],
  6: [4, 2],
  7: [4, 3],
  8: [5, 3],
  9: [6, 3],
  10: [6, 4],
}

export const teamSize = (players: number, quest: number) => TEAM_SIZES[players]![quest]!
/** Fail cards that make the quest fail: two for the fourth quest with 7 or more players. */
export const failsNeeded = (players: number, quest: number) => (quest === 3 && players >= 7 ? 2 : 1)
export const sides = (players: number) => SIDES[players]!

export interface AvalonOptions {
  players: number
  /** Discussion countdown. */
  talkMs: number
  /** false: no discussion timer at all (Settings). Missing means on. */
  talk?: boolean
}

export interface QuestResult {
  /** Fail cards played; null when set by a tap on a solo board (count not known). */
  fails: number | null
  success: boolean
}

export type AvalonPhase = 'vote' | 'quest' | 'assassin' | 'over'
export type AvalonWinner = 'good' | 'evil'
export type AvalonReason = 'quests' | 'rejects' | 'assassin'

export interface AvalonState {
  options: AvalonOptions
  quests: (QuestResult | null)[]
  /** Teams rejected in a row for the current quest. */
  rejects: number
  /** Seat of the current leader, 1-based. */
  leader: number
  phase: AvalonPhase
  winner: AvalonWinner | null
  reason: AvalonReason | null
  /** The assassin's pick once three quests succeeded; missing means not yet. */
  assassin?: AssassinResult | null
}

export type AssassinResult = 'hit' | 'miss'
export const QUEST_CYCLE = [null, 'success', 'fail'] as const
export const ASSASSIN_CYCLE = [null, 'hit', 'miss'] as const

/** The quest being played: the first one without a result (the last one when all are done). */
export const currentQuest = (s: AvalonState) => {
  const i = s.quests.findIndex((q) => q === null)
  return i < 0 ? QUESTS - 1 : i
}
export const tally = (s: AvalonState) => ({
  good: s.quests.filter((q) => q?.success).length,
  evil: s.quests.filter((q) => q && !q.success).length,
})

const MIN = 60_000
const TALK_STEPS = [30_000, MIN, 2 * MIN, 3 * MIN, 5 * MIN] as const

const initial = (options: AvalonOptions): { sport: AvalonState; timers: BoardState['timers'] } => ({
  sport: {
    options,
    quests: Array.from({ length: QUESTS }, () => null),
    rejects: 0,
    leader: 1,
    phase: 'vote',
    winner: null,
    reason: null,
  },
  timers: { talk: createTimer('down', options.talkMs) },
})

/**
 * Phase and winner follow from the data (quests, rejected teams, the assassin's pick), so any
 * of them can be changed in any order, e.g. tapped round on a solo board. `playing` is the phase
 * while nobody has won yet.
 */
export function settle(s: AvalonState, playing: 'vote' | 'quest' = 'vote'): AvalonState {
  const { good, evil } = tally(s)
  const end = (winner: AvalonWinner, reason: AvalonReason): AvalonState => ({
    ...s,
    phase: 'over',
    winner,
    reason,
  })
  if (evil >= 3) return end('evil', 'quests')
  if (s.rejects >= MAX_REJECTS) return end('evil', 'rejects')
  if (good >= 3) {
    if (s.assassin === 'hit') return end('evil', 'assassin')
    if (s.assassin === 'miss') return end('good', 'quests')
    return { ...s, phase: 'assassin', winner: null, reason: null }
  }
  // Fewer than three good quests: an earlier pick no longer counts.
  return { ...s, phase: playing, winner: null, reason: null, assassin: null }
}
/** The assassin may choose: three good quests, evil has not already won. */
export const assassinUp = (s: AvalonState) => {
  const { good, evil } = tally(s)
  return good >= 3 && evil < 3 && s.rejects < MAX_REJECTS
}

const nextSeat = (s: AvalonState) => (s.leader % s.options.players) + 1

/** The shown phase, e.g. "Team vote for quest 2". */
export function phaseLabel(s: AvalonState): MessageRef {
  if (s.phase === 'over')
    return { key: s.winner === 'good' ? 'avalon.goodWins' : 'avalon.evilWins' }
  if (s.phase === 'assassin') return { key: 'avalon.assassinPhase' }
  const n = currentQuest(s) + 1
  return s.phase === 'quest'
    ? { key: 'avalon.questPhase', params: { n, size: teamSize(s.options.players, n - 1) } }
    : { key: 'avalon.votePhase', params: { n, size: teamSize(s.options.players, n - 1) } }
}

type Ctx = ControlContext<AvalonState>

/** Whether the discussion timer is used (Settings). */
export const talkOn = (s: AvalonState) => s.options.talk !== false

const toggleTalk = ({ state, now }: Ctx) => {
  if (!talkOn(state.sport)) return null
  const t = state.timers.talk!
  if (isRunning(t)) return { type: 'timer.pause', payload: { ids: ['talk'] } }
  if (displayMsAt(t, now) === 0)
    return [
      { type: 'timer.reset', payload: { ids: ['talk'] } },
      { type: 'timer.start', payload: { ids: ['talk'] } },
    ]
  return { type: 'timer.start', payload: { ids: ['talk'] } }
}
const vote =
  (approved: boolean) =>
  ({ state }: Ctx) =>
    state.sport.phase === 'vote' ? { type: 'vote.result', payload: { approved } } : null

const playersSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(MIN_PLAYERS),
  v.maxValue(MAX_PLAYERS),
)
const talkSchema = v.picklist([...TALK_STEPS])

export const avalon = defineSport<AvalonState, AvalonOptions>({
  id: 'avalon',
  version: 1,
  teams: false,
  icon: 'IconSwords',
  category: 'boardgames',
  defaultLayout: 'avalon-classic',
  optionsSchema: v.object({
    players: playersSchema,
    talkMs: talkSchema,
    talk: v.optional(v.boolean()),
  }),
  defaultOptions: { players: 7, talkMs: 2 * MIN },
  // The create page starts on the one matching defaultOptions (7 players).
  presets: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map(
    (n) => ({
      id: `p${n}`,
      label: { key: 'avalon.playersN', params: { n } },
      options: { players: n },
    }),
  ),
  createInitialState: initial,
  actions: {
    'vote.result': {
      schema: v.object({ approved: v.boolean() }),
      describe: (p) => ({
        key: p.approved ? 'avalon.history.approved' : 'avalon.history.rejected',
      }),
    },
    'quest.result': {
      schema: v.object({
        fails: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(5)),
      }),
      describe: (p) => ({ key: 'avalon.history.quest', params: { fails: p.fails } }),
    },
    'assassin.result': {
      schema: v.object({ hit: v.boolean() }),
      describe: (p) => ({ key: p.hit ? 'avalon.history.hit' : 'avalon.history.miss' }),
    },
    'quest.set': {
      schema: v.object({
        quest: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(QUESTS - 1)),
        result: v.nullable(v.picklist(['success', 'fail'])),
      }),
      describe: (p) => ({
        key: `avalon.history.quest${p.result === 'success' ? 'Success' : p.result === 'fail' ? 'Fail' : 'Clear'}`,
        params: { n: p.quest + 1 },
      }),
    },
    'rejects.set': {
      schema: v.object({
        n: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(MAX_REJECTS)),
      }),
      describe: (p) => ({ key: 'avalon.history.rejects', params: { n: p.n } }),
    },
    'assassin.set': {
      schema: v.object({ result: v.nullable(v.picklist(['hit', 'miss'])) }),
      describe: (p) => ({
        key:
          p.result === 'hit'
            ? 'avalon.history.hit'
            : p.result === 'miss'
              ? 'avalon.history.miss'
              : 'avalon.history.assassinClear',
      }),
    },
    'leader.set': {
      schema: v.object({
        seat: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_PLAYERS)),
      }),
      describe: (p) => ({ key: 'avalon.history.leader', params: { seat: p.seat } }),
    },
    'players.set': {
      schema: v.object({ players: playersSchema }),
      describe: (p) => ({ key: 'avalon.playersN', params: { n: p.players } }),
    },
    'talk.enable': {
      schema: v.object({ on: v.boolean() }),
      describe: (p) => ({ key: p.on ? 'avalon.history.talkOn' : 'avalon.history.talkOff' }),
    },
    'talk.length': {
      schema: v.object({ ms: talkSchema }),
      describe: (p) => ({ key: 'avalon.history.talk', params: { s: p.ms / 1000 } }),
    },
  },
  reduce(state, action, ctx) {
    const s = state.sport
    const p = action.payload as any
    const talk = state.timers.talk!
    // A new team is proposed: the discussion clock goes back to the top.
    const freshTalk = { ...state.timers, talk: ctx.timers.reset(talk) }
    switch (action.type) {
      case 'vote.result': {
        if (s.phase !== 'vote') return state
        if (p.approved)
          return {
            ...state,
            sport: { ...s, phase: 'quest', rejects: 0, leader: nextSeat(s) },
            timers: freshTalk,
          }
        return {
          ...state,
          sport: settle({ ...s, rejects: s.rejects + 1, leader: nextSeat(s) }),
          timers: freshTalk,
        }
      }
      case 'quest.result': {
        if (s.phase !== 'quest') return state
        const i = currentQuest(s)
        const size = teamSize(s.options.players, i)
        if (p.fails > size) return state
        const result = { fails: p.fails, success: p.fails < failsNeeded(s.options.players, i) }
        const quests = s.quests.map((q, j) => (j === i ? result : q))
        return { ...state, sport: settle({ ...s, quests }) }
      }
      case 'assassin.result':
        if (s.phase !== 'assassin') return state
        return { ...state, sport: settle({ ...s, assassin: p.hit ? 'hit' : 'miss' }) }
      // Solo-board taps: set one piece of data, the rest follows.
      case 'quest.set': {
        const cur = s.quests[p.quest]
        const now = cur ? (cur.success ? 'success' : 'fail') : null
        if (p.result === now) return state
        const quests = s.quests.map((q, j) =>
          j === p.quest ? (p.result ? { fails: null, success: p.result === 'success' } : null) : q,
        )
        const next = { ...s, quests }
        // Still waiting for the same quest's cards: stay on it.
        const playing =
          s.phase === 'quest' && currentQuest(next) === currentQuest(s) ? 'quest' : 'vote'
        return { ...state, sport: settle(next, playing) }
      }
      case 'rejects.set':
        if (p.n === s.rejects) return state
        return {
          ...state,
          sport: settle({ ...s, rejects: p.n }, s.phase === 'quest' ? 'quest' : 'vote'),
        }
      case 'assassin.set':
        if (!assassinUp(s) || (s.assassin ?? null) === p.result) return state
        return { ...state, sport: settle({ ...s, assassin: p.result }) }
      case 'leader.set':
        if (p.seat > s.options.players || p.seat === s.leader) return state
        return { ...state, sport: { ...s, leader: p.seat } }
      case 'players.set': {
        if (p.players === s.options.players) return state
        // A different table is a new game.
        const fresh = initial({ ...s.options, players: p.players })
        return { ...state, sport: fresh.sport, timers: fresh.timers }
      }
      case 'talk.enable': {
        if (p.on === talkOn(s)) return state
        return {
          ...state,
          sport: { ...s, options: { ...s.options, talk: p.on } },
          // Off stops it and puts it back to the top, so it can't buzz unseen.
          timers: freshTalk,
        }
      }
      case 'talk.length': {
        if (p.ms === s.options.talkMs) return state
        return {
          ...state,
          sport: { ...s, options: { ...s.options, talkMs: p.ms } },
          timers: { ...state.timers, talk: ctx.timers.reset(talk, p.ms) },
        }
      }
      default:
        return state
    }
  },
  controls: [
    {
      id: 'talk',
      // Clock, start / pause and reset on one line.
      layout: 'inline',
      visible: ({ state }) => talkOn(state.sport),
      items: [
        {
          kind: 'timer',
          label: { key: 'avalon.talk' },
          timerIds: ['talk'],
          compact: true,
          adjust: [-10_000, 10_000],
        },
        {
          kind: 'button',
          label: ({ state }) => ({
            key: isRunning(state.timers.talk!) ? 'common.pause' : 'common.start',
          }),
          icon: ({ state }) =>
            isRunning(state.timers.talk!) ? 'IconPlayerPause' : 'IconPlayerPlay',
          variant: 'primary',
          size: 'xl',
          action: toggleTalk,
        },
        {
          kind: 'button',
          label: { key: 'common.reset' },
          icon: 'IconRefresh',
          size: 'xl',
          action: () => ({ type: 'timer.reset', payload: { ids: ['talk'] } }),
        },
      ],
    },
    {
      id: 'vote',
      title: ({ state }) => phaseLabel(state.sport),
      layout: 'grid',
      visible: ({ state }) => state.sport.phase === 'vote',
      items: [
        {
          kind: 'button',
          label: { key: 'avalon.approve' },
          icon: 'IconCheck',
          variant: 'primary',
          size: 'xl',
          action: vote(true),
        },
        {
          kind: 'button',
          label: { key: 'avalon.reject' },
          icon: 'IconX',
          variant: 'neutral',
          size: 'xl',
          action: vote(false),
        },
      ],
    },
    {
      id: 'quest',
      title: ({ state }) => phaseLabel(state.sport),
      layout: 'grid',
      visible: ({ state }) => state.sport.phase === 'quest',
      items: [0, 1, 2, 3, 4, 5].map((fails) => ({
        kind: 'button' as const,
        label: { key: 'avalon.failCards', params: { n: fails } } satisfies MessageRef,
        variant: fails === 0 ? ('primary' as const) : ('neutral' as const),
        size: 'lg' as const,
        hidden: ({ state }: Ctx) =>
          fails > teamSize(state.sport.options.players, currentQuest(state.sport)),
        action: () => ({ type: 'quest.result', payload: { fails } }),
      })),
    },
    {
      id: 'assassin',
      title: { key: 'avalon.assassinPhase' },
      layout: 'grid',
      visible: ({ state }) => state.sport.phase === 'assassin',
      items: [
        {
          kind: 'button',
          label: { key: 'avalon.assassinHit' },
          variant: 'danger',
          size: 'xl',
          guard: 'confirm',
          action: () => ({ type: 'assassin.result', payload: { hit: true } }),
        },
        {
          kind: 'button',
          label: { key: 'avalon.assassinMiss' },
          variant: 'primary',
          size: 'xl',
          guard: 'confirm',
          action: () => ({ type: 'assassin.result', payload: { hit: false } }),
        },
      ],
    },
    {
      id: 'over',
      layout: 'stack',
      visible: ({ state }) => state.sport.phase === 'over',
      items: [{ kind: 'value', label: '', value: ({ state }) => phaseLabel(state.sport) }],
    },
    {
      id: 'leader',
      layout: 'row',
      // Solo tables track only the board; nobody needs the leader there.
      visible: ({ solo }) => !solo,
      items: [
        {
          kind: 'stepper',
          label: { key: 'avalon.leader' },
          value: ({ state }) => ({ key: 'avalon.seatN', params: { n: state.sport.leader } }),
          dec: ({ state: { sport: s } }) => ({
            type: 'leader.set',
            payload: { seat: s.leader === 1 ? s.options.players : s.leader - 1 },
          }),
          inc: ({ state: { sport: s } }) => ({
            type: 'leader.set',
            payload: { seat: nextSeat(s) },
          }),
        },
      ],
    },
    {
      id: 'table',
      layout: 'row',
      items: [
        {
          kind: 'value',
          label: { key: 'avalon.rejects' },
          value: ({ state }) => ({
            key: 'avalon.rejectsOf',
            params: { n: state.sport.rejects, max: MAX_REJECTS },
          }),
        },
        {
          kind: 'button',
          label: { key: 'avalon.newGame' },
          icon: 'IconRefresh',
          guard: 'longPress',
          variant: 'danger',
          size: 'lg',
          action: () => ({ type: 'board.reset', payload: {} }),
        },
      ],
    },
  ],
  settings: [
    {
      id: 'game',
      layout: 'stack',
      items: [
        {
          kind: 'toggle',
          label: { key: 'avalon.talkOn' },
          value: ({ state }) => talkOn(state.sport),
          action: ({ state }) => ({ type: 'talk.enable', payload: { on: !talkOn(state.sport) } }),
        },
        {
          kind: 'select',
          label: { key: 'avalon.players' },
          options: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => ({
            value: String(i + MIN_PLAYERS),
            label: { key: 'avalon.playersN', params: { n: i + MIN_PLAYERS } },
          })),
          value: ({ state }) => String(state.sport.options.players),
          action: (value) => ({ type: 'players.set', payload: { players: Number(value) } }),
        },
        {
          kind: 'select',
          label: { key: 'avalon.talkLength' },
          options: TALK_STEPS.map((ms) => ({
            value: String(ms),
            label:
              ms < MIN
                ? { key: 'avalon.seconds', params: { n: ms / 1000 } }
                : { key: 'avalon.minutes', params: { n: ms / MIN } },
          })),
          value: ({ state }) => String(state.sport.options.talkMs),
          action: (value) => ({ type: 'talk.length', payload: { ms: Number(value) } }),
        },
      ],
    },
  ],
  timerSounds: { talk: 'chime' },
  silentTimers: (state) => (talkOn(state.sport) ? [] : ['talk']),
  signals: ['chime', 'buzzer'],
  gestureHelp: [
    g('tap', 'questCycle'),
    g('tap', 'rejectsCycle'),
    g('tap', 'assassinCycle'),
    g('tap', 'clockTap'),
    g('vertical', 'clock'),
    g('left', 'clockReset'),
  ],
  tap: {
    talk: toggleTalk,
    // A quest goes round: not played → success → fail → not played.
    quest: ({ state, item }) => {
      const i = Number(item)
      if (!Number.isInteger(i) || i < 0 || i >= QUESTS) return null
      const q = state.sport.quests[i]
      const now = q ? (q.success ? 'success' : 'fail') : null
      const result = QUEST_CYCLE[(QUEST_CYCLE.indexOf(now) + 1) % QUEST_CYCLE.length]!
      return { type: 'quest.set', payload: { quest: i, result } }
    },
    // +1 up to five (evil wins), then back to none.
    rejects: ({ state }) => ({
      type: 'rejects.set',
      payload: { n: (state.sport.rejects + 1) % (MAX_REJECTS + 1) },
    }),
    // After three good quests: undecided → hit → missed → undecided.
    phase: ({ state }) => {
      if (!assassinUp(state.sport)) return null
      const now = state.sport.assassin ?? null
      const result = ASSASSIN_CYCLE[(ASSASSIN_CYCLE.indexOf(now) + 1) % ASSASSIN_CYCLE.length]!
      return { type: 'assassin.set', payload: { result } }
    },
  },
  swipeX: {
    talk: (_c, dir) => (dir < 0 ? { type: 'timer.reset', payload: { ids: ['talk'] } } : null),
  },
  swipe: {
    talk: ({ item }, dir) => ({
      type: 'timer.adjust',
      payload: { ids: ['talk'], deltaMs: dir * clockStep(item) },
    }),
  },
  shortcuts: [
    { keys: ['Space'], label: { key: 'avalon.shortcuts.talk' }, group: 'timer', run: toggleTalk },
    { keys: ['KeyA'], label: { key: 'avalon.shortcuts.approve' }, group: 'game', run: vote(true) },
    { keys: ['KeyR'], label: { key: 'avalon.shortcuts.reject' }, group: 'game', run: vote(false) },
    ...[0, 1, 2, 3, 4, 5].map((fails) => ({
      keys: [`Digit${fails}`],
      label: { key: 'avalon.shortcuts.fails' } satisfies MessageRef,
      group: 'game' as const,
      run: ({ state }: Ctx) =>
        state.sport.phase === 'quest' ? { type: 'quest.result', payload: { fails } } : null,
    })),
  ],
})

export { toggleTalk }
