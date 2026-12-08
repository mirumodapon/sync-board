import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: 'basketball-overlay',
  sportId: 'basketball',
  app: 'board-basketball-overlay',
  name: { 'zh-TW': '籃球・直播字幕條', en: 'Basketball · Broadcast bar' },
  description: {
    'zh-TW': '畫面下方的比分條，可透明背景疊加在直播畫面（OBS）',
    en: 'Lower-third score bar; transparent background for OBS',
  },
  orientations: ['landscape'],
  supportsTransparent: true,
  minSportVersion: 1,
})
