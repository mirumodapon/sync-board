import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'baseball-classic',
  sportId: 'baseball',
  app: 'board-baseball-classic',
  name: { 'zh-TW': '棒壘球・逐局比分', en: 'Baseball · Line score' },
  description: {
    'zh-TW': '逐局比分與 R／H／E，下方顯示局數、好壞球、出局與壘包',
    en: 'Line score with R / H / E; inning, count, outs and bases below',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
