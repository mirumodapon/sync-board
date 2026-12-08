import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'basketball-classic',
  sportId: 'basketball',
  app: 'board-basketball-classic',
  name: { 'zh-TW': '籃球・經典大字', en: 'Basketball · Classic' },
  description: {
    'zh-TW': '全螢幕比分、雙時鐘、犯規與暫停',
    en: 'Full-screen score, both clocks, fouls and timeouts',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
