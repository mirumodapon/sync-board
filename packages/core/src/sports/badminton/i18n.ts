import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '羽球 / 桌球',
    description: '每球得分制、局數與發球權（羽球 21 分、桌球 11 分）',
    presets: {
      badminton: '羽球（21 分，三局兩勝，30 分封頂）',
      tableTennis5: '桌球（11 分，五局三勝）',
      tableTennis7: '桌球（11 分，七局四勝）',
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
    },
    shortcuts: {
      point: '主隊 / 客隊 得分',
      minus: '主隊 / 客隊 −1',
      next: '下一局（長按）',
    },
  },
  en: {
    name: 'Badminton / table tennis',
    description: 'Rally scoring, games and serve (badminton 21, table tennis 11)',
    presets: {
      badminton: 'Badminton (21 points, best of 3, cap 30)',
      tableTennis5: 'Table tennis (11 points, best of 5)',
      tableTennis7: 'Table tennis (11 points, best of 7)',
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
    },
    shortcuts: {
      point: 'Point home / away',
      minus: 'Home / away −1',
      next: 'Next game (hold)',
    },
  },
})
