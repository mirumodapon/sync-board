import { tenthsSetting } from '../../timer/settings.ts'
import * as v from 'valibot'
import { defineSport, gestureHelp as g } from '../../engine/sport.ts'
import { clockStep } from '../../timer/format.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import { createTimer } from '../../timer/types.ts'
import type { ControlContext } from '../../types/controls.ts'

export interface TimerOptions {
  direction: 'up' | 'down'
  /** Countdown start value; ignored for count-up. */
  durationMs: number
}

/** How the board shows the timer (Settings → Board options). */
export interface TimerDisplay {
  /** In the last minute show only seconds ("45" instead of "0:45"). */
  hideMinutes: boolean
  /** Countdown background goes from green to red as time runs out. */
  gradient: boolean
  /** Flash the background at or below this many ms left; 0 = off. */
  flashBelowMs: number
}

export interface TimerSportState {
  options: TimerOptions
  title: string
  display?: Partial<TimerDisplay>
}

export const FLASH_STEPS = [0, 5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000] as const
export const timerDisplay = (s: TimerSportState): TimerDisplay => ({
  hideMinutes: false,
  gradient: false,
  flashBelowMs: 0,
  ...s.display,
})

const MIN = 60_000

const toggle = ({ state, now }: ControlContext<TimerSportState>) => {
  const t = state.timers.main!
  if (isRunning(t)) return { type: 'timer.pause', payload: { ids: ['main'] } }
  // A finished countdown restarts from the top.
  if (t.direction === 'down' && displayMsAt(t, now) === 0)
    return [
      { type: 'timer.reset', payload: { ids: ['main'] } },
      { type: 'timer.start', payload: { ids: ['main'] } },
    ]
  return { type: 'timer.start', payload: { ids: ['main'] } }
}
const adjust = (deltaMs: number) => () => ({
  type: 'timer.adjust',
  payload: { ids: ['main'], deltaMs },
})

