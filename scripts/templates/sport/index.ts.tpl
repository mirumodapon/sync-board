import * as v from 'valibot'
import { defineSport } from '../../engine/sport.ts'
import type { TeamSide } from '../../types/common.ts'

// __Name__: replace this skeleton with your sport's rules.
// Docs: /docs/dev/new-sport.html

export interface __Name__Options {
  pointsToWin: number
}

export interface __Name__State {
  options: __Name__Options
  score: Record<TeamSide, number>
}

export const __id__ = defineSport<__Name__State, __Name__Options>({
  id: '__id__',
  version: 1,
  teams: true,
  icon: 'IconScoreboard',
  category: 'sports',
  defaultLayout: '__id__-classic',
  optionsSchema: v.object({
    pointsToWin: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999)),
  }),
  defaultOptions: { pointsToWin: 10 },
  createInitialState: (options) => ({
    sport: { options, score: { home: 0, away: 0 } },
    timers: {},
  }),
  actions: {
    'score.add': {
      schema: v.object({ side: v.picklist(['home', 'away']), points: v.picklist([1, -1]) }),
      describe: (p) => ({ key: '__id__.history.score', params: { points: p.points } }),
    },
  },
  reduce(state, action) {
    const p = action.payload as { side: TeamSide; points: number }
    switch (action.type) {
      case 'score.add': {
        const next = Math.max(0, state.sport.score[p.side] + p.points)
        if (next === state.sport.score[p.side]) return state
        return { ...state, sport: { ...state.sport, score: { ...state.sport.score, [p.side]: next } } }
      }
      default:
        return state
    }
  },
  controls: [
    {
      id: 'score',
      layout: 'teams',
      items: [
        { kind: 'value', label: '', big: true, value: ({ state, side }) => state.sport.score[side!] },
        {
          kind: 'button',
          label: '+1',
          variant: 'team',
          size: 'xl',
          action: ({ side }) => ({ type: 'score.add', payload: { side, points: 1 } }),
        },
        {
          kind: 'button',
          label: '−1',
          variant: 'ghost',
          size: 'md',
          action: ({ side }) => ({ type: 'score.add', payload: { side, points: -1 } }),
        },
      ],
    },
  ],
  shortcuts: [
    {
      keys: ['ArrowLeft'],
      label: { key: '__id__.shortcuts.home' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'home', points: 1 } }),
    },
    {
      keys: ['ArrowRight'],
      label: { key: '__id__.shortcuts.away' },
      group: 'score',
      run: () => ({ type: 'score.add', payload: { side: 'away', points: 1 } }),
    },
  ],
})
