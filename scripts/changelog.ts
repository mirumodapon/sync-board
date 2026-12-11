// pnpm changelog: rewrites CHANGELOG.md from the git tags. Run it when releasing, after bumping
// package.json and before tagging: commits since the last tag are listed under the new version.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/apps.ts'
import { CHANGELOG, releasesFromGit, toMarkdown } from './lib/changelog.ts'

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string }
const releases = releasesFromGit(pkg.version)
writeFileSync(CHANGELOG, toMarkdown(releases))
console.log(`changelog: ${releases.length} releases, newest ${releases[0]?.version ?? '—'}`)
