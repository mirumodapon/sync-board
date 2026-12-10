import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'avalon-classic',
  sportId: 'avalon',
  app: 'board-avalon-classic',
  name: { 'zh-TW': '阿瓦隆・經典', en: 'Avalon · Classic' },
  description: {
    'zh-TW': '五個任務、否決次數、隊長與討論計時',
    en: 'The five quests, rejected teams, the leader and a discussion timer',
  },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
