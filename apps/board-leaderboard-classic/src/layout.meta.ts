import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'leaderboard-classic',
  sportId: 'leaderboard',
  app: 'board-leaderboard-classic',
  name: { 'zh-TW': '排行榜・經典', en: 'Leaderboard · Classic' },
  description: {
    'zh-TW': '名次、名稱與分數；名次變動時列會滑到新位置，人數多時自動換頁',
    en: 'Rank, name and score; rows slide when ranks change, pages rotate when there are many',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