export const timer = defineSport<TimerSportState, TimerOptions>({
  id: 'timer',
  version: 1,
  teams: false,
  icon: 'IconClock',
  category: 'general',
  defaultLayout: 'timer-classic',
  optionsSchema: v.object({
    direction: v.picklist(['up', 'down']),
    durationMs: v.pipe(v.number(), v.integer(), v.minValue(1000), v.maxValue(24 * 3600_000)),
  }),
  defaultOptions: { direction: 'down', durationMs: 5 * MIN },
  presets: [
    { id: 'countdown', label: { key: 'timer.countDown' }, options: { direction: 'down' } },
    { id: 'stopwatch', label: { key: 'timer.countUp' }, options: { direction: 'up' } },
  ],
  createInitialState: (options) => ({
    sport: { options, title: '' },
    timers: {
      main: createTimer(
        options.direction,
        options.direction === 'down' ? options.durationMs : null,
      ),
    },
  }),
  actions: {
    'mode.set': {
      schema: v.object({
        direction: v.picklist(['up', 'down']),
        durationMs: v.pipe(v.number(), v.integer(), v.minValue(1000), v.maxValue(24 * 3600_000)),
      }),
      describe: (p) => ({ key: p.direction === 'up' ? 'timer.countUp' : 'timer.countDown' }),
    },
    'display.set': {
      schema: v.object({
        hideMinutes: v.optional(v.boolean()),
        gradient: v.optional(v.boolean()),
        flashBelowMs: v.optional(v.picklist([...FLASH_STEPS])),
      }),
      describe: () => ({ key: 'timer.history.display' }),
    },
    'title.set': {
      schema: v.object({ title: v.pipe(v.string(), v.maxLength(60)) }),
      describe: (p) => ({ key: 'timer.history.title', params: { title: p.title } }),
    },
  },
  reduce(state, action) {
    const p = action.payload as any
    switch (action.type) {
      case 'mode.set': {
        const options: TimerOptions = { direction: p.direction, durationMs: p.durationMs }
        return {
          ...state,
          sport: { ...state.sport, options },
          timers: {
            ...state.timers,
            main: createTimer(
              options.direction,
              options.direction === 'down' ? options.durationMs : null,
            ),
          },
        }
      }
      case 'display.set': {
        const display = { ...state.sport.display, ...(p as Partial<TimerDisplay>) }
        return JSON.stringify(timerDisplay({ ...state.sport, display })) ===
          JSON.stringify(timerDisplay(state.sport))
          ? state
          : { ...state, sport: { ...state.sport, display } }
      }
      case 'title.set':
        return p.title === state.sport.title
          ? state
          : { ...state, sport: { ...state.sport, title: p.title } }
      default:
        return state
    }
  },
  controls: [
    {
      id: 'clock',
      layout: 'stack',
      items: [
        {
          kind: 'timer',
          timerIds: ['main'],
          presets: [1, 3, 5, 10, 15, 30].map((m) => m * MIN),
          adjust: [-60_000, -10_000, 10_000, 60_000],
          allowSet: true,
          allowReset: true,
        },
      ],
    },
    {
      id: 'mode',
      layout: 'row',
      items: [
        {
          kind: 'select',
          label: { key: 'timer.direction' },
          options: [
            { value: 'down', label: { key: 'timer.countDown' } },
            { value: 'up', label: { key: 'timer.countUp' } },
          ],
          value: ({ state }) => state.sport.options.direction,
          action: (value, { state }) =>
            value === state.sport.options.direction
              ? null
              : { type: 'mode.set', payload: { ...state.sport.options, direction: value } },
        },
      ],
    },
  ],
  settings: [
    {
      id: 'display',
      layout: 'stack',
      items: [
        tenthsSetting('main', { key: 'timer.name' }),
        {
          kind: 'toggle',
          label: { key: 'timer.hideMinutes' },
          value: ({ state }) => timerDisplay(state.sport).hideMinutes,
          action: ({ state }) => ({
            type: 'display.set',
            payload: { hideMinutes: !timerDisplay(state.sport).hideMinutes },
          }),
        },
        {
          kind: 'toggle',
          label: { key: 'timer.gradient' },
          value: ({ state }) => timerDisplay(state.sport).gradient,
          action: ({ state }) => ({
            type: 'display.set',
            payload: { gradient: !timerDisplay(state.sport).gradient },
          }),
        },
        {
          kind: 'select',
          label: { key: 'timer.flash' },
          options: FLASH_STEPS.map((ms) => ({
            value: String(ms),
            label:
              ms === 0
                ? { key: 'timer.flashOff' }
                : ms < 60_000
                  ? { key: 'timer.flashSeconds', params: { n: ms / 1000 } }
                  : { key: 'timer.flashMinutes', params: { n: ms / 60_000 } },
          })),
          value: ({ state }) => String(timerDisplay(state.sport).flashBelowMs),
          action: (value) => ({ type: 'display.set', payload: { flashBelowMs: Number(value) } }),
        },
      ],
    },
  ],
  gestureHelp: [g('tap', 'clockTap'), g('vertical', 'clock'), g('left', 'clockReset')],
  tap: { main: toggle },
  // Swipe the clock left to reset it (full time for a countdown, 0 for a stopwatch).
  swipeX: {
    main: (_c, dir) => (dir < 0 ? { type: 'timer.reset', payload: { ids: ['main'] } } : null),
  },
  swipe: {
    // The minutes move a whole minute, the seconds (or a seconds-only display) one second.
    main: ({ item }, dir) => ({
      type: 'timer.adjust',
      payload: { ids: ['main'], deltaMs: dir * clockStep(item) },
    }),
  },
  shortcuts: [
    { keys: ['Space'], label: { key: 'timer.shortcuts.toggle' }, group: 'timer', run: toggle },
    {
      keys: ['KeyR'],
      label: { key: 'timer.shortcuts.reset' },
      group: 'timer',
      hold: true,
      run: () => ({ type: 'timer.reset', payload: { ids: ['main'] } }),
    },
    {
      keys: ['ArrowUp'],
      label: { key: 'timer.shortcuts.plus10' },
      group: 'timer',
      run: adjust(10_000),
    },
    {
      keys: ['ArrowDown'],
      label: { key: 'timer.shortcuts.minus10' },
      group: 'timer',
      run: adjust(-10_000),
    },
    {
      keys: ['Shift+ArrowUp'],
      label: { key: 'timer.shortcuts.plus60' },
      group: 'timer',
      run: adjust(60_000),
    },
    {
      keys: ['Shift+ArrowDown'],
      label: { key: 'timer.shortcuts.minus60' },
      group: 'timer',
      run: adjust(-60_000),
    },
  ],
})

export { toggle as toggleTimer }
