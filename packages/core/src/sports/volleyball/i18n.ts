import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '排球',
    description: '每球得分制、局數、發球權與暫停',
    presets: {
      bo5: '五局三勝（25 分，決勝局 15 分）',
      bo3: '三局兩勝（25 分，決勝局 15 分）',
      beach: '沙灘排球（21 分，決勝局 15 分）',
    },
    sets: '局數',
    setN: '第 {n} 局',
    serve: '發球',
    timeouts: '暫停',
    nextSet: '下一局',
    newMatch: '新比賽',
    setWon: '本局結束',
    matchWon: '比賽結束',
    history: {
      point: '{team} 得分',
      pointRemoved: '{team} −1',
      serve: '{team} 發球',
      timeout: '{team} 喊暫停',
      timeoutAdjust: '{team} 暫停次數 {delta}',
      nextSet: '進入第 {n} 局',
    },
    shortcuts: {
      point: '主隊 / 客隊 得分（自動換發球）',
      minus: '主隊 / 客隊 −1',
      next: '下一局（長按）',
    },
  },
  en: {
    name: 'Volleyball',
    description: 'Rally scoring, sets, serve and timeouts',
    presets: {
      bo5: 'Best of 5 (25 points, 15 in the 5th)',
      bo3: 'Best of 3 (25 points, 15 in the 3rd)',
      beach: 'Beach (21 points, 15 in the 3rd)',
    },
    sets: 'Sets',
    setN: 'Set {n}',
    serve: 'Serve',
    timeouts: 'Timeouts',
    nextSet: 'Next set',
    newMatch: 'New match',
    setWon: 'Set over',
    matchWon: 'Match over',
    history: {
      point: 'Point {team}',
      pointRemoved: '{team} −1',
      serve: '{team} serves',
      timeout: '{team} timeout',
      timeoutAdjust: '{team} timeouts {delta}',
      nextSet: 'Start of set {n}',
    },
    shortcuts: {
      point: 'Point home / away (serve follows)',
      minus: 'Home / away −1',
      next: 'Next set (hold)',
    },
  },
})
