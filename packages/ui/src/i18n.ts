import { computed, effect, signal } from '@preact/signals'
import {
  createTranslator,
  detectLocale,
  isLocale,
  type Dict,
  type Locale,
  type Stamped,
  type Translator,
} from '@sync-board/core'

const KEY = 'sb:locale'

function readLocal(): Stamped<Locale> | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stamped<Locale> | null
    return v && isLocale(v.value) ? v : null
  } catch {
    return null
  }
}

/** The language picked on this device, with when it was picked. */
export const localLocale = signal<Stamped<Locale> | null>(readLocal())

export function setLocalLocale(value: Locale, now = Date.now()) {
  const v = { value, updatedAt: now }
  localStorage.setItem(KEY, JSON.stringify(v))
  localLocale.value = v
}

/** The language actually shown. Displays override it from the board settings. */
export const appliedLocale = signal<Locale>(
  localLocale.value?.value ?? detectLocale(navigator.languages),
)

/** Extra per-locale strings (a layout's own dictionary). */
export const extraMessages = signal<Partial<Record<Locale, Dict>> | undefined>(undefined)

export const translator = computed<Translator>(() =>
  createTranslator(appliedLocale.value, extraMessages.value),
)

/** Read inside a component: re-renders when the language changes. */
export function useT(): Translator {
  return translator.value
}

effect(() => {
  document.documentElement.lang = appliedLocale.value
})

/** Newer of a device preference and a board setting. */
export function newer<T>(
  local: Stamped<T> | null | undefined,
  board: Stamped<T> | null | undefined,
): T | undefined {
  if (!local) return board?.value
  if (!board) return local.value
  return local.updatedAt >= board.updatedAt ? local.value : board.value
}
