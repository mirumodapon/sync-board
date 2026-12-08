import type { Role } from '@sync-board/core'

/** socket.io rooms: everyone in a board room, its controllers, and one display's sockets. */
export const ROOM = (code: string) => `room:${code}`
export const CTL = (code: string) => `room:${code}:ctl`
export const DISPLAY = (id: string) => `display:${id}`

export const isController = (r: Role | null) => r === 'owner' || r === 'controller'
