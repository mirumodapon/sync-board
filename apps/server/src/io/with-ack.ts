import * as v from 'valibot'
import { fail, type AckResult, type ErrorCode } from '@sync-board/core'
import type { Logger } from '../logger.ts'

export class HandlerError extends Error {
  readonly code: ErrorCode
  constructor(code: ErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}

/**
 * Wraps a socket handler: validates the payload, always answers the ack, and turns thrown
 * HandlerErrors (or anything else) into `{ ok: false, error }`.
 */
export function withAck<S extends v.GenericSchema, R>(
  logger: Logger,
  event: string,
  schema: S,
  handler: (payload: v.InferOutput<S>) => AckResult<R> | Promise<AckResult<R>>,
) {
  return async (payload: unknown, ack?: unknown) => {
    const reply = typeof ack === 'function' ? (ack as (r: AckResult<R>) => void) : () => {}
    const parsed = v.safeParse(schema, payload ?? {})
    if (!parsed.success) return reply(fail('BAD_REQUEST', parsed.issues[0]?.message))
    try {
      reply(await handler(parsed.output))
    } catch (err) {
      if (err instanceof HandlerError) return reply(fail(err.code, err.message))
      logger.error({ err, event }, 'handler failed')
      reply(fail('INTERNAL'))
    }
  }
}
