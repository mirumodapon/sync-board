import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '一般計分板',
    description: '雙方分數與局數，中間顯示場次；適用任何比賽',
    presets: {
      plain: '每次 +1',
      multi: '可 +1 / +2 / +3',
    },
    games: '局數',
    match: '場次',
    matchN: '第 {n} 場',
    clear: '分數歸零',
    nextMatch: '下一場',
    history: {
      score: '{team} {delta}',
      games: '{team} 局數 {delta}',
      match: '場次改為第 {n} 場',
      clear: '分數歸零',
      nextMatch: '進入第 {n} 場',
    },
    shortcuts: {
      point: '主隊 / 客隊 +1',
      minus: '主隊 / 客隊 −1',
      match: '場次 +1 / −1',
    },
  },
  en: {
    name: 'Scoreboard',
    description: 'Scores and games for two sides, with the match number in the middle',
    presets: {
      plain: '+1 only',
      multi: '+1 / +2 / +3',
    },
    games: 'Games',
    match: 'Match',
    matchN: 'Match {n}',
    clear: 'Clear scores',
    nextMatch: 'Next match',
    history: {
      score: '{team} {delta}',
      games: '{team} games {delta}',
      match: 'Match number set to {n}',
      clear: 'Scores cleared',
      nextMatch: 'Start of match {n}',
    },
    shortcuts: {
      point: 'Home / away +1',
      minus: 'Home / away −1',
      match: 'Match number +1 / −1',
    },
  },
})
