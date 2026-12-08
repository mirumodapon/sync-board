import { ok, requestSchemas as S } from '@sync-board/core'
import { DISPLAY } from '../channels.ts'
import { handle } from '../handler.ts'
import { HandlerError } from '../with-ack.ts'

/** Controllers managing the room's displays: rename, switch layout, flash, reload, remove. */
export const displayHandlers = [
  handle('display:update', S.displayUpdate, (p, { socket, ctx }) => {
    const room = ctx.requireController(socket)
    const d = room.displays.get(p.displayId)
    if (!d) throw new HandlerError('BAD_REQUEST', 'unknown display')
    room.displays.set(d.displayId, {
      ...d,
      ...(p.name ? { name: p.name } : {}),
      ...(p.layoutId ? { layoutId: p.layoutId } : {}),
    })
    if (p.layoutId && p.layoutId !== d.layoutId)
      ctx.board.to(DISPLAY(d.displayId)).emit('display:navigate', { layoutId: p.layoutId })
    ctx.rooms.markDirty(room)
    ctx.syncPresence(room)
    return ok({})
  }),

  handle('display:identify', S.displayRef, (p, { socket, ctx }) => {
    ctx.requireController(socket)
    ctx.board.to(DISPLAY(p.displayId)).emit('display:identify', {})
    return ok({})
  }),

  // One display, or all of them without an id.
  handle('display:reload', S.displayReload, (p, { socket, ctx }) => {
    const room = ctx.requireController(socket)
    const targets = p.displayId ? [room.displays.get(p.displayId)] : [...room.displays.values()]
    for (const d of targets)
      if (d) ctx.board.to(DISPLAY(d.displayId)).emit('display:navigate', { layoutId: d.layoutId })
    return ok({})
  }),

  handle('display:remove', S.displayRef, (p, { socket, ctx }) => {
    const room = ctx.requireController(socket)
    room.displays.delete(p.displayId)
    ctx.board.to(DISPLAY(p.displayId)).emit('room:closed', { reason: 'closed' })
    for (const m of [...room.members.values()]) {
      if (m.displayId !== p.displayId) continue
      const s = ctx.board.sockets.get(m.socketId)
      if (s) ctx.leave(s)
    }
    ctx.rooms.markDirty(room)
    ctx.syncPresence(room)
    return ok({})
  }),
]
