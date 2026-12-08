import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Logger } from '../logger.ts'
import type { PersistedRoom } from './room.ts'

/** One JSON file per room; writes go through a temp file + rename so a crash never truncates. */
export class RoomStore {
  readonly dir: string
  readonly logger: Logger
  constructor(dataDir: string, logger: Logger) {
    this.logger = logger
    this.dir = join(dataDir, 'rooms')
    mkdirSync(this.dir, { recursive: true })
  }

  loadAll(): PersistedRoom[] {
    const out: PersistedRoom[] = []
    for (const f of readdirSync(this.dir)) {
      if (!/^[0-9A-Z]{6}\.json$/.test(f)) continue
      try {
        const room = JSON.parse(readFileSync(join(this.dir, f), 'utf8')) as PersistedRoom
        if (room.v === 1) out.push(room)
      } catch (err) {
        this.logger.warn({ err, file: f }, 'skipping unreadable room file')
      }
    }
    return out
  }

  save(room: PersistedRoom) {
    const file = join(this.dir, `${room.code}.json`)
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(room))
    renameSync(tmp, file)
  }

  remove(code: string) {
    rmSync(join(this.dir, `${code}.json`), { force: true })
  }
}
