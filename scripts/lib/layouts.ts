import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { listApps } from './apps.ts'

/** Collects every board app's src/layout.meta.ts into the /layouts.json payload. */
export async function layoutsJson(): Promise<unknown[]> {
  const out: unknown[] = []
  for (const app of listApps().filter((a) => a.kind === 'board')) {
    const file = join(app.dir, 'src/layout.meta.ts')
    if (!existsSync(file)) continue
    const mod = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as {
      default: unknown
    }
    out.push(mod.default)
  }
  return out
}
