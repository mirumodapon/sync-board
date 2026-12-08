import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '桌球',
    description: '11 分制、局數，每兩球自動換發（10 平後每球換發）',
    presets: {
      bo5: '五局三勝（11 分）',
      bo7: '七局四勝（11 分）',
      bo3: '三局兩勝（11 分）',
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
    name: 'Table tennis',
    description: '11-point games; serve switches every 2 points (every point from 10-10)',
    presets: {
      bo5: 'Best of 5 (11 points)',
      bo7: 'Best of 7 (11 points)',
      bo3: 'Best of 3 (11 points)',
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
