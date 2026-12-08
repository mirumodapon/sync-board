import { signal } from '@preact/signals'
import {
  BoardEngine,
  type ActionInput,
  type AckResult,
  type BoardState,
  type Cause,
  type DispatchRes,
  type DispatchResult,
  type HistoryEntry,
  type HistorySummary,
  type Role,
  type RoomPublicInfo,
} from '@sync-board/core'
import { clientId, clientName } from '../prefs.ts'
import { localClock } from './clock.ts'
import {
  Emitter,
  type ConnectionStatus,
  type Transport,
  type TransportEvents,
} from './transport.ts'

/**
 * Runs a BoardEngine in this page (no server): the preview route and the solo-mode host.
 * Mirrors what the server does: validate -> reduce -> log, plus timer-expiry scheduling.
 */
export class EngineTransport implements Transport {
  readonly kind = 'local'
  readonly status = signal<ConnectionStatus>('online')
  readonly state = signal<BoardState | null>(null)
  readonly lastCause = signal<Cause | null>(null)
  readonly role = signal<Role | null>('owner')
  readonly room = signal<RoomPublicInfo | null>(null)
  readonly history = signal<HistorySummary | null>(null)
  readonly error = signal(null)
  readonly clock = localClock
  readonly engine: BoardEngine
  protected events = new Emitter<TransportEvents>()
  #expiry: ReturnType<typeof setTimeout> | null = null
  /** Called after every change (persistence / broadcast hooks). */
  onChange: ((cause: Cause | null) => void) | null = null

  constructor(engine: BoardEngine) {
    this.engine = engine
    this.#publish(null)
    this.#reschedule()
  }

  #publish(cause: Cause | null) {
    this.state.value = this.engine.state
    this.lastCause.value = cause
    this.history.value = {
      canUndo: this.engine.canUndo,
      canRedo: this.engine.canRedo,
      entries: this.engine.history(30),
    }
  }

  #changed(entry: HistoryEntry | null, kind: Cause['kind']) {
    const cause: Cause = {
      kind,
      type: entry?.action.type ?? kind,
      seq: entry?.action.seq ?? null,
      actor: { clientId, name: clientName.value || null },
      payload: entry?.action.payload,
    }
    this.#publish(cause)
    this.#reschedule()
    this.onChange?.(cause)
  }

  #reschedule() {
    if (this.#expiry) clearTimeout(this.#expiry)
    this.#expiry = null
    const next = this.engine.nextExpiry()
    if (!next) return
    this.#expiry = setTimeout(
      () => {
        if (this.engine.expireDue(Date.now()).length > 0) {
          const cause: Cause = { kind: 'system', type: 'timer.expire', seq: null, actor: null }
          this.#publish(cause)
          this.onChange?.(cause)
        }
        this.#reschedule()
      },
      Math.max(0, next.at - Date.now()) + 2,
    )
  }

  #result(r: DispatchResult, kind: Cause['kind']): AckResult<DispatchRes> {
    if (!r.ok)
      return { ok: false, error: { code: r.code, ...(r.message ? { message: r.message } : {}) } }
    if (r.changed) this.#changed(r.entry, kind)
    return { ok: true, data: { version: this.engine.state.version, changed: r.changed } }
  }

  async dispatch(action: ActionInput | ActionInput[], opts: { baseVersion?: number } = {}) {
    const list = Array.isArray(action) ? action : [action]
    const at = Date.now()
    let last: HistoryEntry | null = null
    let changed = false
    for (const [i, a] of list.entries()) {
      const r = this.engine.dispatch(a, {
        at,
        actor: { kind: 'client', clientId, name: clientName.value || null, role: 'owner' },
        ...(i === 0 && opts.baseVersion !== undefined ? { baseVersion: opts.baseVersion } : {}),
      })
      if (!r.ok) {
        if (changed) this.#changed(last, 'action')
        return this.#result(r, 'action')
      }
      if (r.changed) {
        changed = true
        last = r.entry
      }
    }
    if (changed) this.#changed(last, 'action')
    return { ok: true as const, data: { version: this.engine.state.version, changed } }
  }

  async undo() {
    return this.#result(this.engine.undo(Date.now()), 'undo')
  }

  async redo() {
    return this.#result(this.engine.redo(Date.now()), 'redo')
  }

  async request<T>(): Promise<AckResult<T>> {
    return { ok: false, error: { code: 'OFFLINE' } }
  }

  on<E extends keyof TransportEvents>(event: E, fn: TransportEvents[E]) {
    return this.events.on(event, fn)
  }

  close() {
    if (this.#expiry) clearTimeout(this.#expiry)
  }
}
