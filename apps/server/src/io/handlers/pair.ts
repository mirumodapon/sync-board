import { ok, requestSchemas as S } from '@sync-board/core'
import { handle } from '../handler.ts'
import { HandlerError } from '../with-ack.ts'

/** A display shows a pair code; a controller claims it and the display joins its room. */
export const pairHandlers = [
  handle('pair:open', S.pairOpen, (p, { socket, ctx }) => {
    const { code, expiresAt } = ctx.pairings.open(socket.id, p.displayId)
    return ok({ pairCode: code, expiresAt })
  }),

  handle('pair:claim', S.pairClaim, (p, { socket, ip, ctx }) => {
    const room = ctx.requireController(socket)
    const key = `${ip}|pair`
    if (ctx.limits.auth.blocked(key)) throw new HandlerError('RATE_LIMITED')
    const pr = ctx.pairings.peek(p.pairCode)
    const target = pr ? ctx.board.sockets.get(pr.socketId) : undefined
    if (!pr || !target) {
      ctx.limits.auth.hit(key)
      throw new HandlerError('PAIR_CODE_INVALID')
    }
    ctx.pairings.take(p.pairCode)
    const prev = room.displays.get(pr.displayId)
    room.displays.set(pr.displayId, {
      displayId: pr.displayId,
      name: prev?.name ?? `#${room.displays.size + 1}`,
      layoutId: p.layoutId,
      online: false,
      lastSeenAt: Date.now(),
    })
    ctx.rooms.markDirty(room)
    target.emit('pair:claimed', {
      roomCode: room.code,
      layoutId: p.layoutId,
      displayId: pr.displayId,
    })
    ctx.syncPresence(room)
    return ok({ displayId: pr.displayId })
  }),
]
