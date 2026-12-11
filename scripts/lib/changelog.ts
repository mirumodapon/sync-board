// CHANGELOG.md: written from git (version tags + Conventional Commit subjects) by `pnpm changelog`
// at release time and committed, so builds without .git (Docker) still have it. The build turns
// the newest releases into changelog.json for the app's About dialog.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './apps.ts'

export const CHANGELOG = join(ROOT, 'CHANGELOG.md')
/** Releases shown in the app. */
export const SHOWN_RELEASES = 10

export interface ChangeEntry {
  scope?: string
  text: string
}
export interface Release {
  version: string
  date: string
  features: ChangeEntry[]
  fixes: ChangeEntry[]
}

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })

/** feat / fix / perf commits; chores, docs, tests, CI and refactors are not user-facing. */
const SUBJECT = /^(feat|fix|perf)(?:\(([^)]+)\))?!?: (.+)$/

function entries(range: string): Pick<Release, 'features' | 'fixes'> {
  const features: ChangeEntry[] = []
  const fixes: ChangeEntry[] = []
  for (const subject of git('log', '--no-merges', '--reverse', '--format=%s', range).split('\n')) {
    const m = SUBJECT.exec(subject.trim())
    if (!m) continue
    const entry: ChangeEntry = { text: m[3]!, ...(m[2] ? { scope: m[2] } : {}) }
    ;(m[1] === 'feat' ? features : fixes).push(entry)
  }
  return { features, fixes }
}

/**
 * Every tagged release, newest first. Commits after the last tag are listed as `next` (the
 * version being released, from package.json) when that version has no tag yet.
 */
export function releasesFromGit(next?: string): Release[] {
  const tags = git('tag', '--sort=creatordate', '--list', 'v*').split('\n').filter(Boolean)
  const out: Release[] = []
  tags.forEach((tag, i) => {
    const range = i === 0 ? tag : `${tags[i - 1]}..${tag}`
    const date = git('log', '-1', '--format=%ad', '--date=short', tag).trim()
    out.push({ version: tag.slice(1), date, ...entries(range) })
  })
  if (next && !tags.includes(`v${next}`)) {
    const range = tags.length ? `${tags.at(-1)}..HEAD` : 'HEAD'
    const today = new Date().toISOString().slice(0, 10)
    out.push({ version: next, date: today, ...entries(range) })
  }
  return out.reverse()
}

const line = (e: ChangeEntry) => `- ${e.scope ? `**${e.scope}**: ` : ''}${e.text}`

export function toMarkdown(releases: Release[]): string {
  const parts = ['# Changelog', '', 'Generated from the git history by `pnpm changelog`.', '']
  for (const r of releases) {
    parts.push(`## ${r.version} — ${r.date}`, '')
    if (r.features.length) parts.push('### Features', '', ...r.features.map(line), '')
    if (r.fixes.length) parts.push('### Fixes', '', ...r.fixes.map(line), '')
    if (!r.features.length && !r.fixes.length) parts.push('_Maintenance only._', '')
  }
  return parts.join('\n')
}

/** Reads CHANGELOG.md back (newest first). */
export function parseChangelog(md: string): Release[] {
  const releases: Release[] = []
  let cur: Release | undefined
  let list: ChangeEntry[] | undefined
  for (const raw of md.split('\n')) {
    const l = raw.trim()
    const head = /^## (\S+) — (\d{4}-\d{2}-\d{2})$/.exec(l)
    if (head) {
      cur = { version: head[1]!, date: head[2]!, features: [], fixes: [] }
      releases.push(cur)
      list = undefined
    } else if (cur && l === '### Features') list = cur.features
    else if (cur && l === '### Fixes') list = cur.fixes
    else if (list && l.startsWith('- ')) {
      const m = /^- (?:\*\*([^*]+)\*\*: )?(.+)$/.exec(l)!
      list.push({ text: m[2]!, ...(m[1] ? { scope: m[1] } : {}) })
    }
  }
  return releases
}

/** The newest releases for changelog.json; none when CHANGELOG.md is missing. */
export function shownReleases(): Release[] {
  try {
    return parseChangelog(readFileSync(CHANGELOG, 'utf8')).slice(0, SHOWN_RELEASES)
  } catch {
    return []
  }
}
