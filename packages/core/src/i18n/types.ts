import type { Locale } from '../types/common.ts'
import type { AllMessages } from './messages.ts'

/** Same nested keys as T, any string values (used to type the non-source locale). */
export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> }

export type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>
}[keyof T & string]

/** Every translation key, e.g. "common.start" or "basketball.period". */
export type MessageKey = Leaves<AllMessages>

export type MessageParam = string | number | MessageRef
export interface MessageRef {
  key: MessageKey
  params?: Record<string, MessageParam>
}

/** Per-sport (or per-layout) dictionaries: both locales, same shape. */
export type LocalizedDict<T> = { 'zh-TW': T; en: Shape<T> }

export interface Translator {
  (key: MessageKey, params?: Record<string, MessageParam>): string
  ref(ref: MessageRef): string
  readonly locale: Locale
  /** Untyped lookup for layout-local keys merged at runtime. */
  raw(key: string, params?: Record<string, MessageParam>): string
}

export function defineMessages<T>(dict: LocalizedDict<T>): LocalizedDict<T> {
  return dict
}
