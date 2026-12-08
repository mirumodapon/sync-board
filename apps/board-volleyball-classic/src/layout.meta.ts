import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'volleyball-classic',
  sportId: 'volleyball',
  app: 'board-volleyball-classic',
  name: { 'zh-TW': '排球・經典大字', en: 'Volleyball · Classic' },
  description: {
    'zh-TW': '本局比分、局數、各局比分與發球方',
    en: 'Set score, sets won, set history and serve',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
