import { describe, expect, it } from 'vite-plus/test'
import { ERROR_CODES } from '../protocol/errors.ts'
import { dictionaries, type Dict } from './messages.ts'
import { createTranslator, detectLocale, placeholders } from './translate.ts'

function flatten(d: Dict, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(d)) {
    if (typeof v === 'string') out[prefix + k] = v
    else Object.assign(out, flatten(v, `${prefix}${k}.`))
  }
  return out
}

describe('i18n', () => {
  const zh = flatten(dictionaries['zh-TW'])
  const en = flatten(dictionaries.en)

  it('both locales have the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
  })

  it('placeholders match between locales', () => {
    for (const key of Object.keys(zh))
      expect(placeholders(en[key]!), key).toEqual(placeholders(zh[key]!))
  })

  it('every error code is translated', () => {
    for (const code of ERROR_CODES) expect(zh[`errors.${code}`], code).toBeTruthy()
  })

  it('interpolates params, including nested refs', () => {
    const t = createTranslator('en')
    expect(t('connection.latency', { ms: 12 })).toBe('Latency 12 ms')
    expect(t('room.otherController', { name: { key: 'common.home' } })).toBe(
      'Home also just made a change',
    )
    expect(createTranslator('zh-TW')('timer.name')).toBe('計時器')
  })

  it('detects locale from browser languages', () => {
    expect(detectLocale(['zh-HK'])).toBe('zh-TW')
    expect(detectLocale(['fr', 'en-GB'])).toBe('en')
    expect(detectLocale(['fr'])).toBe('zh-TW')
  })
})
