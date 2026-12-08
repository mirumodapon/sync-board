import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pino } from 'pino'
import { io as connect, type Socket } from 'socket.io-client'
import {
  PROTOCOL_VERSION,
  type AckResult,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@sync-board/core'
import { loadConfig } from '../src/config.ts'
import { startServer, type RunningServer } from '../src/server.ts'

export type TestClient = Socket<ServerToClientEvents, ClientToServerEvents>

export async function testServer(env: Record<string, string> = {}): Promise<RunningServer> {
  const dataDir = mkdtempSync(join(tmpdir(), 'sync-board-test-'))
  const config = loadConfig({
    PORT: '0',
    HOST: '127.0.0.1',
    DATA_DIR: dataDir,
    PERSIST_ROOMS: 'false',
    ...env,
  })
  return startServer(config, pino({ level: 'silent' }))
}

export async function client(server: RunningServer): Promise<TestClient> {
  const socket: TestClient = connect(`http://127.0.0.1:${server.port}/board`, {
    transports: ['websocket'],
    auth: { protocol: PROTOCOL_VERSION },
    forceNew: true,
  })
  await new Promise<void>((resolve, reject) => {
    socket.once('connect', () => resolve())
    socket.once('connect_error', reject)
  })
  return socket
}

/** emitWithAck that unwraps AckResult or throws with the error code. */
export async function call<T>(socket: TestClient, event: string, payload: unknown): Promise<T> {
  const res = (await (socket as any).timeout(2000).emitWithAck(event, payload)) as AckResult<T>
  if (!res.ok) throw Object.assign(new Error(res.error.code), { code: res.error.code })
  return res.data
}

export function next<T>(socket: TestClient, event: string): Promise<T> {
  return new Promise((resolve) => (socket as any).once(event, resolve))
}

export const id = (n: number) => `client-${String(n).padStart(4, '0')}`
