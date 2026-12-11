import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import {
  CHANGELOG,
  SHOWN_RELEASES,
  parseChangelog,
  shownReleases,
  toMarkdown,
} from './lib/changelog.ts'

describe('changelog', () => {
  it('reads back what it writes', () => {
    const releases = [
      {
        version: '1.2.0',
        date: '2026-12-12',
        features: [{ scope: 'about', text: 'version and changes' }, { text: 'no scope' }],
        fixes: [{ text: 'a fix with **bold** words' }],
      },
      { version: '1.1.0', date: '2026-12-11', features: [], fixes: [] },
    ]
    expect(parseChangelog(toMarkdown(releases))).toEqual(releases)
  })

  it('the committed CHANGELOG.md is newest first and the app gets at most ten releases', () => {
    const all = parseChangelog(readFileSync(CHANGELOG, 'utf8'))
    expect(all.length).toBeGreaterThan(0)
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    expect(all[0]!.version).toBe(pkg.version)
    const dates = all.map((r) => r.date)
    expect([...dates].sort().reverse()).toEqual(dates)
    expect(shownReleases().length).toBe(Math.min(all.length, SHOWN_RELEASES))
  })
})
