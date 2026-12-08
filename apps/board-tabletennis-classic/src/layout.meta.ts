import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'tabletennis-classic',
  sportId: 'tabletennis',
  app: 'board-tabletennis-classic',
  name: { 'zh-TW': '桌球・經典大字', en: 'Table tennis · Classic' },
  description: {
    'zh-TW': '本局比分、局數、各局比分與發球方',
    en: 'Game score, games won, game history and serve',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
