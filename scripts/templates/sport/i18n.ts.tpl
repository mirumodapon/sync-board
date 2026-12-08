import { defineMessages } from '../../i18n/types.ts'

// zh-TW is the source of truth; en must have exactly the same keys (checked by tests).
export default defineMessages({
  'zh-TW': {
    name: '__Name__',
    description: '',
    history: { score: '比分 {points}' },
    shortcuts: { home: '主隊 +1', away: '客隊 +1' },
  },
  en: {
    name: '__Name__',
    description: '',
    history: { score: 'Score {points}' },
    shortcuts: { home: 'Home +1', away: 'Away +1' },
  },
})
