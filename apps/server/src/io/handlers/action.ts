import { ok, requestSchemas as S, type HistoryEntry } from '@sync-board/core'
import { handle } from '../handler.ts'
import type { BoardSocket } from '../types.ts'
import { HandlerError } from '../with-ack.ts'

const MAX_ACTIONS_PER_SECOND = 20
const REMEMBERED_ACTION_IDS = 100

/** Per-socket flood limit. */
function limit(socket: BoardSocket, now: number) {
  const hits = socket.data.actionHits.filter((t) => now - t < 1000)
  if (hits.length >= MAX_ACTIONS_PER_SECOND) throw new HandlerError('RATE_LIMITED')
  hits.push(now)
  socket.data.actionHits = hits
}

/** True the first time a clientActionId is seen: a retried dispatch is applied only once. */
function firstTime(socket: BoardSocket, clientActionId: string): boolean {
  const seen = socket.data.recentActions
  if (seen.includes(clientActionId)) return false
  seen.push(clientActionId)
  if (seen.length > REMEMBERED_ACTION_IDS) seen.shift()
  return true
}

/** Board changes from controllers, and undo / redo. */
export const actionHandlers = [
  // One action or a batch; a batch stops at the first rejected action, keeping the ones before it.
  handle('action:dispatch', S.dispatch, (p, { socket, ctx }) => {
    const room = ctx.requireController(socket)
    const now = Date.now()
    limit(socket, now)
    if (!firstTime(socket, p.clientActionId))
      return ok({ version: room.engine.state.version, changed: false })

    const list = Array.isArray(p.action) ? p.action : [p.action]
    let last: HistoryEntry | null = null
    let any = false
    for (const [i, a] of list.entries()) {
      const r = room.engine.dispatch(a, {
        at: now,
        actor: ctx.actorOf(socket),
        clientActionId: p.clientActionId,
        ...(i === 0 && p.baseVersion !== undefined ? { baseVersion: p.baseVersion } : {}),
      })
      if (!r.ok) {
        if (any) ctx.changed(socket, room, last, 'action')
        throw new HandlerError(r.code, r.message)
      }
      if (r.changed) {
        any = true
        last = r.entry
      }
    }
    ctx.rooms.touch(room, now)
    if (!any) return ok({ version: room.engine.state.version, changed: false })
    return ok(ctx.changed(socket, room, last, 'action'))
  }),

  ...(['undo', 'redo'] as const).map((kind) =>
    handle(`history:${kind}`, S.empty, (_p, { socket, ctx }) => {
      const room = ctx.requireController(socket)
      const r = kind === 'undo' ? room.engine.undo(Date.now()) : room.engine.redo(Date.now())
      if (!r.ok) throw new HandlerError(r.code)
      return ok(ctx.changed(socket, room, r.entry, kind))
    }),
  ),
]
