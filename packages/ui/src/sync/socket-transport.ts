import { signal } from '@preact/signals'
import {
  uuid,
  type ActionInput,
  type AckResult,
  type BoardState,
  type Cause,
  type DispatchRes,
  type ErrorCode,
  type HistorySummary,
  type Role,
  type RoomJoinRes,
  type RoomPublicInfo,
} from '@sync-board/core'
import { clientId, clientName, getToken, setToken } from '../prefs.ts'
import { SyncedClock } from './clock.ts'
import { connectBoard, emitAck, type BoardClientSocket } from './socket.ts'
import {
  Emitter,
  type ConnectionStatus,
  type Transport,
  type TransportEvents,
} from './transport.ts'

export interface SocketTransportOptions {
  roomCode: string
  /** Register as a display (with this layout). */
  displayId?: string
  layoutId?: string
  /** Use the stored controller token for this room. */
  asController?: boolean
}

export class SocketTransport implements Transport {
  readonly kind = 'socket'
  readonly status = signal<ConnectionStatus>('connecting')
  readonly state = signal<BoardState | null>(null)
  readonly lastCause = signal<Cause | null>(null)
  readonly role = signal<Role | null>(null)
  readonly room = signal<RoomPublicInfo | null>(null)
  readonly history = signal<HistorySummary | null>(null)
  readonly error = signal<ErrorCode | null>(null)
  readonly clock: SyncedClock
  readonly socket: BoardClientSocket
  readonly opts: SocketTransportOptions
  #events = new Emitter<TransportEvents>()
  #onVisible = () => {
    if (document.visibilityState === 'visible' && this.socket.connected) void this.clock.burst()
  }

  constructor(opts: SocketTransportOptions) {
    this.opts = { ...opts, roomCode: opts.roomCode.toUpperCase() }
    const socket = (this.socket = connectBoard())
    this.clock = new SyncedClock(async (t0) => {
      const r = await emitAck<{ serverTime: number }>(socket, 'time:ping', { t0 }, 3000)
      if (!r.ok) throw new Error(r.error.code)
      return r.data.serverTime
    })

    socket.on('connect', () => {
      void this.#join()
      this.clock.start()
    })
    socket.on('disconnect', () => {
      this.status.value = 'reconnecting'
    })
    socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
      if (err.data?.code === 'PROTOCOL_MISMATCH') this.error.value = 'BAD_REQUEST'
      if (this.status.value === 'connecting' || this.status.value === 'reconnecting')
        this.status.value = navigator.onLine ? 'reconnecting' : 'offline'
    })
    socket.on('state:sync', ({ version, state, cause }) => {
      if (this.state.value && version <= this.state.value.version) return
      this.state.value = state
      this.lastCause.value = cause
    })
    socket.on('history:changed', (h) => (this.history.value = h))
    socket.on('presence:updated', (r) => (this.room.value = r))
    socket.on('display:navigate', (p) => this.#events.emit('navigate', p))
    socket.on('display:identify', () => this.#events.emit('identify'))
    socket.on('room:closed', (p) => {
      this.error.value = 'ROOM_NOT_FOUND'
      this.#events.emit('closed', p)
    })
    socket.on('room:roleChanged', (p) => {
      this.role.value = p.role
      if (p.role === 'viewer') setToken(this.opts.roomCode, null)
      this.#events.emit('roleChanged', p)
    })
    document.addEventListener('visibilitychange', this.#onVisible)
  }

  async #join(): Promise<void> {
    const token = this.opts.asController ? getToken(this.opts.roomCode) : undefined
    const res = await emitAck<RoomJoinRes>(this.socket, 'room:join', {
      roomCode: this.opts.roomCode,
      clientId,
      ...(clientName.value ? { clientName: clientName.value } : {}),
      ...(token ? { token } : {}),
      ...(this.opts.displayId ? { displayId: this.opts.displayId } : {}),
      ...(this.opts.layoutId ? { layoutId: this.opts.layoutId } : {}),
    })
    if (!res.ok) {
      if (res.error.code === 'INVALID_TOKEN') {
        // Token revoked: continue as viewer and let the UI ask for the password.
        setToken(this.opts.roomCode, null)
        this.error.value = 'INVALID_TOKEN'
        this.opts.asController = false
        return this.#join()
      }
      if (res.error.code === 'TIMEOUT' || res.error.code === 'OFFLINE') return
      this.error.value = res.error.code
      this.status.value = 'offline'
      return
    }
    if (this.error.value !== 'INVALID_TOKEN') this.error.value = null
    this.state.value = res.data.state
    this.role.value = res.data.role
    this.room.value = res.data.room
    this.history.value = res.data.history ?? null
    this.status.value = 'online'
  }

  /** Re-join with a token obtained from the password (room:auth). */
  async upgrade(token: string): Promise<void> {
    setToken(this.opts.roomCode, token)
    this.opts.asController = true
    this.error.value = null
    await this.#join()
  }

  dispatch(action: ActionInput | ActionInput[], opts: { baseVersion?: number } = {}) {
    return emitAck<DispatchRes>(this.socket, 'action:dispatch', {
      action,
      clientActionId: uuid(),
      ...(opts.baseVersion !== undefined ? { baseVersion: opts.baseVersion } : {}),
    })
  }

  undo() {
    return emitAck<DispatchRes>(this.socket, 'history:undo', {})
  }

  redo() {
    return emitAck<DispatchRes>(this.socket, 'history:redo', {})
  }

  request<T>(event: string, payload: unknown): Promise<AckResult<T>> {
    return emitAck<T>(this.socket, event, payload)
  }

  on<E extends keyof TransportEvents>(event: E, fn: TransportEvents[E]) {
    return this.#events.on(event, fn)
  }

  close() {
    document.removeEventListener('visibilitychange', this.#onVisible)
    this.clock.stop()
    this.socket.close()
  }
}
