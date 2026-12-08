// valibot schemas for socket request payloads (validated by the server).
import * as v from 'valibot'
import { LOCALES } from '../types/common.ts'

const id = v.pipe(v.string(), v.minLength(8), v.maxLength(64))
export const roomCode = v.pipe(v.string(), v.toUpperCase(), v.regex(/^[0-9A-HJKMNP-TV-Z]{6}$/))
const name = v.optional(v.pipe(v.string(), v.trim(), v.maxLength(32)))
const layoutId = v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,60}$/))
export const password = v.pipe(v.string(), v.minLength(4), v.maxLength(32))
const actionInput = v.object({ type: v.pipe(v.string(), v.maxLength(40)), payload: v.unknown() })

const teamInfo = v.object({
  name: v.pipe(v.string(), v.maxLength(32)),
  shortName: v.pipe(v.string(), v.maxLength(4)),
  color: v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i)),
})

export const schemas = {
  ping: v.object({ t0: v.number() }),
  create: v.object({
    sportId: v.pipe(v.string(), v.maxLength(40)),
    options: v.optional(v.unknown()),
    teams: v.optional(
      v.partial(
        v.object({
          home: v.partial(teamInfo),
          away: v.partial(teamInfo),
        }),
      ),
    ),
    locale: v.picklist(LOCALES),
    theme: v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,40}$/)),
    password: v.optional(v.union([v.literal(''), password])),
    clientId: id,
    clientName: name,
  }),
  auth: v.object({ roomCode, password: v.pipe(v.string(), v.maxLength(64)), clientId: id }),
  join: v.object({
    roomCode,
    clientId: id,
    clientName: name,
    token: v.optional(v.pipe(v.string(), v.maxLength(128))),
    displayId: v.optional(id),
    layoutId: v.optional(layoutId),
  }),
  setPassword: v.object({ password }),
  dispatch: v.object({
    action: v.union([actionInput, v.pipe(v.array(actionInput), v.minLength(1), v.maxLength(4))]),
    clientActionId: id,
    baseVersion: v.optional(v.number()),
  }),
  historyList: v.object({
    limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200))),
  }),
  displayUpdate: v.object({ displayId: id, layoutId: v.optional(layoutId), name }),
  displayRef: v.object({ displayId: id }),
  displayReload: v.object({ displayId: v.optional(id) }),
  pairOpen: v.object({ displayId: id }),
  pairClaim: v.object({ pairCode: v.pipe(v.string(), v.regex(/^\d{4}$/)), layoutId }),
  clientError: v.object({
    message: v.pipe(v.string(), v.maxLength(1000)),
    stack: v.optional(v.pipe(v.string(), v.maxLength(4000))),
    url: v.optional(v.pipe(v.string(), v.maxLength(500))),
    userAgent: v.optional(v.pipe(v.string(), v.maxLength(300))),
  }),
}
