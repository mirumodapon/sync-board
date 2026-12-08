import * as v from 'valibot'
import type { MessageRef } from '../i18n/types.ts'
import type { ErrorCode } from '../protocol/errors.ts'
import { getSport } from '../sports/index.ts'
import { expiryAt } from '../timer/math.ts'
import { timerOps } from '../timer/ops.ts'
import type { ActionInput, Actor, CommittedAction, HistoryEntry } from '../types/action.ts'
import { DEFAULT_TEAMS, defaultSettings, type BoardState, type TeamInfo } from '../types/board.ts'
import type { EpochMs, Locale, TeamSide } from '../types/common.ts'
import { commonActions, commonReduce, isCommonAction } from './common.ts'
import type { ActionSpec, ReduceContext, SportDefinition } from './sport.ts'

export const LOG_LIMIT = 500
export const LOG_FOLD = 100

/** Everything needed to rebuild an engine (persisted to disk / IndexedDB). */
export interface EngineSnapshot {
  checkpoint: BoardState
  log: HistoryEntry[]
  redo: number[]
  nextSeq: number
  state: BoardState
}

export interface DispatchMeta {
  at: EpochMs
  actor: Actor
  clientActionId?: string | null
  baseVersion?: number
}

export type DispatchResult =
  | { ok: true; changed: boolean; state: BoardState; entry: HistoryEntry | null }
  | { ok: false; code: ErrorCode; message?: string }

export interface HistoryView {
  seq: number
  at: EpochMs
  type: string
  description: MessageRef | null
  actorName: string | null
  undoable: boolean
  reverted: boolean
}

export interface CreateBoardParams {
  boardId: string
  sportId: string
  options?: unknown
  teams?: Partial<Record<TeamSide, Partial<TeamInfo>>>
  locale: Locale
  theme: string
  at: EpochMs
}

function specOf(sport: SportDefinition, type: string): ActionSpec | undefined {
  return isCommonAction(type) ? (commonActions[type] as ActionSpec) : sport.actions[type]
}

/** Apply one committed action without touching version (used by dispatch and replay). */
export function applyAction(state: BoardState, action: CommittedAction): BoardState {
  const sport = getSport(state.sportId)
  if (!sport) return state
  const ctx: ReduceContext = { now: action.at, timers: timerOps }
  return isCommonAction(action.type)
    ? commonReduce(state, action, ctx, sport)
    : sport.reduce(state, action, ctx)
}

function replay(checkpoint: BoardState, entries: HistoryEntry[]): BoardState {
  let s = checkpoint
  for (const e of entries) if (!e.reverted) s = applyAction(s, e.action)
  return s
}

export function createBoardState(p: CreateBoardParams): BoardState {
  const sport = getSport(p.sportId)
  if (!sport) throw new Error(`unknown sport: ${p.sportId}`)
  const merged = { ...(sport.defaultOptions as object), ...((p.options as object) ?? {}) }
  const options = v.parse(sport.optionsSchema, merged)
  const init = sport.createInitialState(options)
  let teams: Record<TeamSide, TeamInfo> | null = null
  if (sport.teams) {
    teams = {
      home: { ...DEFAULT_TEAMS.home, ...p.teams?.home },
      away: { ...DEFAULT_TEAMS.away, ...p.teams?.away },
    }
  }
  return {
    schemaVersion: 1,
    boardId: p.boardId,
    sportId: sport.id,
    sportVersion: sport.version,
    version: 1,
    settings: defaultSettings(p.at, p.locale, p.theme),
    teams,
    timers: init.timers,
    sport: init.sport,
    updatedAt: p.at,
  }
}

/**
 * Owns a board's state and its action log. Used by the server (one per room) and by the
 * solo-mode host window. Every change goes through dispatch / undo / redo / expireDue.
 */
export class BoardEngine {
  state: BoardState
  #checkpoint: BoardState
  #log: HistoryEntry[]
  #redo: number[]
  #nextSeq: number

  constructor(snapshot: EngineSnapshot) {
    this.#checkpoint = snapshot.checkpoint
    this.#log = snapshot.log
    this.#redo = snapshot.redo
    this.#nextSeq = snapshot.nextSeq
    this.state = snapshot.state
  }

  static create(p: CreateBoardParams): BoardEngine {
    const state = createBoardState(p)
    return new BoardEngine({ checkpoint: state, log: [], redo: [], nextSeq: 1, state })
  }

  get sport(): SportDefinition {
    return getSport(this.state.sportId)!
  }

  get canUndo(): boolean {
    return this.#log.some((e) => e.undoable && !e.reverted)
  }

