import { BoardEngine, type CreateBoardParams, type EpochMs } from '@sync-board/core'
import type { Config } from '../config.ts'
import type { Logger } from '../logger.ts'
import { hashPassword, hashToken, newRoomCode } from './codes.ts'
import { RoomStore } from './persistence.ts'
import { Room } from './room.ts'

export interface RoomEvents {
  /** A room is being removed (expired / closed); notify its sockets. */
  onRemove(room: Room, reason: 'closed' | 'expired'): void
  /** Timers reached zero; the room state changed. */
  onExpire(room: Room): void
}

export class RoomManager {
  readonly rooms = new Map<string, Room>()
  #store: RoomStore | null
  #saveTimers = new Map<string, NodeJS.Timeout>()
  #sweeper: NodeJS.Timeout | null = null
  events: RoomEvents = { onRemove: () => {}, onExpire: () => {} }

  readonly config: Config
  readonly logger: Logger

  constructor(config: Config, logger: Logger) {
    this.config = config
    this.logger = logger
    this.#store = config.persistRooms ? new RoomStore(config.dataDir, logger) : null
  }

  /** Load persisted rooms and start the expiry sweeper. */
  start() {
    if (this.#store) {
      const now = Date.now()
      for (const p of this.#store.loadAll()) {
        if (this.#expired(p.createdAt, p.lastActiveAt, now)) {
          this.#store.remove(p.code)
          continue
        }
        const room = Room.restore(p)
        this.rooms.set(room.code, room)
        this.reschedule(room)
      }
      this.logger.info({ rooms: this.rooms.size, dir: this.#store.dir }, 'rooms restored')
    }
    this.#sweeper = setInterval(() => this.sweep(), 60_000)
    this.#sweeper.unref()
  }

  get size() {
    return this.rooms.size
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase())
  }

  create(
    params: Omit<CreateBoardParams, 'boardId'>,
    ownerClientId: string,
    password: string,
    token: string,
  ): Room {
    if (this.rooms.size >= this.config.maxRooms) throw new Error('ROOM_LIMIT')
    let code = newRoomCode()
    while (this.rooms.has(code)) code = newRoomCode()
    const engine = BoardEngine.create({ ...params, boardId: code })
    const now = params.at
    const room = new Room(
      code,
      now,
      now,
      ownerClientId,
      [hashToken(token)],
      hashPassword(password),
      engine,
    )
    this.rooms.set(code, room)
    this.markDirty(room)
    this.logger.info({ room: code, sport: params.sportId }, 'room created')
    return room
  }

  remove(room: Room, reason: 'closed' | 'expired') {
    this.events.onRemove(room, reason)
    if (room.expiryTimer) clearTimeout(room.expiryTimer)
    this.rooms.delete(room.code)
    clearTimeout(this.#saveTimers.get(room.code))
    this.#saveTimers.delete(room.code)
    this.#store?.remove(room.code)
    this.logger.info({ room: room.code, reason }, 'room removed')
  }

  touch(room: Room, now: EpochMs = Date.now()) {
    room.lastActiveAt = now
  }

  /** Persist soon (debounced 1 s). */
  markDirty(room: Room) {
    if (!this.#store || this.#saveTimers.has(room.code)) return
    const t = setTimeout(() => {
      this.#saveTimers.delete(room.code)
      this.#save(room)
    }, 1000)
    t.unref()
    this.#saveTimers.set(room.code, t)
  }

  /** Arm a timeout for the next timer expiry of a room. */
  reschedule(room: Room) {
    if (room.expiryTimer) clearTimeout(room.expiryTimer)
    room.expiryTimer = null
    const next = room.engine.nextExpiry()
    if (!next) return
    room.expiryTimer = setTimeout(
      () => {
        room.expiryTimer = null
        const done = room.engine.expireDue(Date.now())
        if (done.length > 0) {
          this.markDirty(room)
          this.events.onExpire(room)
        }
        this.reschedule(room)
      },
      Math.max(0, next.at - Date.now()) + 2,
    )
  }

  sweep(now = Date.now()) {
    for (const room of [...this.rooms.values()]) {
      const idle = room.members.size === 0
      if (now - room.createdAt > this.config.roomMaxTtlMs) this.remove(room, 'expired')
      else if (idle && now - room.lastActiveAt > this.config.roomIdleTtlMs)
        this.remove(room, 'expired')
    }
  }

  /** Write every room now (shutdown). */
  flush() {
    for (const [code, t] of this.#saveTimers) {
      clearTimeout(t)
      this.#saveTimers.delete(code)
    }
    for (const room of this.rooms.values()) this.#save(room)
  }

  stop() {
    if (this.#sweeper) clearInterval(this.#sweeper)
    for (const room of this.rooms.values()) if (room.expiryTimer) clearTimeout(room.expiryTimer)
    this.flush()
  }

  #save(room: Room) {
    if (!this.#store || !this.rooms.has(room.code)) return
    try {
      this.#store.save(room.persist())
    } catch (err) {
      this.logger.error({ err, room: room.code }, 'failed to persist room')
    }
  }

  #expired(createdAt: EpochMs, lastActiveAt: EpochMs, now: EpochMs) {
    return (
      now - createdAt > this.config.roomMaxTtlMs || now - lastActiveAt > this.config.roomIdleTtlMs
    )
  }
}
