import { defineMessages } from '../../i18n/types.ts'

export default defineMessages({
  'zh-TW': {
    name: '計時器',
    description: '正數碼錶或倒數計時',
    countUp: '正數',
    countDown: '倒數',
    direction: '計時方式',
    duration: '時間',
    setTime: '設定時間',
    presets: '快速設定',
    title: '標題',
    history: {
      title: '標題改為「{title}」',
    },
    shortcuts: {
      toggle: '開始 / 暫停',
      reset: '重設（長按）',
      plus10: '+10 秒',
      minus10: '−10 秒',
      plus60: '+1 分鐘',
      minus60: '−1 分鐘',
    },
  },
  en: {
    name: 'Timer',
    description: 'Stopwatch or countdown',
    countUp: 'Count up',
    countDown: 'Count down',
    direction: 'Mode',
    duration: 'Duration',
    setTime: 'Set time',
    presets: 'Presets',
    title: 'Title',
    history: {
      title: 'Title set to "{title}"',
    },
    shortcuts: {
      toggle: 'Start / pause',
      reset: 'Reset (hold)',
      plus10: '+10 s',
      minus10: '−10 s',
      plus60: '+1 min',
      minus60: '−1 min',
    },
  },
})
