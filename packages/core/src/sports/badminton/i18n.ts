import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '羽球',
    description: '每球得分制 21 分、局數、發球權與發球區',
    presets: {
      bo3: '三局兩勝（21 分，30 分封頂）',
      single: '一局決勝（21 分，30 分封頂）',
      short15: '三局兩勝（15 分，21 分封頂）',
    },
    gameN: '第 {n} 局',
    games: '局數',
    gameWon: '本局結束',
    matchWon: '比賽結束',
    serve: '發球',
    nextGame: '下一局',
    newMatch: '新比賽',
    court: { right: '右區', left: '左區' },
    history: {
      point: '{team} 得分',
      pointRemoved: '{team} −1',
      serve: '{team} 發球',
      nextGame: '進入第 {n} 局',
      gamesAdjust: '{team} 局數 {delta}',
    },
    shortcuts: {
      point: '主隊 / 客隊 得分',
      minus: '主隊 / 客隊 −1',
      next: '下一局（長按）',
    },
  },
  en: {
    name: 'Badminton',
    description: 'Rally scoring to 21, games, serve and service court',
    presets: {
      bo3: 'Best of 3 (21 points, cap 30)',
      single: 'Single game (21 points, cap 30)',
      short15: 'Best of 3 (15 points, cap 21)',
    },
    gameN: 'Game {n}',
    games: 'Games',
    gameWon: 'Game over',
    matchWon: 'Match over',
    serve: 'Serve',
    nextGame: 'Next game',
    newMatch: 'New match',
    court: { right: 'Right court', left: 'Left court' },
    history: {
      point: 'Point {team}',
      pointRemoved: '{team} −1',
      serve: '{team} serves',
      nextGame: 'Start of game {n}',
      gamesAdjust: '{team} games {delta}',
    },
    shortcuts: {
      point: 'Point home / away',
      minus: 'Home / away −1',
      next: 'Next game (hold)',
    },
  },
})
