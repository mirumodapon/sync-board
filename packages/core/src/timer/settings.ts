import type { MessageRef } from '../i18n/types.ts'
import type { ControlItem } from '../types/controls.ts'
import { TENTHS_MODES, type TenthsMode } from './types.ts'

const LABEL: Record<TenthsMode, MessageRef> = {
  auto: { key: 'timer.tenthsAuto' },
  never: { key: 'timer.tenthsNever' },
  lastMinute: { key: 'timer.tenthsLastMinute' },
  always: { key: 'timer.tenthsAlways' },
}

/** Settings item: when `timerId` shows tenths of a second. */
export function tenthsSetting<S>(timerId: string, timer: MessageRef): ControlItem<S> {
  return {
    kind: 'select',
    label: { key: 'settings.tenthsFor', params: { timer } },
    options: TENTHS_MODES.map((m) => ({ value: m, label: LABEL[m] })),
    value: ({ state }) => state.timers[timerId]?.tenths ?? 'auto',
    action: (mode) => ({ type: 'timer.tenths', payload: { id: timerId, mode } }),
  }
}
