import type * as v from 'valibot'
import type { AckResult, ClientToServerEvents } from '@sync-board/core'
import type { IoContext } from './context.ts'
import type { BoardSocket } from './types.ts'

/** Events answered through an ack (everything except fire-and-forget reports). */
export type AckEvent = {
  [E in keyof ClientToServerEvents]: Parameters<ClientToServerEvents[E]>[1] extends undefined
    ? never
    : E
}[keyof ClientToServerEvents]

/** The data an event's ack carries on success. */
export type AckData<E extends AckEvent> = Parameters<ClientToServerEvents[E]>[1] extends (
  res: AckResult<infer R>,
) => void
  ? R
  : never

/** One connection, as a handler sees it. */
export interface Connection {
  socket: BoardSocket
  /** Client address, for rate limits (honours TRUST_PROXY through socket.io). */
  ip: string
  ctx: IoContext
}

export interface Handler {
  event: AckEvent
  schema: v.GenericSchema
  run: (payload: unknown, conn: Connection) => AckResult<unknown>
}

/**
 * Declares the handler of one event: its payload schema and what it answers. Throw a
 * HandlerError to answer with an error code.
 */
export function handle<E extends AckEvent, S extends v.GenericSchema>(
  event: E,
  schema: S,
  run: (payload: v.InferOutput<S>, conn: Connection) => AckResult<AckData<E>>,
): Handler {
  return { event, schema, run: run as Handler['run'] }
}
