import { signal } from '@preact/signals'
import {
  BoardEngine,
  PROTOCOL_VERSION,
  uuid,
  type ActionInput,
  type AckResult,
  type BoardState,
  type Cause,
  type DispatchRes,
  type HistorySummary,
  type Role,
  type RoomPublicInfo,
} from '@sync-board/core'
import { localClock } from '../sync/clock.ts'
import { EngineTransport } from '../sync/engine-transport.ts'
import {
  Emitter,
  type ConnectionStatus,
  type Transport,
  type TransportEvents,
} from '../sync/transport.ts'
import { soloStore, type SoloBoardRecord } from './store.ts'

type Msg =
  | { v: number; type: 'hello' }
  | {
      v: number
      type: 'state'
      state: BoardState
      cause: Cause | null
      history: HistorySummary | null
    }
  | {
      v: number
      type: 'dispatch'
      id: string
      action: ActionInput | ActionInput[]
      baseVersion?: number
    }
  | { v: number; type: 'undo' | 'redo'; id: string }
  | { v: number; type: 'ack'; id: string; result: AckResult<DispatchRes> }
  | { v: number; type: 'deleted' }

/** Changes made in the same tick are saved together; a longer delay risks losing them on reload. */
const SAVE_DEBOUNCE_MS = 0
const RETRY_MS = 1000
/**
 * How long a window waits for the host before taking the board over. iPad Safari freezes
 * background tabs; a frozen host still holds the lock but never answers.
 */
const TAKEOVER_MS = 2000

/**
 * Solo mode: the board lives in this browser. Windows showing the same board elect one host
 * with Web Locks; the host runs the engine (same core code as the server), saves to IndexedDB
 * and broadcasts state over BroadcastChannel. When the host window closes, another takes over.
 */
