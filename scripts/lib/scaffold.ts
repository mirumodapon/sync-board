import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

export const TEMPLATES = join(import.meta.dirname, '..', 'templates')

export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/__(\w+?)__/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}

/** Copies a template folder, dropping `.tpl` and filling `__var__` placeholders. */
export function copyTemplate(
  from: string,
  to: string,
  vars: Record<string, string | number>,
): string[] {
  const written: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const src = join(dir, name)
      if (statSync(src).isDirectory()) walk(src)
      else {
        const dest = join(to, relative(from, src)).replace(/\.tpl$/, '')
        mkdirSync(dirname(dest), { recursive: true })
        writeFileSync(dest, fill(readFileSync(src, 'utf8'), vars))
        written.push(dest)
      }
    }
  }
  walk(from)
  return written
}

/** Inserts `line` after the last line matching `after` (keeps registries sorted by hand). */
export function insertAfterLast(file: string, after: RegExp, line: string) {
  const lines = readFileSync(file, 'utf8').split('\n')
  if (lines.includes(line)) return
  let idx = -1
  lines.forEach((l, i) => {
    if (after.test(l)) idx = i
  })
  if (idx === -1) throw new Error(`no line matching ${after} in ${file}`)
  lines.splice(idx + 1, 0, line)
  writeFileSync(file, lines.join('\n'))
}

export const pascal = (id: string) =>
  id.replace(/(^|[-_])(\w)/g, (_m, _s, c: string) => c.toUpperCase())

export function fail(msg: string): never {
  console.error(`✖ ${msg}`)
  process.exit(1)
}

export const exists = existsSync
