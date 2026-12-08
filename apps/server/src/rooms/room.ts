import {
  BoardEngine,
  type DisplayInfo,
  type EngineSnapshot,
  type EpochMs,
  type Role,
  type RoomPublicInfo,
} from '@sync-board/core'
import type { PasswordHash } from './codes.ts'

export interface Member {
  socketId: string
  clientId: string
  name: string | null
  role: Role
  displayId: string | null
}

/** What is written to DATA_DIR/rooms/<code>.json */
export interface PersistedRoom {
  v: 1
  code: string
  createdAt: EpochMs
  lastActiveAt: EpochMs
  ownerClientId: string
  tokenHashes: string[]
  password: PasswordHash
  displays: DisplayInfo[]
  engine: EngineSnapshot
}

export class Room {
  readonly members = new Map<string, Member>()
  readonly displays = new Map<string, DisplayInfo>()
  expiryTimer: NodeJS.Timeout | null = null

  readonly code: string
  readonly createdAt: EpochMs
  lastActiveAt: EpochMs
  readonly ownerClientId: string
  tokenHashes: string[]
  password: PasswordHash
  readonly engine: BoardEngine

  constructor(
    code: string,
    createdAt: EpochMs,
    lastActiveAt: EpochMs,
    ownerClientId: string,
    tokenHashes: string[],
    password: PasswordHash,
    engine: BoardEngine,
  ) {
    this.code = code
    this.createdAt = createdAt
    this.lastActiveAt = lastActiveAt
    this.ownerClientId = ownerClientId
    this.tokenHashes = tokenHashes
    this.password = password
    this.engine = engine
  }

  static restore(p: PersistedRoom): Room {
    const room = new Room(
      p.code,
      p.createdAt,
      p.lastActiveAt,
      p.ownerClientId,
      p.tokenHashes,
      p.password,
      new BoardEngine(p.engine),
    )
    for (const d of p.displays) room.displays.set(d.displayId, { ...d, online: false })
    return room
  }

  persist(): PersistedRoom {
    return {
      v: 1,
      code: this.code,
      createdAt: this.createdAt,
      lastActiveAt: this.lastActiveAt,
      ownerClientId: this.ownerClientId,
      tokenHashes: this.tokenHashes,
      password: this.password,
      displays: [...this.displays.values()],
      engine: this.engine.snapshot(),
    }
  }

  /** Each authenticated controller device gets its own token; at most 50 are kept. */
  addToken(hash: string) {
    this.tokenHashes.push(hash)
    if (this.tokenHashes.length > 50) this.tokenHashes.shift()
  }

  publicInfo(): RoomPublicInfo {
    const seen = new Set<string>()
    const members: RoomPublicInfo['members'] = []
    for (const m of this.members.values()) {
      if (m.role === 'display' || seen.has(m.clientId)) continue
      seen.add(m.clientId)
      members.push({ clientId: m.clientId, role: m.role, name: m.name })
    }
    return {
      code: this.code,
      sportId: this.engine.state.sportId,
      displays: [...this.displays.values()],
      members,
    }
  }

  historySummary(limit = 30) {
    return {
      canUndo: this.engine.canUndo,
      canRedo: this.engine.canRedo,
      entries: this.engine.history(limit),
    }
  }
}
