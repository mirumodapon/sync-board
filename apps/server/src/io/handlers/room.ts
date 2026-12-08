import { getSport, ok, requestSchemas as S, type Role } from '@sync-board/core'
import {
  hashPassword,
  hashToken,
  newPassword,
  newToken,
  passwordMatches,
  tokenMatches,
} from '../../rooms/codes.ts'
import type { Room } from '../../rooms/room.ts'
import { isController } from '../channels.ts'
import { handle } from '../handler.ts'
import { HandlerError } from '../with-ack.ts'

/** Creating, joining, securing and closing rooms. */
export const roomHandlers = [
  handle('room:create', S.create, (p, { socket, ip, ctx }) => {
    if (!getSport(p.sportId)) throw new HandlerError('INVALID_ACTION', 'unknown sport')
    if (!ctx.limits.create.hit(ip)) throw new HandlerError('RATE_LIMITED')
    const password = p.password || newPassword()
    const token = newToken()
    let room: Room
    try {
      room = ctx.rooms.create(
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
      if (err instanceof Error && err.message === 'ROOM_LIMIT') throw new HandlerError('ROOM_LIMIT')
      throw new HandlerError('INVALID_ACTION', (err as Error).message)
    }
    socket.data.clientId = p.clientId
    socket.data.clientName = p.clientName ?? null
    ctx.enter(socket, room, 'owner', null)
    return ok({
      roomCode: room.code,
      password,
      controllerToken: token,
      ...ctx.joinResult(socket, room),
    })
  }),

  // Trades the room password for a controller token (kept by the client for later joins).
  handle('room:auth', S.auth, (p, { ip, ctx }) => {
    const key = `${ip}|${p.roomCode}`
    if (ctx.limits.auth.blocked(key)) throw new HandlerError('RATE_LIMITED')
    const room = ctx.rooms.get(p.roomCode)
    if (!room) {
      ctx.limits.join.hit(ip)
      throw new HandlerError('ROOM_NOT_FOUND')
    }
    if (!passwordMatches(p.password, room.password)) {
      ctx.limits.auth.hit(key)
      ctx.logger.warn({ room: room.code, ip }, 'wrong room password')
      throw new HandlerError('INVALID_PASSWORD')
    }
    ctx.limits.auth.reset(key)
    const token = newToken()
    room.addToken(hashToken(token))
    ctx.rooms.markDirty(room)
    return ok({ controllerToken: token })
  }),

  // A token makes the socket a controller; otherwise it watches (as a display if it has an id).
  handle('room:join', S.join, (p, { socket, ip, ctx }) => {
    if (ctx.limits.join.blocked(ip)) throw new HandlerError('RATE_LIMITED')
    const room = ctx.rooms.get(p.roomCode)
    if (!room) {
      ctx.limits.join.hit(ip)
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
    ctx.enter(socket, room, role, isController(role) ? null : (p.displayId ?? null), p.layoutId)
    return ok(ctx.joinResult(socket, room))
  }),

  handle('room:leave', S.empty, (_p, { socket, ctx }) => {
    ctx.leave(socket)
    return ok({})
  }),

  // A new password revokes every token: everybody else loses control until they enter it.
  handle('room:setPassword', S.setPassword, (p, { socket, ctx }) => {
    const room = ctx.requireOwner(socket)
    room.password = hashPassword(p.password)
    const token = newToken()
    room.tokenHashes = [hashToken(token)]
    ctx.demoteControllers(room, socket.id)
    ctx.rooms.markDirty(room)
    ctx.syncPresence(room)
    return ok({ controllerToken: token })
  }),

  handle('room:close', S.empty, (_p, { socket, ctx }) => {
    ctx.rooms.remove(ctx.requireOwner(socket), 'closed')
    return ok({})
  }),
]
