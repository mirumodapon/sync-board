import { DEFAULT_LOCALE, type Locale } from '../types/common.ts'
import { dictionaries, type Dict } from './messages.ts'
import type { MessageKey, MessageParam, MessageRef, Translator } from './types.ts'

function lookup(dict: Dict, key: string): string | undefined {
  let cur: string | Dict | undefined = dict
  for (const part of key.split('.')) {
    if (typeof cur !== 'object') return undefined
    cur = cur[part]
  }
  return typeof cur === 'string' ? cur : undefined
}

function isRef(v: MessageParam): v is MessageRef {
  return typeof v === 'object' && v !== null && 'key' in v
}

/**
 * @param extra additional per-locale dictionaries (e.g. a layout's own strings), merged on top.
 */
export function createTranslator(
  locale: Locale,
  extra?: Partial<Record<Locale, Dict>>,
): Translator {
  const primary = dictionaries[locale]
  const fallback = dictionaries[DEFAULT_LOCALE]
  const own = extra?.[locale]
  const ownFallback = extra?.[DEFAULT_LOCALE]

  const raw = (key: string, params?: Record<string, MessageParam>): string => {
    const template =
      (own && lookup(own, key)) ??
      lookup(primary, key) ??
      (ownFallback && lookup(ownFallback, key)) ??
      lookup(fallback, key) ??
      key
    if (!params) return template
    return template.replace(/\{(\w+)\}/g, (m, name: string) => {
      const v = params[name]
      if (v === undefined) return m
      return isRef(v) ? raw(v.key, v.params) : String(v)
    })
  }
  const t = ((key: MessageKey, params?: Record<string, MessageParam>) =>
    raw(key, params)) as Translator
  Object.assign(t, { ref: (r: MessageRef) => raw(r.key, r.params), raw, locale })
  return t
}

/** Pick a supported locale from navigator.languages-like input (zh* -> zh-TW, else en). */
export function detectLocale(languages: readonly string[] | undefined): Locale {
  if (!languages || languages.length === 0) return DEFAULT_LOCALE
  for (const l of languages) {
    const lower = l.toLowerCase()
    if (lower.startsWith('zh')) return 'zh-TW'
    if (lower.startsWith('en')) return 'en'
  }
  return DEFAULT_LOCALE
}

export function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort()
}
