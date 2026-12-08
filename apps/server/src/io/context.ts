import {
  getSport,
  type Actor,
  type Cause,
  type DispatchRes,
  type HistoryEntry,
  type Role,
} from '@sync-board/core'
import type { Logger } from '../logger.ts'
import { RateLimiter } from '../rooms/rate-limit.ts'
import type { Room } from '../rooms/room.ts'
import type { RoomEvents, RoomManager } from '../rooms/room-manager.ts'
import { CTL, DISPLAY, ROOM, isController } from './channels.ts'
import { Pairings } from './pairings.ts'
import type { BoardNamespace, BoardSocket } from './types.ts'
import { HandlerError } from './with-ack.ts'

/**
 * Everything the socket handlers share: the namespace, the rooms, rate limits and pairings,
 * plus room membership and broadcasting, so each handler file only holds its own rules.
 */
export class IoContext {
  readonly limits = {
    /** Rooms created per address per hour. */
    create: new RateLimiter(20, 3600_000),
    /** Wrong passwords / pair codes per address (and room) per 10 minutes. */
    auth: new RateLimiter(5, 10 * 60_000),
    /** Unknown room codes per address per minute. */
    join: new RateLimiter(30, 60_000),
  }
  readonly pairings = new Pairings()

  readonly board: BoardNamespace
  readonly rooms: RoomManager
  readonly logger: Logger

  constructor(board: BoardNamespace, rooms: RoomManager, logger: Logger) {
    this.board = board
    this.rooms = rooms
    this.logger = logger
    setInterval(() => this.sweep(), 60_000).unref()
    rooms.events = {
      onExpire: (room) =>
        this.syncState(room, { kind: 'system', type: 'timer.expire', seq: null, actor: null }),
      onRemove: (room, reason) => this.closeRoom(room, reason),
    }
  }

  sweep() {
    for (const l of Object.values(this.limits)) l.sweep()
    this.pairings.sweep()
  }

  // ---- broadcasting ---------------------------------------------------------------------------

  /** Sends the new state to everyone, the history to controllers, and schedules saving. */
  syncState(room: Room, cause: Cause | null) {
    const state = room.engine.state
    this.board.to(ROOM(room.code)).emit('state:sync', { version: state.version, state, cause })
    this.board.to(CTL(room.code)).emit('history:changed', room.historySummary())
    this.rooms.reschedule(room)
    this.rooms.markDirty(room)
  }

  syncPresence(room: Room) {
    this.board.to(ROOM(room.code)).emit('presence:updated', room.publicInfo())
  }

  /** Broadcasts a change made by `socket` and answers its dispatch. */
  changed(
    socket: BoardSocket,
    room: Room,
    entry: HistoryEntry | null,
    kind: Cause['kind'],
  ): DispatchRes {
    this.syncState(room, {
      kind,
      type: entry?.action.type ?? kind,
      seq: entry?.action.seq ?? null,
      actor: { clientId: socket.data.clientId ?? '', name: socket.data.clientName },
      payload: entry?.action.payload,
    })
    return { version: room.engine.state.version, changed: true }
  }

  // ---- who is asking ----------------------------------------------------------------------------

  roomOf(socket: BoardSocket): Room {
    const room = socket.data.roomCode ? this.rooms.get(socket.data.roomCode) : undefined
    if (!room) throw new HandlerError('NOT_IN_ROOM')
    return room
  }

  requireController(socket: BoardSocket): Room {
    const room = this.roomOf(socket)
    if (!isController(socket.data.role)) throw new HandlerError('FORBIDDEN')
    return room
  }

  requireOwner(socket: BoardSocket): Room {
    const room = this.roomOf(socket)
    if (socket.data.role !== 'owner') throw new HandlerError('FORBIDDEN')
    return room
  }

  actorOf(socket: BoardSocket): Actor {
    return {
      kind: 'client',
      clientId: socket.data.clientId ?? 'unknown',
      name: socket.data.clientName,
      role: socket.data.role ?? 'viewer',
    }
  }

  // ---- membership -------------------------------------------------------------------------------

  enter(socket: BoardSocket, room: Room, role: Role, displayId: string | null, layoutId?: string) {
    if (socket.data.roomCode) this.leave(socket)
    socket.data.roomCode = room.code
    socket.data.role = role
    socket.data.displayId = displayId
    socket.join(ROOM(room.code))
    if (isController(role)) socket.join(CTL(room.code))
    if (displayId) {
      socket.join(DISPLAY(displayId))
      const prev = room.displays.get(displayId)
      room.displays.set(displayId, {
        displayId,
        name: prev?.name ?? `#${room.displays.size + 1}`,
        layoutId:
          layoutId ?? prev?.layoutId ?? getSport(room.engine.state.sportId)?.defaultLayout ?? '',
        online: true,
        lastSeenAt: Date.now(),
      })
      this.rooms.markDirty(room)
    }
    room.members.set(socket.id, {
      socketId: socket.id,
      clientId: socket.data.clientId ?? 'unknown',
      name: socket.data.clientName,
      role,
      displayId,
    })
    this.rooms.touch(room)
    this.syncPresence(room)
  }

  leave(socket: BoardSocket) {
    const code = socket.data.roomCode
    if (!code) return
    const room = this.rooms.get(code)
    socket.leave(ROOM(code))
    socket.leave(CTL(code))
    if (socket.data.displayId) socket.leave(DISPLAY(socket.data.displayId))
    socket.data.roomCode = null
    socket.data.role = null
    if (!room) return
    room.members.delete(socket.id)
    if (socket.data.displayId) {
      const d = room.displays.get(socket.data.displayId)
      const stillThere = [...room.members.values()].some(
        (m) => m.displayId === socket.data.displayId,
      )
      if (d && !stillThere)
        room.displays.set(d.displayId, { ...d, online: false, lastSeenAt: Date.now() })
    }
    this.rooms.touch(room)
    this.syncPresence(room)
  }

  /** Takes control away from every other controller (after a password change). */
  demoteControllers(room: Room, except: string) {
    for (const m of room.members.values()) {
      if (m.socketId === except || !isController(m.role)) continue
      const s = this.board.sockets.get(m.socketId)
      m.role = 'viewer'
      if (s) {
        s.data.role = 'viewer'
        s.leave(CTL(room.code))
        s.emit('room:roleChanged', { role: 'viewer' })
      }
    }
  }

  /** What `room:create` / `room:join` answer: the role, state and, for controllers, history. */
  joinResult(socket: BoardSocket, room: Room) {
    const role = socket.data.role!
    return {
      role,
      state: room.engine.state,
      room: room.publicInfo(),
      ...(isController(role) ? { history: room.historySummary() } : {}),
    }
  }

  private closeRoom(room: Room, reason: Parameters<RoomEvents['onRemove']>[1]) {
    this.board.to(ROOM(room.code)).emit('room:closed', { reason })
    this.board.in(ROOM(room.code)).socketsLeave([ROOM(room.code), CTL(room.code)])
    for (const m of room.members.values()) {
      const s = this.board.sockets.get(m.socketId)
      if (s) {
        s.data.roomCode = null
        s.data.role = null
      }
    }
  }
}