  get canRedo(): boolean {
    return this.#redo.length > 0
  }

  dispatch(input: ActionInput, meta: DispatchMeta): DispatchResult {
    const spec = specOf(this.sport, input.type)
    if (!spec) return { ok: false, code: 'INVALID_ACTION', message: `unknown action ${input.type}` }
    if (spec.system && meta.actor.kind !== 'system') return { ok: false, code: 'FORBIDDEN' }
    const parsed = v.safeParse(spec.schema, input.payload ?? {})
    if (!parsed.success)
      return { ok: false, code: 'INVALID_ACTION', message: parsed.issues[0]?.message }
    if (meta.baseVersion !== undefined && meta.baseVersion !== this.state.version)
      return { ok: false, code: 'STALE_VERSION' }

    // Settle timers that ran out before this action, so it applies to the right state.
    if (input.type !== 'timer.expire') this.expireDue(meta.at)

    const action: CommittedAction = {
      type: input.type,
      payload: parsed.output,
      seq: this.#nextSeq,
      at: meta.at,
      actor: meta.actor,
      clientActionId: meta.clientActionId ?? null,
    }
    const next = applyAction(this.state, action)
    if (next === this.state) return { ok: true, changed: false, state: this.state, entry: null }

    this.#nextSeq++
    const entry: HistoryEntry = { action, undoable: spec.undoable !== false, reverted: false }
    this.#log.push(entry)
    if (entry.undoable) this.#redo = []
    this.#compact()
    this.#commit(next, meta.at)
    return { ok: true, changed: true, state: this.state, entry }
  }

  undo(at: EpochMs): DispatchResult {
    const entry = this.#log.findLast((e) => e.undoable && !e.reverted)
    if (!entry) return { ok: false, code: 'NOTHING_TO_UNDO' }
    entry.reverted = true
    this.#redo.push(entry.action.seq)
    this.#rebuild(at)
    return { ok: true, changed: true, state: this.state, entry }
  }

  redo(at: EpochMs): DispatchResult {
    const seq = this.#redo.pop()
    const entry = seq === undefined ? undefined : this.#log.find((e) => e.action.seq === seq)
    if (!entry) return { ok: false, code: 'NOTHING_TO_REDO' }
    entry.reverted = false
    this.#rebuild(at)
    return { ok: true, changed: true, state: this.state, entry }
  }

  /** The next moment a running timer reaches zero / its limit. */
  nextExpiry(): { id: string; at: EpochMs } | null {
    let best: { id: string; at: EpochMs } | null = null
    for (const [id, t] of Object.entries(this.state.timers)) {
      const at = expiryAt(t)
      if (at !== null && (best === null || at < best.at)) best = { id, at }
    }
    return best
  }

  /** Commit timer.expire for every timer due by `now`, stamped with its exact expiry time. */
  expireDue(now: EpochMs): HistoryEntry[] {
    const out: HistoryEntry[] = []
    for (let due = this.nextExpiry(); due && due.at <= now; due = this.nextExpiry()) {
      const r = this.dispatch(
        { type: 'timer.expire', payload: { id: due.id } },
        { at: due.at, actor: { kind: 'system' } },
      )
      if (!r.ok || !r.entry) break
      out.push(r.entry)
    }
    return out
  }

  history(limit = 50): HistoryView[] {
    return this.#log
      .slice(-limit)
      .reverse()
      .map((e) => {
        const spec = specOf(this.sport, e.action.type)
        return {
          seq: e.action.seq,
          at: e.action.at,
          type: e.action.type,
          description: spec?.describe?.(e.action.payload, this.state) ?? null,
          actorName: e.action.actor.kind === 'client' ? e.action.actor.name : null,
          undoable: e.undoable,
          reverted: e.reverted,
        }
      })
  }

  snapshot(): EngineSnapshot {
    return {
      checkpoint: this.#checkpoint,
      log: this.#log.map((e) => ({ ...e })),
      redo: [...this.#redo],
      nextSeq: this.#nextSeq,
      state: this.state,
    }
  }

  #commit(next: BoardState, at: EpochMs) {
    this.state = { ...next, version: this.state.version + 1, updatedAt: at }
  }

  #rebuild(at: EpochMs) {
    this.#commit(replay(this.#checkpoint, this.#log), at)
  }

  #compact() {
    if (this.#log.length <= LOG_LIMIT) return
    const folded = this.#log.splice(0, LOG_FOLD)
    this.#checkpoint = replay(this.#checkpoint, folded)
    const gone = new Set(folded.map((e) => e.action.seq))
    this.#redo = this.#redo.filter((s) => !gone.has(s))
  }
}
