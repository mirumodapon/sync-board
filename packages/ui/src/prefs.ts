import { signal } from '@preact/signals'
import { uuid } from '@sync-board/core'

/** Device-local preferences and credentials (localStorage). */
function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or disabled: preferences just won't persist
  }
}

function stableId(key: string): string {
  let v = read<string | null>(key, null)
  if (!v) {
    v = uuid()
    write(key, v)
  }
  return v
}

export const clientId = stableId('sb:clientId')
export const displayId = stableId('sb:displayId')

export const clientName = signal<string>(read('sb:clientName', ''))
export function setClientName(name: string) {
  clientName.value = name
  write('sb:clientName', name)
}

/** The control-panel view each sport is shown in on this device (e.g. timekeeper). */
export const controlRoles = signal<Record<string, string>>(read('sb:controlRoles', {}))
export function setControlRole(sportId: string, role: string | null) {
  const next = { ...controlRoles.value }
  if (role) next[sportId] = role
  else delete next[sportId]
  controlRoles.value = next
  write('sb:controlRoles', next)
}

type TokenMap = Record<string, string>
export function getToken(roomCode: string): string | undefined {
  return read<TokenMap>('sb:tokens', {})[roomCode]
}
export function setToken(roomCode: string, token: string | null) {
  const map = read<TokenMap>('sb:tokens', {})
  if (token) map[roomCode] = token
  else delete map[roomCode]
  write('sb:tokens', map)
}

export interface RecentRoom {
  code: string
  sportId: string
  at: number
  password?: string
}
export function recentRooms(): RecentRoom[] {
  return read<RecentRoom[]>('sb:recentRooms', [])
}
export function rememberRoom(room: RecentRoom) {
  const list = recentRooms().filter((r) => r.code !== room.code)
  list.unshift(room)
  write('sb:recentRooms', list.slice(0, 10))
}
export function forgetRoom(code: string) {
  write(
    'sb:recentRooms',
    recentRooms().filter((r) => r.code !== code),
  )
  setToken(code, null)
}

export { read as readPref, write as writePref }
