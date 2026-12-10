import { defineConfig, type DefaultTheme } from 'vitepress'

// The site base ("/", or "/repo/" for a GitHub Pages project site); docs live under it.
// Same rule as SITE_BASE in scripts/lib/apps.ts (the config is bundled on its own by VitePress).
const SITE = ((b) => (b ? `/${b}/` : '/'))((process.env.SB_BASE ?? '').replace(/^\/+|\/+$/g, ''))

function sidebar(prefix: string, zh: boolean): DefaultTheme.Sidebar {
  const t = (a: string, b: string) => (zh ? a : b)
  return [
    {
      text: t('使用說明', 'Guide'),
      items: [
        { text: t('快速開始', 'Getting started'), link: `${prefix}/guide/getting-started` },
        { text: t('一般計分板', 'Scoreboard'), link: `${prefix}/guide/scoreboard` },
        { text: t('排行榜', 'Leaderboard'), link: `${prefix}/guide/leaderboard` },
        { text: t('籃球', 'Basketball'), link: `${prefix}/guide/basketball` },
        { text: t('排球', 'Volleyball'), link: `${prefix}/guide/volleyball` },
        { text: t('羽球', 'Badminton'), link: `${prefix}/guide/badminton` },
        { text: t('桌球', 'Table tennis'), link: `${prefix}/guide/table-tennis` },
        { text: t('網球', 'Tennis'), link: `${prefix}/guide/tennis` },
        { text: t('匹克球', 'Pickleball'), link: `${prefix}/guide/pickleball` },
        { text: t('棒壘球', 'Baseball / softball'), link: `${prefix}/guide/baseball` },
        { text: t('阿瓦隆', 'Avalon'), link: `${prefix}/guide/avalon` },
        { text: t('單機模式與安裝', 'Offline & install'), link: `${prefix}/guide/offline` },
      ],
    },
    {
      text: t('部署', 'Deployment'),
      items: [
        { text: t('Docker', 'Docker'), link: `${prefix}/deploy/docker` },
        { text: t('本機執行與建置', 'Run & build'), link: `${prefix}/deploy/local` },
        { text: t('區網與 HTTPS', 'LAN & HTTPS'), link: `${prefix}/deploy/lan` },
        { text: t('純前端版本', 'Frontend only'), link: `${prefix}/deploy/static` },
      ],
    },
    {
      text: t('開發者指南', 'Developer guide'),
      items: [
        { text: t('Monorepo 結構', 'Monorepo layout'), link: `${prefix}/dev/monorepo` },
        { text: t('新增球類', 'Adding a sport'), link: `${prefix}/dev/new-sport` },
        { text: t('新增版面', 'Adding a layout'), link: `${prefix}/dev/new-board` },
        { text: t('新增主題', 'Adding a theme'), link: `${prefix}/dev/new-theme` },
        { text: t('Commit 規範', 'Commit convention'), link: `${prefix}/dev/commit-convention` },
      ],
    },
  ]
}

function nav(prefix: string, zh: boolean): DefaultTheme.NavItem[] {
  const t = (a: string, b: string) => (zh ? a : b)
  return [
    {
      text: t('使用說明', 'Guide'),
      activeMatch: `^${prefix}/guide/(getting-started|offline)`,
      items: [
        { text: t('快速開始', 'Getting started'), link: `${prefix}/guide/getting-started` },
        { text: t('單機模式與安裝', 'Offline & install'), link: `${prefix}/guide/offline` },
      ],
    },
    {
      text: t('看板類型', 'Boards'),
      activeMatch: `^${prefix}/guide/(scoreboard|leaderboard|basketball|volleyball|badminton|table-tennis|tennis|pickleball|baseball|avalon)`,
      items: [
        {
          text: t('一般', 'General'),
          items: [
            { text: t('一般計分板', 'Scoreboard'), link: `${prefix}/guide/scoreboard` },
            { text: t('排行榜', 'Leaderboard'), link: `${prefix}/guide/leaderboard` },
          ],
        },
        {
          text: t('運動', 'Sports'),
          items: [
            { text: t('籃球', 'Basketball'), link: `${prefix}/guide/basketball` },
            { text: t('排球', 'Volleyball'), link: `${prefix}/guide/volleyball` },
            { text: t('羽球', 'Badminton'), link: `${prefix}/guide/badminton` },
            { text: t('桌球', 'Table tennis'), link: `${prefix}/guide/table-tennis` },
            { text: t('網球', 'Tennis'), link: `${prefix}/guide/tennis` },
            { text: t('匹克球', 'Pickleball'), link: `${prefix}/guide/pickleball` },
            { text: t('棒壘球', 'Baseball / softball'), link: `${prefix}/guide/baseball` },
          ],
        },
        {
          text: t('桌遊', 'Board games'),
          items: [{ text: t('阿瓦隆', 'Avalon'), link: `${prefix}/guide/avalon` }],
        },
      ],
    },
    {
      text: t('部署', 'Deploy'),
      activeMatch: `^${prefix}/deploy/`,
      items: [
        { text: t('Docker', 'Docker'), link: `${prefix}/deploy/docker` },
        { text: t('本機執行與建置', 'Run & build'), link: `${prefix}/deploy/local` },
        { text: t('區網與 HTTPS', 'LAN & HTTPS'), link: `${prefix}/deploy/lan` },
        { text: t('純前端版本', 'Frontend only'), link: `${prefix}/deploy/static` },
      ],
    },
    {
      text: t('開發', 'Develop'),
      activeMatch: `^${prefix}/dev/`,
      link: `${prefix}/dev/monorepo`,
    },
    // VitePress prefixes the docs base (/docs/); '/../' resolves back to the app at the site root.
    { text: t('開啟 Sync Board ↗', 'Open Sync Board ↗'), link: '/../', target: '_self' },
  ]
}

export default defineConfig({
  title: 'Sync Board',
  base: `${SITE}docs/`,
  cleanUrls: false,
  lastUpdated: false,
  head: [['link', { rel: 'icon', href: `${SITE}icons/favicon.svg` }]],
  themeConfig: {
    logo: '/logo.svg',
    search: { provider: 'local' },
  },
  locales: {
    root: {
      label: '繁體中文',
      lang: 'zh-TW',
      description: '可遠端操作的電子看板',
      themeConfig: {
        nav: nav('', true),
        sidebar: sidebar('', true),
        outline: { label: '本頁內容' },
        docFooter: { prev: '上一頁', next: '下一頁' },
      },
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      description: 'Remote-controlled scoreboards',
      themeConfig: {
        nav: nav('/en', false),
        sidebar: sidebar('/en', false),
      },
    },
  },
})
