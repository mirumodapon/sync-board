import { tenthsSetting } from '../../timer/settings.ts'
import * as v from 'valibot'
import { defineSport } from '../../engine/sport.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import { createTimer } from '../../timer/types.ts'
import type { ControlContext } from '../../types/controls.ts'

export interface TimerOptions {
  direction: 'up' | 'down'
  /** Countdown start value; ignored for count-up. */
  durationMs: number
}

export interface TimerSportState {
  options: TimerOptions
  title: string
}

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
    { id: 'display', layout: 'stack', items: [tenthsSetting('main', { key: 'timer.name' })] },
  ],
  tap: { main: toggle },
  swipe: {
    main: (_c, dir) => ({
      type: 'timer.adjust',
      payload: { ids: ['main'], deltaMs: dir * 10_000 },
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
