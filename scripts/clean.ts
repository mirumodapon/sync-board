import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { DIST_DIR, listApps } from './lib/apps.ts'

rmSync(DIST_DIR, { recursive: true, force: true })
for (const app of listApps()) {
  rmSync(join(app.dir, 'dist'), { recursive: true, force: true })
  if (app.kind === 'docs')
    rmSync(join(app.dir, '.vitepress/dist'), { recursive: true, force: true })
}
console.log('clean: removed dist outputs')
