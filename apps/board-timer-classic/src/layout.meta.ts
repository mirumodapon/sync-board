import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'timer-classic',
  sportId: 'timer',
  app: 'board-timer-classic',
  name: { 'zh-TW': '大字計時器', en: 'Big timer' },
  description: {
    'zh-TW': '全螢幕大字時間，適合投影與電視',
    en: 'Full-screen digits for TVs and projectors',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: true,
  minSportVersion: 1,
})
