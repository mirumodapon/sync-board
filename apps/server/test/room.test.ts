import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import type { BoardState, RoomCreateRes, RoomJoinRes } from '@sync-board/core'
import type { RunningServer } from '../src/server.ts'
import { call, client, id, next, testServer, type TestClient } from './helpers.ts'

let server: RunningServer
const sockets: TestClient[] = []
const open = async () => {
  const s = await client(server)
  sockets.push(s)
  return s
}

beforeEach(async () => {
  server = await testServer()
})
afterEach(async () => {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

async function createTimerRoom(owner: TestClient, password = '1234') {
  return call<RoomCreateRes>(owner, 'room:create', {
    sportId: 'timer',
    options: { direction: 'down', durationMs: 60_000 },
    locale: 'zh-TW',
    theme: 'catppuccin-mocha',
    password,
    clientId: id(1),
    clientName: 'Owner',
  })
}

describe('rooms', () => {
  it('creates a room and broadcasts dispatched actions to displays', async () => {
    const owner = await open()
    const created = await createTimerRoom(owner)
    expect(created.role).toBe('owner')
    expect(created.roomCode).toMatch(/^[0-9A-Z]{6}$/)

    const d1 = await open()
    const d2 = await open()
    const j1 = await call<RoomJoinRes>(d1, 'room:join', {
      roomCode: created.roomCode,
      clientId: id(2),
      displayId: id(102),
    })
    await call(d2, 'room:join', { roomCode: created.roomCode, clientId: id(3) })
    expect(j1.role).toBe('display')

    const got1 = next<{ version: number; state: BoardState }>(d1, 'state:sync')
    const got2 = next<{ version: number; state: BoardState }>(d2, 'state:sync')
    const res = await call<{ version: number }>(owner, 'action:dispatch', {
      action: { type: 'timer.start', payload: { ids: ['main'] } },
      clientActionId: id(9001),
    })
    const [s1, s2] = await Promise.all([got1, got2])
    expect(s1.version).toBe(res.version)
    expect(s2.state.timers.main!.startedAt).not.toBeNull()
  })

  it('auto-generates a 6-digit password when none is given', async () => {
    const owner = await open()
    const created = await createTimerRoom(owner, '')
    expect(created.password).toMatch(/^\d{6}$/)
  })

  it('viewers cannot dispatch', async () => {
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    const viewer = await open()
    await call(viewer, 'room:join', { roomCode, clientId: id(5) })
    await expect(
      call(viewer, 'action:dispatch', {
        action: { type: 'timer.start', payload: { ids: ['main'] } },
        clientActionId: id(9002),
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('password gives a controller token; wrong passwords lock out', async () => {
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    const other = await open()
    await expect(
      call(other, 'room:auth', { roomCode, password: 'nope', clientId: id(6) }),
    ).rejects.toMatchObject({
      code: 'INVALID_PASSWORD',
    })
    const { controllerToken } = await call<{ controllerToken: string }>(other, 'room:auth', {
      roomCode,
      password: '1234',
      clientId: id(6),
    })
    const joined = await call<RoomJoinRes>(other, 'room:join', {
      roomCode,
      clientId: id(6),
      token: controllerToken,
    })
    expect(joined.role).toBe('controller')
    expect(joined.history).toBeDefined()

    const attacker = await open()
    for (let i = 0; i < 5; i++)
      await expect(
        call(attacker, 'room:auth', { roomCode, password: `x${i}xx`, clientId: id(7) }),
      ).rejects.toThrow()
    await expect(
      call(attacker, 'room:auth', { roomCode, password: '1234', clientId: id(7) }),
    ).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    })
  })

  it('changing the password demotes other controllers', async () => {
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    const other = await open()
    const { controllerToken } = await call<{ controllerToken: string }>(other, 'room:auth', {
      roomCode,
      password: '1234',
      clientId: id(8),
    })
    await call(other, 'room:join', { roomCode, clientId: id(8), token: controllerToken })
    const demoted = next<{ role: string }>(other, 'room:roleChanged')
    await call(owner, 'room:setPassword', { password: '5678' })
    expect((await demoted).role).toBe('viewer')
    await expect(
      call(other, 'room:join', { roomCode, clientId: id(8), token: controllerToken }),
    ).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    })
  })

  it('deduplicates retried actions', async () => {
    const owner = await open()
    await createTimerRoom(owner)
    const a = {
      action: { type: 'timer.adjust', payload: { ids: ['main'], deltaMs: 10_000 } },
      clientActionId: id(9100),
    }
    const r1 = await call<{ version: number; changed: boolean }>(owner, 'action:dispatch', a)
    const r2 = await call<{ version: number; changed: boolean }>(owner, 'action:dispatch', a)
    expect(r1.changed).toBe(true)
    expect(r2).toEqual({ version: r1.version, changed: false })
  })

  it('undo and redo broadcast new state', async () => {
    const owner = await open()
    await createTimerRoom(owner)
    await call(owner, 'action:dispatch', {
      action: { type: 'title.set', payload: { title: 'Final' } },
      clientActionId: id(9200),
    })
    const synced = next<{ state: BoardState }>(owner, 'state:sync')
    await call(owner, 'history:undo', {})
    expect((await synced).state.sport).toMatchObject({ title: '' })
    await expect(call(owner, 'history:undo', {})).rejects.toMatchObject({ code: 'NOTHING_TO_UNDO' })
    await call(owner, 'history:redo', {})
  })

  it('rejoining after a disconnect returns the latest state', async () => {
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    const display = await open()
    await call(display, 'room:join', { roomCode, clientId: id(10), displayId: id(110) })
    display.disconnect()
    await call(owner, 'action:dispatch', {
      action: { type: 'title.set', payload: { title: 'Back' } },
      clientActionId: id(9300),
    })
    const again = await open()
    const r = await call<RoomJoinRes>(again, 'room:join', {
      roomCode,
      clientId: id(10),
      displayId: id(110),
    })
    expect(r.state.sport).toMatchObject({ title: 'Back' })
    expect(r.room.displays).toHaveLength(1)
  })

  it('pairs a waiting display with a room', async () => {
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    const tv = await open()
    const { pairCode } = await call<{ pairCode: string }>(tv, 'pair:open', { displayId: id(200) })
    const claimed = next<{ roomCode: string; layoutId: string }>(tv, 'pair:claimed')
    await call(owner, 'pair:claim', { pairCode, layoutId: 'timer-classic' })
    expect(await claimed).toMatchObject({ roomCode, layoutId: 'timer-classic' })
    await expect(
      call(owner, 'pair:claim', { pairCode, layoutId: 'timer-classic' }),
    ).rejects.toMatchObject({
      code: 'PAIR_CODE_INVALID',
    })
  })

  it('broadcasts timer expiry at the exact expiry time', async () => {
    const owner = await open()
    await call(owner, 'room:create', {
      sportId: 'timer',
      options: { direction: 'down', durationMs: 1_000 },
      locale: 'en',
      theme: 'rose-pine',
      clientId: id(11),
    })
    const synced = next<{ state: BoardState; cause: { type: string } }>(owner, 'state:sync')
    await call(owner, 'action:dispatch', {
      action: { type: 'timer.start', payload: { ids: ['main'] } },
      clientActionId: id(9400),
    })
    await synced // the start itself
    const expired = await next<{ state: BoardState; cause: { type: string } }>(owner, 'state:sync')
    expect(expired.cause.type).toBe('timer.expire')
    expect(expired.state.timers.main!.expiredAt).toBeTypeOf('number')
  })
})

describe('persistence', () => {
  it('restores rooms after a restart', async () => {
    await server.close()
    const { mkdtempSync } = await import('node:fs')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const dir = mkdtempSync(join(tmpdir(), 'sync-board-persist-'))
    server = await testServer({ PERSIST_ROOMS: 'true', DATA_DIR: dir })
    const owner = await open()
    const { roomCode } = await createTimerRoom(owner)
    await call(owner, 'action:dispatch', {
      action: { type: 'title.set', payload: { title: 'Kept' } },
      clientActionId: id(9500),
    })
    owner.disconnect()
    await server.close()
    server = await testServer({ PERSIST_ROOMS: 'true', DATA_DIR: dir })
    const viewer = await open()
    const r = await call<RoomJoinRes>(viewer, 'room:join', { roomCode, clientId: id(12) })
    expect(r.state.sport).toMatchObject({ title: 'Kept' })
  })
})

describe('room:create validation', () => {
  it('rejects bad team colours and accepts valid teams', async () => {
    const c = await open()
    const base = { sportId: 'basketball', locale: 'en', theme: 'catppuccin-mocha', clientId: id(1) }
    await expect(
      call(c, 'room:create', { ...base, teams: { home: { color: 'red;background:url(x)' } } }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    const ok = await call<RoomCreateRes>(c, 'room:create', {
      ...base,
      teams: { home: { name: 'Lions', color: '#112233' } },
    })
    expect(ok.state.teams?.home).toMatchObject({ name: 'Lions', color: '#112233' })
  })
})
