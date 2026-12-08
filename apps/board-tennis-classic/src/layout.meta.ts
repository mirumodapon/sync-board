import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'tennis-classic',
  sportId: 'tennis',
  app: 'board-tennis-classic',
  name: { 'zh-TW': '網球・經典', en: 'Tennis · Classic' },
  description: {
    'zh-TW': '雙方各一列：發球、各盤局數、本盤局數與本局分數',
    en: 'One row per side: serve, set scores, games and points',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
