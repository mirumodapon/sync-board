import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'pickleball-classic',
  sportId: 'pickleball',
  app: 'board-pickleball-classic',
  name: { 'zh-TW': '匹克球・經典大字', en: 'Pickleball · Classic' },
  description: {
    'zh-TW': '雙方分數與局數、發球方與發球員，中間顯示報分',
    en: 'Scores and games, serving side and server, with the score call in the middle',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
