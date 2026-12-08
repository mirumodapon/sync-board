import { defineLayout } from '@sync-board/core'

export default defineLayout({
  id: '__layoutId__',
  sportId: '__sport__',
  app: '__app__',
  name: { 'zh-TW': '__app__', en: '__app__' },
  description: { 'zh-TW': '', en: '' },
  orientations: ['landscape', 'portrait'],
  supportsTransparent: false,
  minSportVersion: 1,
})
