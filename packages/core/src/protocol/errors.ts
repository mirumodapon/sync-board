export const ERROR_CODES = [
  'BAD_REQUEST',
  'INVALID_ACTION',
  'ROOM_NOT_FOUND',
  'NOT_IN_ROOM',
  'FORBIDDEN',
  'INVALID_TOKEN',
  'INVALID_PASSWORD',
  'STALE_VERSION',
  'NOTHING_TO_UNDO',
  'NOTHING_TO_REDO',
  'PAIR_CODE_INVALID',
  'ROOM_LIMIT',
  'RATE_LIMITED',
  'TIMEOUT',
  'OFFLINE',
  'INTERNAL',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

export interface AckError {
  code: ErrorCode
  message?: string
}
export type AckResult<T> = { ok: true; data: T } | { ok: false; error: AckError }
export type Ack<T> = (res: AckResult<T>) => void

export const ok = <T>(data: T): AckResult<T> => ({ ok: true, data })
export const fail = (code: ErrorCode, message?: string): AckResult<never> =>
  message === undefined ? { ok: false, error: { code } } : { ok: false, error: { code, message } }