export class LocalTransport implements Transport {
  readonly kind = 'local'
  readonly status = signal<ConnectionStatus>('connecting')
  readonly state = signal<BoardState | null>(null)
  readonly lastCause = signal<Cause | null>(null)
  readonly role = signal<Role | null>('owner')
  readonly room = signal<RoomPublicInfo | null>(null)
  readonly history = signal<HistorySummary | null>(null)
  readonly error = signal<'ROOM_NOT_FOUND' | null>(null)
  readonly clock = localClock
  readonly isHost = signal(false)
  /** True when this window restored a board whose clocks kept running while it was closed. */
  readonly restoredRunning = signal(false)
  readonly boardId: string
  #record: Omit<SoloBoardRecord, 'snapshot' | 'updatedAt'> | null = null
  #host: EngineTransport | null = null
  #channel: BroadcastChannel | null
  #events = new Emitter<TransportEvents>()
  #pending = new Map<
    string,
    { resolve: (r: AckResult<DispatchRes>) => void; msg: Msg; timer: ReturnType<typeof setTimeout> }
  >()
  #seen = new Map<string, AckResult<DispatchRes>>()
  #saveTimer: ReturnType<typeof setTimeout> | null = null
  #releaseLock: (() => void) | null = null
  /** A queued host-lock request, cancelled when the page goes into the back/forward cache. */
  #pendingLock: AbortController | null = null
  #closed = false
  /** Version last written to IndexedDB: only newer state is saved. */
  #savedVersion = -1
  #takeover: ReturnType<typeof setTimeout> | null = null
  #onHide = () => {
    if (document.visibilityState === 'hidden') void this.#save()
  }
  // A page kept in the back/forward cache is frozen: it must not stay the host, or the other
  // windows wait for a host that never answers. Step down when hidden, run again when shown.
  #onPageHide = (e: PageTransitionEvent) => {
    void this.#save()
    if (!e.persisted || this.#closed) return
    // Leave the queue too: pageshow asks again, and two requests could make this tab host twice.
    this.#pendingLock?.abort()
    this.#pendingLock = null
    const release = this.#releaseLock
    this.#stepDown()
    release?.()
  }
  #onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted && !this.#closed && !this.#host) {
      this.#post({ v: PROTOCOL_VERSION, type: 'hello' })
      this.#elect()
      this.#armTakeover()
    }
  }

  constructor(boardId: string, opts: { channel?: boolean } = {}) {
    this.boardId = boardId
    this.#channel =
      opts.channel !== false && 'BroadcastChannel' in window
        ? new BroadcastChannel(`sb:solo:${boardId}`)
        : null
    this.#channel?.addEventListener('message', (e: MessageEvent<Msg>) => this.#onMessage(e.data))
    this.#post({ v: PROTOCOL_VERSION, type: 'hello' })
    window.addEventListener('pagehide', this.#onPageHide)
    window.addEventListener('pageshow', this.#onPageShow)
    document.addEventListener('visibilitychange', this.#onHide)
    this.#elect()
    this.#armTakeover()
  }

  /** Take the board over if no host has answered by then. */
  #armTakeover() {
    if (this.#takeover) clearTimeout(this.#takeover)
    this.#takeover = setTimeout(() => {
      this.#takeover = null
      if (!this.state.value) this.#takeOver()
    }, TAKEOVER_MS)
  }

  /** The host does not answer (frozen): steal its lock and run the board here. */
  #takeOver() {
    if (this.#closed || this.#host || this.error.value || !('locks' in navigator)) return
    this.#elect(true)
  }

  #elect(steal = false) {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks
    if (!locks) {
      // No Web Locks (very old browsers): every window is its own host.
      void this.#becomeHost()
      return
    }
    this.#pendingLock?.abort()
    const pending = new AbortController()
    this.#pendingLock = pending
    let held = false
    locks
      .request(
        `sb:solo:${this.boardId}`,
        // A steal cannot be queued, so it cannot be cancelled either.
        steal ? { steal: true } : { signal: pending.signal },
        () => {
          if (this.#pendingLock === pending) this.#pendingLock = null
          if (this.#closed) return
          held = true
          return new Promise<void>((release) => {
            this.#releaseLock = release
            void this.#becomeHost()
          })
        },
      )
      .catch(() => {
        // Aborted while still queued (the page went into the back/forward cache, or closed),
        // or, once held, stolen by a window that found this one frozen: follow it from now on.
        if (!held || this.#closed) return
        this.#stepDown()
        this.#post({ v: PROTOCOL_VERSION, type: 'hello' })
        this.#elect()
      })
  }

  #stepDown() {
    this.#host?.close()
    this.#host = null
    this.isHost.value = false
    this.#releaseLock = null
  }

  async #becomeHost() {
    const rec = await soloStore.get(this.boardId)
    if (!rec) {
      this.error.value = 'ROOM_NOT_FOUND'
      this.status.value = 'offline'
      return
    }
    const { snapshot, updatedAt: _u, ...meta } = rec
    this.#record = meta
    if (this.#takeover) clearTimeout(this.#takeover)
    const engine = new BoardEngine(snapshot)
    this.#savedVersion = engine.state.version
    this.restoredRunning.value = Object.values(engine.state.timers).some(
      (t) => t.startedAt !== null,
    )
    const host = new EngineTransport(engine)
    this.#host = host
    host.onChange = (cause) => this.#publish(cause)
    this.isHost.value = true
    this.status.value = 'online'
    this.#publish(null)
    // Re-send anything this window queued while another window was the host.
    for (const [id, p] of this.#pending) {
      clearTimeout(p.timer)
      this.#pending.delete(id)
      void this.#hostHandle(p.msg).then(p.resolve)
    }
  }

  #publish(cause: Cause | null) {
    const host = this.#host!
    this.state.value = host.state.value
    this.lastCause.value = cause
    this.history.value = host.history.value
    this.#post({
      v: PROTOCOL_VERSION,
      type: 'state',
      state: host.state.value!,
      cause,
      history: host.history.value,
    })
    this.#scheduleSave()
  }

  #scheduleSave() {
    if (this.#saveTimer) clearTimeout(this.#saveTimer)
    this.#saveTimer = setTimeout(() => void this.#save(), SAVE_DEBOUNCE_MS)
  }

  // Only when something changed: a write started as the page is frozen (iPad Safari, when
  // leaving the page) may never finish, and every later read or delete would wait behind it.
  async #save() {
    if (!this.#host || !this.#record) return
    if (this.#host.engine.state.version === this.#savedVersion) return
    if (this.#saveTimer) clearTimeout(this.#saveTimer)
    this.#saveTimer = null
    const state = this.#host.engine.state
    this.#savedVersion = state.version
    await soloStore.putIfNewer({
      ...this.#record,
      sportId: state.sportId,
      snapshot: this.#host.engine.snapshot(),
      updatedAt: Date.now(),
    })
  }

  #post(msg: Msg) {
    this.#channel?.postMessage(msg)
  }

  async #hostHandle(msg: Msg): Promise<AckResult<DispatchRes>> {
    const host = this.#host!
    if (msg.type === 'dispatch')
      return host.dispatch(
        msg.action,
        msg.baseVersion !== undefined ? { baseVersion: msg.baseVersion } : {},
      )
    if (msg.type === 'undo') return host.undo()
    return host.redo()
  }

  #onMessage(msg: Msg) {
    if (msg.v !== PROTOCOL_VERSION) return
    switch (msg.type) {
      case 'hello':
        if (this.#host) this.#publish(this.lastCause.value)
        return
      case 'state':
        if (this.#host) return
        if (
          this.state.value &&
          msg.state.version < this.state.value.version &&
          msg.state.boardId === this.state.value.boardId
        )
          return
        if (this.#takeover) clearTimeout(this.#takeover)
        this.state.value = msg.state
        this.lastCause.value = msg.cause
        this.history.value = msg.history
        this.status.value = 'online'
        return
      case 'dispatch':
      case 'undo':
      case 'redo': {
        if (!this.#host) return
        const done = this.#seen.get(msg.id)
        if (done) return this.#post({ v: PROTOCOL_VERSION, type: 'ack', id: msg.id, result: done })
        void this.#hostHandle(msg).then((result) => {
          this.#seen.set(msg.id, result)
          if (this.#seen.size > 200) this.#seen.delete(this.#seen.keys().next().value!)
          this.#post({ v: PROTOCOL_VERSION, type: 'ack', id: msg.id, result })
        })
        return
      }
      case 'ack': {
        const p = this.#pending.get(msg.id)
        if (!p) return
        clearTimeout(p.timer)
        this.#pending.delete(msg.id)
        p.resolve(msg.result)
        return
      }
      case 'deleted':
        this.error.value = 'ROOM_NOT_FOUND'
        this.#events.emit('closed', { reason: 'closed' })
    }
  }

  /** Non-host: send to the host, re-sending every second until acknowledged. */
  #send(msg: Msg & { id: string }): Promise<AckResult<DispatchRes>> {
    if (this.#host) return this.#hostHandle(msg)
    return new Promise((resolve) => {
      const attempt = (n: number) => {
        this.#post(msg)
        const timer = setTimeout(() => {
          // No answer: the host may be frozen. Taking over re-sends this from here.
          if (n === 1) this.#takeOver()
          if (n >= 4) {
            this.#pending.delete(msg.id)
            resolve({ ok: false, error: { code: 'TIMEOUT' } })
          } else attempt(n + 1)
        }, RETRY_MS)
        this.#pending.set(msg.id, { resolve, msg, timer })
      }
      attempt(0)
    })
  }

  dispatch(action: ActionInput | ActionInput[], opts: { baseVersion?: number } = {}) {
    return this.#send({
      v: PROTOCOL_VERSION,
      type: 'dispatch',
      id: uuid(),
      action,
      ...(opts.baseVersion !== undefined ? { baseVersion: opts.baseVersion } : {}),
    })
  }
  undo() {
    return this.#send({ v: PROTOCOL_VERSION, type: 'undo', id: uuid() })
  }
  redo() {
    return this.#send({ v: PROTOCOL_VERSION, type: 'redo', id: uuid() })
  }
  async request<T>(): Promise<AckResult<T>> {
    return { ok: false, error: { code: 'OFFLINE' } }
  }
  on<E extends keyof TransportEvents>(event: E, fn: TransportEvents[E]) {
    return this.#events.on(event, fn)
  }

  /** Tell other windows this board is gone (after deleting it). */
  announceDeleted() {
    this.#post({ v: PROTOCOL_VERSION, type: 'deleted' })
  }

  close() {
    this.#closed = true
    if (this.#takeover) clearTimeout(this.#takeover)
    void this.#save()
    this.#host?.close()
    this.#host = null
    this.#pendingLock?.abort()
    this.#releaseLock?.()
    this.#channel?.close()
    window.removeEventListener('pagehide', this.#onPageHide)
    window.removeEventListener('pageshow', this.#onPageShow)
    document.removeEventListener('visibilitychange', this.#onHide)
  }
}

export interface NewSoloBoard {
  sportId: string
  layoutId: string
  title?: string
  options?: unknown
  teams?: Parameters<typeof BoardEngine.create>[0]['teams']
  locale: Parameters<typeof BoardEngine.create>[0]['locale']
  theme: string
  /** Continue from an online board's last state (history is not carried over). */
  fromState?: BoardState
}

export async function createSoloBoard(p: NewSoloBoard): Promise<string> {
  const boardId = uuid()
  const now = Date.now()
  let engine: BoardEngine
  if (p.fromState) {
    const state = { ...p.fromState, boardId, version: 0 }
    engine = new BoardEngine({ checkpoint: state, log: [], redo: [], nextSeq: 1, state })
  } else {
    engine = BoardEngine.create({
      boardId,
      sportId: p.sportId,
      ...(p.options !== undefined ? { options: p.options } : {}),
      ...(p.teams ? { teams: p.teams } : {}),
      locale: p.locale,
      theme: p.theme,
      at: now,
    })
  }
  await soloStore.put({
    boardId,
    title: p.title ?? '',
    sportId: engine.state.sportId,
    layoutId: p.layoutId,
    snapshot: engine.snapshot(),
    updatedAt: now,
  })
  return boardId
}
