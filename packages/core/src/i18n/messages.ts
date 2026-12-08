import { sportMessages } from '../sports/messages.ts'
import type { Locale } from '../types/common.ts'
import en from './en.ts'
import zhTW from './zh-TW.ts'

type SportDicts = typeof sportMessages
export type AllMessages = typeof zhTW & { [K in keyof SportDicts]: SportDicts[K]['zh-TW'] }

export type Dict = { [k: string]: string | Dict }

function build(locale: Locale): Dict {
  const base = (locale === 'en' ? en : zhTW) as unknown as Dict
  const out: Dict = { ...base }
  for (const [id, dict] of Object.entries(sportMessages)) out[id] = dict[locale] as unknown as Dict
  return out
}

export const dictionaries: Record<Locale, Dict> = { 'zh-TW': build('zh-TW'), en: build('en') }
