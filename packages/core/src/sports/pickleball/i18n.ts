import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '匹克球',
    description: '發球方得分制（或每球得分），雙打第一／第二發球員；只要記錄誰贏了這一球',
    presets: {
      doubles: '雙打，11 分三戰兩勝',
      singles: '單打，11 分三戰兩勝',
      rally: '每球得分，15 分一局',
      single: '雙打，15 分一局',
    },
    rallyWon: '贏得這球',
    games: '局數',
    serve: '發球',
    serverN: '第 {n} 發球員',
    callout: '報分',
    undo: '取消上一球',
    newMatch: '新比賽',
    gameN: '第 {n} 局',
    matchWon: '{team} 獲勝',
    history: {
      rally: '{team} 贏得一球',
      undo: '取消上一球',
      serve: '{team} 先發球',
    },
    shortcuts: {
      rally: '主隊 / 客隊贏得這球',
      undo: '取消上一球',
    },
  },
  en: {
    name: 'Pickleball',
    description:
      'Side-out (or rally) scoring with doubles server 1/2: just record who won each rally',
    presets: {
      doubles: 'Doubles, to 11, best of three',
      singles: 'Singles, to 11, best of three',
      rally: 'Rally scoring, one game to 15',
      single: 'Doubles, one game to 15',
    },
    rallyWon: 'Won the rally',
    games: 'Games',
    serve: 'Serve',
    serverN: 'Server {n}',
    callout: 'Score call',
    undo: 'Remove last rally',
    newMatch: 'New match',
    gameN: 'Game {n}',
    matchWon: '{team} wins',
    history: {
      rally: 'Rally to {team}',
      undo: 'Last rally removed',
      serve: '{team} serves first',
    },
    shortcuts: {
      rally: 'Rally to home / away',
      undo: 'Remove last rally',
    },
  },
})
