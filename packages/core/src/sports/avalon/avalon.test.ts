import { describe, expect, it } from 'vite-plus/test'
import { BoardEngine } from '../../engine/engine.ts'
import { displayMsAt, isRunning } from '../../timer/math.ts'
import type { Actor } from '../../types/action.ts'
import { getSport } from '../index.ts'
import {
  currentQuest,
  failsNeeded,
  phaseLabel,
  sides,
  talkOn,
  teamSize,
  type AvalonState,
} from './index.ts'

const actor: Actor = { kind: 'client', clientId: 'c1', name: 'A', role: 'controller' }

function game(players = 7) {
  const e = BoardEngine.create({
    boardId: 'b',
    sportId: 'avalon',
    locale: 'en',
    theme: 'catppuccin-mocha',
    at: 0,
    options: { players, talkMs: 120_000 },
  })
  let at = 1
  const run = (type: string, payload: object = {}) =>
    e.dispatch({ type, payload }, { at: at++, actor })
  const s = () => e.state.sport as AvalonState
  const quest = (fails: number) => {
    run('vote.result', { approved: true })
    run('quest.result', { fails })
  }
  return { e, run, s, quest }
}

describe('avalon', () => {
  it('knows the team sizes, the two-fail quest and the sides', () => {
    expect([0, 1, 2, 3, 4].map((q) => teamSize(5, q))).toEqual([2, 3, 2, 3, 3])
    expect([0, 1, 2, 3, 4].map((q) => teamSize(10, q))).toEqual([3, 4, 4, 5, 5])
    expect(failsNeeded(6, 3)).toBe(1)
    expect(failsNeeded(7, 3)).toBe(2)
    expect(failsNeeded(7, 2)).toBe(1)
    expect(sides(7)).toEqual([4, 3])
    expect(sides(10)).toEqual([6, 4])
  })

  it('starts on the first team vote with seat 1 leading', () => {
    const { s } = game()
    expect(s()).toMatchObject({ phase: 'vote', rejects: 0, leader: 1, winner: null })
    expect(s().quests).toEqual([null, null, null, null, null])
  })

  it('a rejected team moves the track and the leader; an approved one goes on the quest', () => {
    const { run, s } = game(5)
    run('vote.result', { approved: false })
    run('vote.result', { approved: false })
    expect(s()).toMatchObject({ phase: 'vote', rejects: 2, leader: 3 })
    run('vote.result', { approved: true })
    expect(s()).toMatchObject({ phase: 'quest', rejects: 0, leader: 4 })
    // votes are ignored while the quest runs
    run('vote.result', { approved: false })
    expect(s()).toMatchObject({ phase: 'quest', rejects: 0 })
  })

  it('the leader goes round the table', () => {
    const { run, s } = game(5)
    for (let i = 0; i < 4; i++) run('vote.result', { approved: false })
    expect(s().leader).toBe(5)
    run('vote.result', { approved: true })
    expect(s().leader).toBe(1)
  })

  it('five rejected teams in a row: evil wins', () => {
    const { run, s } = game()
    for (let i = 0; i < 5; i++) run('vote.result', { approved: false })
    expect(s()).toMatchObject({ phase: 'over', winner: 'evil', reason: 'rejects', rejects: 5 })
    expect(phaseLabel(s())).toEqual({ key: 'avalon.evilWins' })
  })

  it('one fail card fails a quest, except the fourth with 7+ players', () => {
    const { s, quest } = game(7)
    quest(0)
    quest(1)
    quest(0)
    expect(currentQuest(s())).toBe(3)
    quest(1) // needs two
    expect(s().quests[3]).toEqual({ fails: 1, success: true })
    expect(s().quests.map((q) => q?.success ?? null)).toEqual([true, false, true, true, null])
    expect(s().phase).toBe('assassin')
  })

  it('more fail cards than team members are refused', () => {
    const { run, s } = game(5)
    run('vote.result', { approved: true })
    run('quest.result', { fails: 3 }) // team of 2
    expect(s()).toMatchObject({ phase: 'quest', quests: [null, null, null, null, null] })
  })

  it('three failed quests: evil wins', () => {
    const { s, quest } = game()
    quest(1)
    quest(2)
    quest(0)
    quest(2)
    expect(s()).toMatchObject({ phase: 'over', winner: 'evil', reason: 'quests' })
  })

  it('three good quests go to the assassin, who decides the winner', () => {
    for (const hit of [true, false]) {
      const { run, s, quest } = game()
      quest(0)
      quest(0)
      quest(0)
      expect(s().phase).toBe('assassin')
      run('vote.result', { approved: true }) // ignored now
      expect(s().phase).toBe('assassin')
      run('assassin.result', { hit })
      expect(s()).toMatchObject({
        phase: 'over',
        winner: hit ? 'evil' : 'good',
        reason: hit ? 'assassin' : 'quests',
      })
    }
  })

  it('undo replays: a mistaken quest result comes back off', () => {
    const { e, s, quest } = game()
    quest(1)
    expect(s().quests[0]).toEqual({ fails: 1, success: false })
    e.undo(100)
    expect(s()).toMatchObject({ phase: 'quest', quests: [null, null, null, null, null] })
  })

  it('the leader can be set by hand, within the table', () => {
    const { run, s } = game(5)
    run('leader.set', { seat: 4 })
    expect(s().leader).toBe(4)
    run('leader.set', { seat: 7 })
    expect(s().leader).toBe(4)
  })

  it('a new player count starts a new game; the discussion length resets its clock', () => {
    const { e, run, s, quest } = game(7)
    quest(0)
    run('players.set', { players: 9 })
    expect(s()).toMatchObject({ phase: 'vote', options: { players: 9 } })
    expect(s().quests).toEqual([null, null, null, null, null])
    run('talk.length', { ms: 60_000 })
    expect(s().options.talkMs).toBe(60_000)
    expect(displayMsAt(e.state.timers.talk!, 1000)).toBe(60_000)
  })

  it('a new team vote puts the discussion clock back to the top', () => {
    const { e, run } = game()
    run('timer.start', { ids: ['talk'] })
    expect(isRunning(e.state.timers.talk!)).toBe(true)
    run('vote.result', { approved: false })
    expect(isRunning(e.state.timers.talk!)).toBe(false)
    expect(displayMsAt(e.state.timers.talk!, 10_000)).toBe(120_000)
  })

  it('the discussion timer can be switched off (stopped, silent) and back on', () => {
    const { e, run, s } = game()
    expect(talkOn(s())).toBe(true)
    run('timer.start', { ids: ['talk'] })
    run('talk.enable', { on: false })
    expect(talkOn(s())).toBe(false)
    expect(isRunning(e.state.timers.talk!)).toBe(false)
    expect(displayMsAt(e.state.timers.talk!, 50_000)).toBe(120_000)
    expect(getSport('avalon')!.silentTimers!(e.state, 0)).toEqual(['talk'])
    // stays off for a new game
    run('board.reset')
    expect(talkOn(s())).toBe(false)
    run('talk.enable', { on: true })
    expect(talkOn(s())).toBe(true)
    expect(getSport('avalon')!.silentTimers!(e.state, 0)).toEqual([])
  })

  it('new game keeps the player count', () => {
    const { run, s, quest } = game(8)
    quest(1)
    run('board.reset')
    expect(s()).toMatchObject({ phase: 'vote', options: { players: 8 }, leader: 1 })
  })
})
