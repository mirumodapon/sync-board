import { ok, requestSchemas as S } from '@sync-board/core'
import { handle } from '../handler.ts'

/** Clock sync: clients estimate the offset to the server from round trips. */
export const timeHandlers = [
  handle('time:ping', S.ping, (p) => ok({ t0: p.t0, serverTime: Date.now() })),
]
