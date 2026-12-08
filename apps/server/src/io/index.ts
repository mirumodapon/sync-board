import type { Server as HttpServer } from 'node:http'
import { Server, type Socket } from 'socket.io'
import {
  PROTOCOL_VERSION,
  getSport,
  ok,
  requestSchemas as S,
  type Actor,
  type Cause,
  type ClientToServerEvents,
  type DispatchRes,
  type HistoryEntry,
  type Role,
  type ServerToClientEvents,
} from '@sync-board/core'
import type { Logger } from '../logger.ts'
import {
  newPairCode,
  newPassword,
  newToken,
  hashPassword,
  hashToken,
  passwordMatches,
  tokenMatches,
} from '../rooms/codes.ts'
import { RateLimiter } from '../rooms/rate-limit.ts'
import type { Room } from '../rooms/room.ts'
import type { RoomManager } from '../rooms/room-manager.ts'
import { HandlerError, withAck } from './with-ack.ts'

interface SocketData {
  clientId: string | null
  clientName: string | null
  roomCode: string | null
  role: Role | null
  displayId: string | null
  recentActions: string[]
  actionHits: number[]
}
type BoardSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>

const ROOM = (code: string) => `room:${code}`
const CTL = (code: string) => `room:${code}:ctl`
const DISPLAY = (id: string) => `display:${id}`
const isController = (r: Role | null) => r === 'owner' || r === 'controller'

interface Pairing {
  socketId: string
  displayId: string
  expiresAt: number
}

