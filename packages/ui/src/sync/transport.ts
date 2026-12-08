import type { ReadonlySignal } from '@preact/signals'
import type {
  ActionInput,
  AckResult,
  BoardState,
  Cause,
  DispatchRes,
  ErrorCode,
  HistorySummary,
  Role,
  RoomPublicInfo,
} from '@sync-board/core'
import type { ClockSource } from './clock.ts'

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting' | 'offline'

export interface TransportEvents {
  navigate: (p: { layoutId: string }) => void
  identify: () => void
  closed: (p: { reason: 'closed' | 'expired' }) => void
  roleChanged: (p: { role: Role }) => void
}

/**
 * What every UI talks to. SocketTransport (online / LAN) and LocalTransport (solo, in-browser)
 * implement it, so the same control panel and layouts work in both modes.
 */
export interface Transport {
  readonly kind: 'socket' | 'local'
  readonly status: ReadonlySignal<ConnectionStatus>
  readonly state: ReadonlySignal<BoardState | null>
  readonly lastCause: ReadonlySignal<Cause | null>
  readonly role: ReadonlySignal<Role | null>
  readonly room: ReadonlySignal<RoomPublicInfo | null>
  readonly history: ReadonlySignal<HistorySummary | null>
  /** Fatal join error (room gone, bad token…). */
  readonly error: ReadonlySignal<ErrorCode | null>
  readonly clock: ClockSource
  dispatch(
    action: ActionInput | ActionInput[],
    opts?: { baseVersion?: number },
  ): Promise<AckResult<DispatchRes>>
  undo(): Promise<AckResult<DispatchRes>>
  redo(): Promise<AckResult<DispatchRes>>
  /** Room-level requests (displays, pairing, password…). Not available offline. */
  request<T>(event: string, payload: unknown): Promise<AckResult<T>>
  on<E extends keyof TransportEvents>(event: E, fn: TransportEvents[E]): () => void
  close(): void
}

/** Tiny typed emitter used by transports. */
export class Emitter<Events extends { [K in keyof Events]: (...args: any[]) => void }> {
  #fns = new Map<keyof Events, Set<(...args: any[]) => void>>()
  on<E extends keyof Events>(event: E, fn: Events[E]): () => void {
    let set = this.#fns.get(event)
    if (!set) this.#fns.set(event, (set = new Set()))
    set.add(fn)
    return () => set.delete(fn)
  }
  emit<E extends keyof Events>(event: E, ...args: Parameters<Events[E]>) {
    for (const fn of this.#fns.get(event) ?? []) fn(...args)
  }
}
