import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'scoreboard-classic',
  sportId: 'scoreboard',
  app: 'board-scoreboard-classic',
  name: { 'zh-TW': '一般計分板・經典大字', en: 'Scoreboard · Classic' },
  description: {
    'zh-TW': '雙方分數與局數，中間顯示場次',
    en: 'Scores and games for both sides, match number in the middle',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