export function createIo(http: HttpServer, rooms: RoomManager, logger: Logger) {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(http, {
    path: '/socket.io/',
    serveClient: false,
    maxHttpBufferSize: 16 * 1024,
    pingInterval: 10_000,
    pingTimeout: 8_000,
  })
  const board = io.of('/board')

  const createLimit = new RateLimiter(20, 3600_000)
  const authFailures = new RateLimiter(5, 10 * 60_000)
  const joinFailures = new RateLimiter(30, 60_000)
  const pairings = new Map<string, Pairing>()
  setInterval(() => {
    createLimit.sweep()
    authFailures.sweep()
    joinFailures.sweep()
    const now = Date.now()
    for (const [code, p] of pairings) if (p.expiresAt < now) pairings.delete(code)
  }, 60_000).unref()

  // ---- broadcasting -------------------------------------------------------------------------

  function syncState(room: Room, cause: Cause | null) {
    const state = room.engine.state
    board.to(ROOM(room.code)).emit('state:sync', { version: state.version, state, cause })
    board.to(CTL(room.code)).emit('history:changed', room.historySummary())
    rooms.reschedule(room)
    rooms.markDirty(room)
  }

  function syncPresence(room: Room) {
    board.to(ROOM(room.code)).emit('presence:updated', room.publicInfo())
  }

  rooms.events = {
    onExpire: (room) =>
      syncState(room, { kind: 'system', type: 'timer.expire', seq: null, actor: null }),
    onRemove: (room, reason) => {
      board.to(ROOM(room.code)).emit('room:closed', { reason })
      board.in(ROOM(room.code)).socketsLeave([ROOM(room.code), CTL(room.code)])
      for (const m of room.members.values()) {
        const s = board.sockets.get(m.socketId)
        if (s) {
          s.data.roomCode = null
          s.data.role = null
        }
      }
    },
  }

  // ---- helpers ----------------------------------------------------------------------------------

  function roomOf(socket: BoardSocket): Room {
    const room = socket.data.roomCode ? rooms.get(socket.data.roomCode) : undefined
    if (!room) throw new HandlerError('NOT_IN_ROOM')
    return room
  }

  function requireController(socket: BoardSocket): Room {
    const room = roomOf(socket)
    if (!isController(socket.data.role)) throw new HandlerError('FORBIDDEN')
    return room
  }

  function actorOf(socket: BoardSocket): Actor {
    return {
      kind: 'client',
      clientId: socket.data.clientId ?? 'unknown',
      name: socket.data.clientName,
      role: socket.data.role ?? 'viewer',
    }
  }

  function leave(socket: BoardSocket) {
    const code = socket.data.roomCode
    if (!code) return
    const room = rooms.get(code)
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
    rooms.touch(room)
    syncPresence(room)
  }

  function enter(
    socket: BoardSocket,
    room: Room,
    role: Role,
    displayId: string | null,
    layoutId?: string,
  ) {
    if (socket.data.roomCode) leave(socket)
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
      rooms.markDirty(room)
    }
    room.members.set(socket.id, {
      socketId: socket.id,
      clientId: socket.data.clientId ?? 'unknown',
      name: socket.data.clientName,
      role,
      displayId,
    })
    rooms.touch(room)
    syncPresence(room)
  }

  function joinResult(socket: BoardSocket, room: Room) {
    const role = socket.data.role!
    return {
      role,
      state: room.engine.state,
      room: room.publicInfo(),
      ...(isController(role) ? { history: room.historySummary() } : {}),
    }
  }

  function changed(
    socket: BoardSocket,
    room: Room,
    entry: HistoryEntry | null,
    kind: Cause['kind'],
  ): DispatchRes {
    const cause: Cause = {
      kind,
      type: entry?.action.type ?? kind,
      seq: entry?.action.seq ?? null,
      actor: { clientId: socket.data.clientId ?? '', name: socket.data.clientName },
      payload: entry?.action.payload,
    }
    syncState(room, cause)
    return { version: room.engine.state.version, changed: true }
  }

  // ---- connection ------------------------------------------------------------------------------

  board.use((socket, next) => {
    const protocol = (socket.handshake.auth as { protocol?: unknown }).protocol
    if (protocol !== PROTOCOL_VERSION) {
      const err = new Error('PROTOCOL_MISMATCH') as Error & { data?: unknown }
      err.data = { code: 'PROTOCOL_MISMATCH', server: PROTOCOL_VERSION }
      return next(err)
    }
    next()
  })

  board.on('connection', (socket: BoardSocket) => {
    socket.data = {
      clientId: null,
      clientName: null,
      roomCode: null,
      role: null,
      displayId: null,
      recentActions: [],
      actionHits: [],
    }
    const ip = socket.handshake.address
    const on = <K extends keyof ClientToServerEvents>(event: K, fn: (...args: any[]) => unknown) =>
      socket.on(event, fn as any)

    on(
      'time:ping',
      withAck(logger, 'time:ping', S.ping, (p) => ok({ t0: p.t0, serverTime: Date.now() })),
    )

    on(
      'room:create',
      withAck(logger, 'room:create', S.create, (p) => {
        if (!getSport(p.sportId)) throw new HandlerError('INVALID_ACTION', 'unknown sport')
        if (!createLimit.hit(ip)) throw new HandlerError('RATE_LIMITED')
        const password = p.password || newPassword()
        const token = newToken()
        let room: Room
        try {
          room = rooms.create(
            {
              sportId: p.sportId,
              options: p.options,
              teams: p.teams as never,
              locale: p.locale,
              theme: p.theme,
              at: Date.now(),
            },
            p.clientId,
            password,
            token,
          )
        } catch (err) {
          if (err instanceof Error && err.message === 'ROOM_LIMIT')
            throw new HandlerError('ROOM_LIMIT')
          throw new HandlerError('INVALID_ACTION', (err as Error).message)
        }
        socket.data.clientId = p.clientId
        socket.data.clientName = p.clientName ?? null
        enter(socket, room, 'owner', null)
        return ok({
          roomCode: room.code,
          password,
          controllerToken: token,
          ...joinResult(socket, room),
        })
      }),
    )

    on(
      'room:auth',
      withAck(logger, 'room:auth', S.auth, (p) => {
        const key = `${ip}|${p.roomCode}`
        if (authFailures.blocked(key)) throw new HandlerError('RATE_LIMITED')
        const room = rooms.get(p.roomCode)
        if (!room) {
          joinFailures.hit(ip)
          throw new HandlerError('ROOM_NOT_FOUND')
        }
        if (!passwordMatches(p.password, room.password)) {
          authFailures.hit(key)
          logger.warn({ room: room.code, ip }, 'wrong room password')
          throw new HandlerError('INVALID_PASSWORD')
        }
        authFailures.reset(key)
        const token = newToken()
        room.addToken(hashToken(token))
        rooms.markDirty(room)
        return ok({ controllerToken: token })
      }),
    )

    on(
      'room:join',
      withAck(logger, 'room:join', S.join, (p) => {
        if (joinFailures.blocked(ip)) throw new HandlerError('RATE_LIMITED')
        const room = rooms.get(p.roomCode)
        if (!room) {
          joinFailures.hit(ip)
          throw new HandlerError('ROOM_NOT_FOUND')
        }
        socket.data.clientId = p.clientId
        socket.data.clientName = p.clientName ?? null
        let role: Role = p.displayId ? 'display' : 'viewer'
        if (p.token) {
          if (!room.tokenHashes.some((h) => tokenMatches(p.token!, h)))
            throw new HandlerError('INVALID_TOKEN')
          role = p.clientId === room.ownerClientId ? 'owner' : 'controller'
        }
        enter(socket, room, role, isController(role) ? null : (p.displayId ?? null), p.layoutId)
        return ok(joinResult(socket, room))
      }),
    )

    on(
      'room:leave',
      withAck(logger, 'room:leave', S.historyList, () => {
        leave(socket)
        return ok({})
      }),
    )

    on(
      'room:setPassword',
      withAck(logger, 'room:setPassword', S.setPassword, (p) => {
        const room = requireController(socket)
        if (socket.data.role !== 'owner') throw new HandlerError('FORBIDDEN')
        room.password = hashPassword(p.password)
        const token = newToken()
        room.tokenHashes = [hashToken(token)]
        // Everybody else loses control until they enter the new password.
        for (const m of room.members.values()) {
          if (m.socketId === socket.id || !isController(m.role)) continue
          const s = board.sockets.get(m.socketId)
          m.role = 'viewer'
          if (s) {
            s.data.role = 'viewer'
            s.leave(CTL(room.code))
            s.emit('room:roleChanged', { role: 'viewer' })
          }
        }
        rooms.markDirty(room)
        syncPresence(room)
        return ok({ controllerToken: token })
      }),
    )

    on(
      'room:close',
      withAck(logger, 'room:close', S.historyList, () => {
        const room = requireController(socket)
        if (socket.data.role !== 'owner') throw new HandlerError('FORBIDDEN')
        rooms.remove(room, 'closed')
        return ok({})
      }),
    )

    on(
      'action:dispatch',
      withAck(logger, 'action:dispatch', S.dispatch, (p) => {
        const room = requireController(socket)
        const now = Date.now()
        socket.data.actionHits = socket.data.actionHits.filter((t) => now - t < 1000)
        if (socket.data.actionHits.length >= 20) throw new HandlerError('RATE_LIMITED')
        socket.data.actionHits.push(now)
        if (socket.data.recentActions.includes(p.clientActionId))
          return ok({ version: room.engine.state.version, changed: false })
        socket.data.recentActions.push(p.clientActionId)
        if (socket.data.recentActions.length > 100) socket.data.recentActions.shift()

        const list = Array.isArray(p.action) ? p.action : [p.action]
        let last: HistoryEntry | null = null
        let any = false
        for (const [i, a] of list.entries()) {
          const r = room.engine.dispatch(a, {
            at: now,
            actor: actorOf(socket),
            clientActionId: p.clientActionId,
            ...(i === 0 && p.baseVersion !== undefined ? { baseVersion: p.baseVersion } : {}),
          })
          if (!r.ok) {
            if (any) changed(socket, room, last, 'action')
            throw new HandlerError(r.code, r.message)
          }
          if (r.changed) {
            any = true
            last = r.entry
          }
        }
        rooms.touch(room, now)
        if (!any) return ok({ version: room.engine.state.version, changed: false })
        return ok(changed(socket, room, last, 'action'))
      }),
    )

    for (const kind of ['undo', 'redo'] as const) {
      on(
        `history:${kind}`,
        withAck(logger, `history:${kind}`, S.historyList, () => {
          const room = requireController(socket)
          const r = kind === 'undo' ? room.engine.undo(Date.now()) : room.engine.redo(Date.now())
          if (!r.ok) throw new HandlerError(r.code)
          return ok(changed(socket, room, r.entry, kind))
        }),
      )
    }

    on(
      'history:list',
      withAck(logger, 'history:list', S.historyList, (p) =>
        ok(requireController(socket).historySummary(p.limit ?? 50)),
      ),
    )

    on(
      'display:update',
      withAck(logger, 'display:update', S.displayUpdate, (p) => {
        const room = requireController(socket)
        const d = room.displays.get(p.displayId)
        if (!d) throw new HandlerError('BAD_REQUEST', 'unknown display')
        const next = {
          ...d,
          ...(p.name ? { name: p.name } : {}),
          ...(p.layoutId ? { layoutId: p.layoutId } : {}),
        }
        room.displays.set(d.displayId, next)
        if (p.layoutId && p.layoutId !== d.layoutId)
          board.to(DISPLAY(d.displayId)).emit('display:navigate', { layoutId: p.layoutId })
        rooms.markDirty(room)
        syncPresence(room)
        return ok({})
      }),
    )

    on(
      'display:identify',
      withAck(logger, 'display:identify', S.displayRef, (p) => {
        requireController(socket)
        board.to(DISPLAY(p.displayId)).emit('display:identify', {})
        return ok({})
      }),
    )

    on(
      'display:reload',
      withAck(logger, 'display:reload', S.displayReload, (p) => {
        const room = requireController(socket)
        const targets = p.displayId ? [room.displays.get(p.displayId)] : [...room.displays.values()]
        for (const d of targets)
          if (d) board.to(DISPLAY(d.displayId)).emit('display:navigate', { layoutId: d.layoutId })
        return ok({})
      }),
    )

    on(
      'display:remove',
      withAck(logger, 'display:remove', S.displayRef, (p) => {
        const room = requireController(socket)
        room.displays.delete(p.displayId)
        board.to(DISPLAY(p.displayId)).emit('room:closed', { reason: 'closed' })
        for (const m of [...room.members.values()]) {
          if (m.displayId !== p.displayId) continue
          const s = board.sockets.get(m.socketId)
          if (s) leave(s)
        }
        rooms.markDirty(room)
        syncPresence(room)
        return ok({})
      }),
    )

    on(
      'pair:open',
      withAck(logger, 'pair:open', S.pairOpen, (p) => {
        for (const [code, pr] of pairings) if (pr.socketId === socket.id) pairings.delete(code)
        let code = newPairCode()
        for (let i = 0; pairings.has(code) && i < 50; i++) code = newPairCode()
        const expiresAt = Date.now() + 10 * 60_000
        pairings.set(code, { socketId: socket.id, displayId: p.displayId, expiresAt })
        return ok({ pairCode: code, expiresAt })
      }),
    )

    on(
      'pair:claim',
      withAck(logger, 'pair:claim', S.pairClaim, (p) => {
        const room = requireController(socket)
        const key = `${ip}|pair`
        if (authFailures.blocked(key)) throw new HandlerError('RATE_LIMITED')
        const pr = pairings.get(p.pairCode)
        const target = pr && pr.expiresAt > Date.now() ? board.sockets.get(pr.socketId) : undefined
        if (!pr || !target) {
          authFailures.hit(key)
          throw new HandlerError('PAIR_CODE_INVALID')
        }
        pairings.delete(p.pairCode)
        const prev = room.displays.get(pr.displayId)
        room.displays.set(pr.displayId, {
          displayId: pr.displayId,
          name: prev?.name ?? `#${room.displays.size + 1}`,
          layoutId: p.layoutId,
          online: false,
          lastSeenAt: Date.now(),
        })
        rooms.markDirty(room)
        target.emit('pair:claimed', {
          roomCode: room.code,
          layoutId: p.layoutId,
          displayId: pr.displayId,
        })
        syncPresence(room)
        return ok({ displayId: pr.displayId })
      }),
    )

    socket.on('client:error', (p) => {
      logger.warn({ clientError: p, room: socket.data.roomCode }, 'client error')
    })

    socket.on('disconnect', () => {
      for (const [code, pr] of pairings) if (pr.socketId === socket.id) pairings.delete(code)
      leave(socket)
    })
  })

  return { io, board }
}
